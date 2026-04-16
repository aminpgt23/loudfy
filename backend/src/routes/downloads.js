const express = require('express');
const router  = express.Router();
const dl      = require('../controllers/downloadsController');
const { authenticate, requirePremium } = require('../middleware/auth');

router.post('/:songId',          authenticate, requirePremium, dl.createDownload);
router.post('/:songId/complete', authenticate, requirePremium, dl.completeDownload);
router.delete('/:songId',        authenticate, dl.deleteDownload);

module.exports = router;
