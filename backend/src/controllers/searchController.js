const { Song, Artist, Album } = require('../models/Music');
const { Playlist } = require('../models/index');
const { cache } = require('../config/redis');
const { asyncHandler } = require('../middleware/errorHandler');
const { Op, literal } = require('sequelize');

const SONG_INCLUDE = [
  { model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url'] },
  { model: Album,  as: 'album',  attributes: ['id', 'title', 'cover_url'] },
];

exports.search = asyncHandler(async (req, res) => {
  const { q = '', type = 'all', page = 1, limit = 15 } = req.query;
  if (!q.trim()) return res.json({ success: true, data: { songs: [], albums: [], artists: [], playlists: [] } });

  const searchTerm = `%${q.trim()}%`;
  const offset = (page - 1) * limit;
  const results = {};

  const isSong    = type === 'all' || type === 'song';
  const isAlbum   = type === 'all' || type === 'album';
  const isArtist  = type === 'all' || type === 'artist';
  const isPlaylist= type === 'all' || type === 'playlist';

  const [songs, albums, artists, playlists] = await Promise.all([
    isSong ? Song.findAll({
      where: { title: { [Op.like]: searchTerm }, is_published: true },
      include: SONG_INCLUDE, limit: parseInt(limit), offset, order: [['play_count', 'DESC']],
    }) : [],
    isAlbum ? Album.findAll({
      where: { title: { [Op.like]: searchTerm }, is_published: true },
      include: [{ model: Artist, as: 'artist', attributes: ['id', 'name'] }],
      limit: parseInt(limit), offset,
    }) : [],
    isArtist ? Artist.findAll({
      where: { name: { [Op.like]: searchTerm } },
      limit: parseInt(limit), offset, order: [['followers_count', 'DESC']],
    }) : [],
    isPlaylist ? Playlist.findAll({
      where: { name: { [Op.like]: searchTerm }, is_public: true },
      limit: parseInt(limit), offset,
    }) : [],
  ]);

  res.json({ success: true, data: { songs, albums, artists, playlists, query: q } });
});

// Trending — top played songs this week
exports.trending = asyncHandler(async (req, res) => {
  const cacheKey = 'trending:songs';
  const cached = await cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached });

  const songs = await Song.findAll({
    where: { is_published: true },
    include: SONG_INCLUDE,
    limit: 20,
    order: [['play_count', 'DESC']],
  });
  await cache.set(cacheKey, songs, 600); // 10min cache
  res.json({ success: true, data: songs });
});

// New Releases — last 30 days
exports.newReleases = asyncHandler(async (req, res) => {
  const cacheKey = 'new_releases';
  const cached = await cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached });

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const albums = await Album.findAll({
    where: { is_published: true, release_date: { [Op.gte]: thirtyDaysAgo } },
    include: [{ model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url'] }],
    limit: 20, order: [['release_date', 'DESC']],
  });
  await cache.set(cacheKey, albums, 1800); // 30min
  res.json({ success: true, data: albums });
});

// Recommendations based on listening history genre
exports.recommendations = asyncHandler(async (req, res) => {
  const { ListeningHistory } = require('../models/index');
  const { Op, literal } = require('sequelize');

  let recommended;
  if (req.user) {
    // Get user's most listened genres
    const history = await ListeningHistory.findAll({
      where: { user_id: req.user.id },
      include: [{ model: Song, as: 'song', attributes: ['genre'] }],
      limit: 50, order: [['listened_at', 'DESC']],
    });
    const genres = [...new Set(history.map(h => h.song?.genre).filter(Boolean))].slice(0, 3);

    if (genres.length > 0) {
      recommended = await Song.findAll({
        where: { genre: { [Op.in]: genres }, is_published: true },
        include: SONG_INCLUDE, limit: 20, order: literal('RAND()'),
      });
    }
  }

  if (!recommended || recommended.length === 0) {
    recommended = await Song.findAll({
      where: { is_published: true }, include: SONG_INCLUDE,
      limit: 20, order: literal('RAND()'),
    });
  }

  res.json({ success: true, data: recommended });
});
