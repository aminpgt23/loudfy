const express = require('express');
const router  = express.Router();
const search  = require('../controllers/searchController');
const { authenticate } = require('../middleware/auth');

router.get('/search',           authenticate, search.search);
router.get('/trending',         authenticate, search.trending);
router.get('/new-releases',     authenticate, search.newReleases);
router.get('/recommendations',  authenticate, search.recommendations);

module.exports = router;
