const paymentService = require('../services/paymentService');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const bcrypt = require('bcryptjs');

// POST /payments/accounts — add bank/ewallet
exports.addAccount = asyncHandler(async (req, res) => {
  const { bank_code, account_number, account_name } = req.body;
  if (!bank_code || !account_number || !account_name) {
    throw new AppError('bank_code, account_number, account_name required', 400);
  }
  const account = await paymentService.addAccount(req.user.id, { bank_code, account_number, account_name });
  res.status(201).json({ success: true, data: account });
});

// GET /payments/accounts — list user's accounts
exports.getAccounts = asyncHandler(async (req, res) => {
  const accounts = await paymentService.getAccounts(req.user.id);
  res.json({ success: true, data: accounts });
});

// DELETE /payments/accounts/:id
exports.deleteAccount = asyncHandler(async (req, res) => {
  const { PaymentAccount } = require('../models/index');
  const account = await PaymentAccount.findOne({ where: { id: req.params.id, user_id: req.user.id } });
  if (!account) throw new AppError('Account not found', 404);
  await account.update({ is_active: false });
  res.json({ success: true, message: 'Account removed' });
});

// POST /payments/transfer
exports.transfer = asyncHandler(async (req, res) => {
  const { payment_account_id, amount, note, pin } = req.body;
  if (!payment_account_id || !amount) throw new AppError('payment_account_id and amount required', 400);
  if (!pin) throw new AppError('PIN required for transfer', 400);

  // Verify PIN
  if (!req.user.pin_hash) throw new AppError('Please set your PIN first (/auth/pin)', 403);
  const validPin = await req.user.validatePin(pin);
  if (!validPin) throw new AppError('Invalid PIN', 401);

  const result = await paymentService.transfer(
    req.user.id,
    req.user.created_at,
    {
      payment_account_id,
      amount: parseFloat(amount),
      note,
      ip_address: req.ip,
      device_info: {
        userAgent: req.headers['user-agent'],
        platform: req.headers['x-platform'] || 'unknown',
        appVersion: req.headers['x-app-version'] || 'unknown',
      },
    }
  );
  res.json({ success: true, data: result });
});

// GET /payments/history
exports.history = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const data = await paymentService.getHistory(req.user.id, { page, limit });
  res.json({ success: true, data });
});

// POST /payments/webhook — Xendit callback
exports.webhook = asyncHandler(async (req, res) => {
  const webhookToken = req.headers['x-callback-token'];
  const result = await paymentService.handleWebhook(req.body, webhookToken);
  res.json({ success: true, ...result });
});
