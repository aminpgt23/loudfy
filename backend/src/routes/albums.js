const express = require('express');
const router  = express.Router();
const c       = require('../controllers/albumsArtistsController');
const { authenticate } = require('../middleware/auth');

// Albums
router.get('/albums',            authenticate, c.listAlbums);
router.get('/albums/:id',        authenticate, c.getAlbum);

// Artists
router.get('/artists/:id',       authenticate, c.getArtist);
router.post('/artists/:id/follow',   authenticate, c.followArtist);
router.delete('/artists/:id/follow', authenticate, c.unfollowArtist);

module.exports = router;
