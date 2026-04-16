const express = require('express');
const router  = express.Router();
const pay     = require('../controllers/paymentsController');
const { authenticate } = require('../middleware/auth');

router.post('/webhook',           pay.webhook); // No auth — Xendit calls this
router.use(authenticate);
router.get('/accounts',           pay.getAccounts);
router.post('/accounts',          pay.addAccount);
router.delete('/accounts/:id',    pay.deleteAccount);
router.post('/transfer',          pay.transfer);
router.get('/history',            pay.history);

module.exports = router;
