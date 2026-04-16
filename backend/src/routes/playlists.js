const express = require('express');
const router  = express.Router();
const p       = require('../controllers/playlistsController');
const { authenticate } = require('../middleware/auth');

router.get('/',                              authenticate, p.myPlaylists);
router.post('/',                             authenticate, p.create);
router.get('/:id',                           authenticate, p.getById);
router.put('/:id',                           authenticate, p.update);
router.delete('/:id',                        authenticate, p.remove);
router.post('/:id/songs',                    authenticate, p.addSong);
router.delete('/:id/songs/:songId',          authenticate, p.removeSong);

module.exports = router;
