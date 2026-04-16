const CryptoJS = require('crypto-js');

const SECRET = process.env.AES_SECRET_KEY || 'default_secret_key_32_chars_here';

const encrypt = (text) => CryptoJS.AES.encrypt(text, SECRET).toString();

const decrypt = (ciphertext) => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET);
  return bytes.toString(CryptoJS.enc.Utf8);
};

const maskAccount = (accountNumber) => {
  if (!accountNumber) return '';
  return accountNumber.slice(0, -4).replace(/./g, '*') + accountNumber.slice(-4);
};

module.exports = { encrypt, decrypt, maskAccount };
