const express = require('express');
const router  = express.Router();
const songs   = require('../controllers/songsController');
const { authenticate } = require('../middleware/auth');

// Public with optional auth for isLiked
router.get('/',             authenticate, songs.list);
router.get('/:id',          authenticate, songs.getById);
router.get('/:id/stream',   authenticate, songs.stream);
router.post('/:id/like',    authenticate, songs.like);
router.delete('/:id/like',  authenticate, songs.unlike);

module.exports = router;
