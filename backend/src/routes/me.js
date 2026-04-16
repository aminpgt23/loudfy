const express = require('express');
const router  = express.Router();
const me      = require('../controllers/meController');
const { authenticate } = require('../middleware/auth');

router.get('/',           authenticate, me.profile);
router.put('/',           authenticate, me.updateProfile);
router.get('/library',    authenticate, me.library);
router.get('/liked',      authenticate, me.likedSongs);
router.get('/history',    authenticate, me.history);
router.get('/downloads',  authenticate, me.downloads);

module.exports = router;
