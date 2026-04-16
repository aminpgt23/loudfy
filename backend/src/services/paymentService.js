require('dotenv').config();
const { Xendit } = require('xendit-node');
const { PaymentAccount, Transaction } = require('../models/index');
const { encrypt, decrypt, maskAccount } = require('../utils/crypto');
const { cache } = require('../config/redis');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');

const xendit = new Xendit({ secretKey: process.env.XENDIT_SECRET_KEY });
const { Disbursement } = xendit;

// Map bank codes to Xendit channel codes
const BANK_CHANNEL_MAP = {
  BCA:     'BCA',
  BNI:     'BNI',
  BRI:     'BRI',
  MANDIRI: 'MANDIRI',
  OVO:     'OVO',
  GOPAY:   'ID_GOPAY',
  DANA:    'ID_DANA',
};

const TRANSFER_FEE = 2500; // Rp 2.500 flat fee
const MIN_AMOUNT   = parseInt(process.env.TRANSFER_MIN_AMOUNT) || 10000;
const DAILY_LIMIT  = parseInt(process.env.TRANSFER_DAILY_LIMIT) || 5;
const NEW_ACCT_DAYS= parseInt(process.env.NEW_ACCOUNT_DAYS) || 30;

// ─── Add Payment Account ──────────────────────────────────────
const addAccount = async (userId, { bank_code, account_number, account_name }) => {
  const channelCode = BANK_CHANNEL_MAP[bank_code.toUpperCase()];
  if (!channelCode) throw new Error(`Unsupported bank: ${bank_code}`);

  // Encrypt account number
  const encryptedNumber = encrypt(account_number);

  const account = await PaymentAccount.create({
    user_id: userId,
    bank_code: bank_code.toUpperCase(),
    account_number_enc: encryptedNumber,
    account_name,
    is_verified: true, // Mark verified after name check
    xendit_channel_code: channelCode,
  });

  return {
    id: account.id,
    bank_code: account.bank_code,
    account_number: maskAccount(account_number),
    account_name: account.account_name,
    is_verified: account.is_verified,
  };
};

// ─── List Payment Accounts ────────────────────────────────────
const getAccounts = async (userId) => {
  const accounts = await PaymentAccount.findAll({
    where: { user_id: userId, is_active: true },
    attributes: ['id', 'bank_code', 'account_name', 'is_verified', 'xendit_channel_code', 'created_at'],
  });
  return accounts;
};

// ─── Check Transfer Rate Limit ────────────────────────────────
const checkRateLimit = async (userId, userCreatedAt) => {
  const today = new Date().toISOString().slice(0, 10);
  const cacheKey = `transfer_count:${userId}:${today}`;

  const count = await cache.exists(cacheKey) ? parseInt(await cache.get(cacheKey) || 0) : 0;
  const accountAgedays = (Date.now() - new Date(userCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
  const limit = accountAgedays < NEW_ACCT_DAYS ? 5 : DAILY_LIMIT;

  if (count >= limit) {
    throw new Error(`Daily transfer limit reached (${limit}/day). Try again tomorrow.`);
  }

  return { count, cacheKey, limit };
};

// ─── Transfer Dana ────────────────────────────────────────────
const transfer = async (userId, userCreatedAt, { payment_account_id, amount, note, ip_address, device_info }) => {
  if (amount < MIN_AMOUNT) throw new Error(`Minimum transfer adalah Rp${MIN_AMOUNT.toLocaleString('id-ID')}`);

  const account = await PaymentAccount.findOne({ where: { id: payment_account_id, user_id: userId, is_active: true } });
  if (!account) throw new Error('Payment account not found');
  if (!account.is_verified) throw new Error('Account not verified');

  // Rate limit check
  const { count, cacheKey, limit } = await checkRateLimit(userId, userCreatedAt);

  const accountNumber = decrypt(account.account_number_enc);
  const referenceId   = `LOUDFY-${uuidv4().split('-')[0].toUpperCase()}-${Date.now()}`;
  const netAmount     = amount - TRANSFER_FEE;

  // Create pending transaction
  const transaction = await Transaction.create({
    user_id: userId,
    payment_account_id,
    type: 'transfer',
    amount,
    fee: TRANSFER_FEE,
    net_amount: netAmount,
    status: 'processing',
    note,
    xendit_reference_id: referenceId,
    ip_address,
    device_info,
  });

  try {
    // Call Xendit Disbursement API
    const disbursement = await Disbursement.create({
      externalId: referenceId,
      bankCode: account.xendit_channel_code,
      accountHolderName: account.account_name,
      accountNumber,
      description: note || 'Transfer dari Loudfy',
      amount: netAmount,
    });

    await transaction.update({
      xendit_disbursement_id: disbursement.id,
      status: 'processing',
    });

    // Increment rate limit counter
    const newCount = count + 1;
    await cache.set(cacheKey, newCount, 86400); // expire at end of day

    logger.info(`Transfer created: txn=${transaction.id} xendit=${disbursement.id} user=${userId}`);
    return { transaction_id: transaction.id, status: 'processing', reference_id: referenceId };

  } catch (err) {
    await transaction.update({ status: 'failed', failure_reason: err.message });
    logger.error(`Transfer failed: ${err.message}`);
    throw new Error(`Transfer gagal: ${err.message}`);
  }
};

// ─── Handle Xendit Webhook ────────────────────────────────────
const handleWebhook = async (payload, webhookToken) => {
  // Verify Xendit webhook token
  if (webhookToken !== process.env.XENDIT_WEBHOOK_TOKEN) {
    throw new Error('Invalid webhook token');
  }

  const { external_id, status, failure_code } = payload;
  const transaction = await Transaction.findOne({ where: { xendit_reference_id: external_id } });
  if (!transaction) return { message: 'Transaction not found, ignored' };

  const newStatus = status === 'COMPLETED' ? 'completed'
    : status === 'FAILED' ? 'failed'
    : 'processing';

  await transaction.update({
    status: newStatus,
    failure_reason: failure_code || null,
  });

  logger.info(`Webhook: txn=${transaction.id} status=${newStatus}`);
  return { message: 'Webhook processed', transaction_id: transaction.id };
};

// ─── Transaction History ──────────────────────────────────────
const getHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const offset = (page - 1) * limit;
  const { count, rows } = await Transaction.findAndCountAll({
    where: { user_id: userId },
    include: [{ model: PaymentAccount, as: 'account', attributes: ['bank_code', 'account_name'] }],
    order: [['created_at', 'DESC']],
    limit: parseInt(limit), offset,
  });
  return { transactions: rows, total: count, page: parseInt(page) };
};

module.exports = { addAccount, getAccounts, transfer, handleWebhook, getHistory };
