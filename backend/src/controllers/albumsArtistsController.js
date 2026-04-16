const { Artist, Album, Song } = require('../models/Music');
const { FollowedArtist } = require('../models/index');
const { cache } = require('../config/redis');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// Albums list
exports.listAlbums = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const cacheKey = `albums:list:${page}:${limit}`;
  const cached = await cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached });

  const { count, rows } = await Album.findAndCountAll({
    where: { is_published: true },
    include: [{ model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url'] }],
    limit: parseInt(limit), offset, order: [['release_date', 'DESC']],
  });
  const data = { albums: rows, total: count, page: parseInt(page) };
  await cache.set(cacheKey, data, 180);
  res.json({ success: true, data });
});

// Album detail with songs
exports.getAlbum = asyncHandler(async (req, res) => {
  const cacheKey = `album:${req.params.id}`;
  const cached = await cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached });

  const album = await Album.findOne({
    where: { id: req.params.id, is_published: true },
    include: [
      { model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url', 'is_verified'] },
      { model: Song,   as: 'songs',  where: { is_published: true }, order: [['track_number', 'ASC']], required: false },
    ],
  });
  if (!album) throw new AppError('Album not found', 404);
  await cache.set(cacheKey, album, 300);
  res.json({ success: true, data: album });
});

// Artist detail
exports.getArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findByPk(req.params.id, {
    include: [
      {
        model: Album, as: 'albums',
        where: { is_published: true }, required: false,
        order: [['release_date', 'DESC']], limit: 10,
      },
    ],
  });
  if (!artist) throw new AppError('Artist not found', 404);

  const popularSongs = await Song.findAll({
    where: { artist_id: artist.id, is_published: true },
    limit: 10, order: [['play_count', 'DESC']],
    include: [{ model: Album, as: 'album', attributes: ['id', 'title', 'cover_url'] }],
  });

  let isFollowing = false;
  if (req.user) {
    const followed = await FollowedArtist.findOne({ where: { user_id: req.user.id, artist_id: artist.id } });
    isFollowing = !!followed;
  }

  res.json({ success: true, data: { ...artist.toJSON(), popularSongs, isFollowing } });
});

// Follow / Unfollow artist
exports.followArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findByPk(req.params.id);
  if (!artist) throw new AppError('Artist not found', 404);
  await FollowedArtist.findOrCreate({ where: { user_id: req.user.id, artist_id: req.params.id }, defaults: {} });
  await Artist.increment('followers_count', { where: { id: req.params.id } });
  res.json({ success: true, message: 'Artist followed' });
});

exports.unfollowArtist = asyncHandler(async (req, res) => {
  const deleted = await FollowedArtist.destroy({ where: { user_id: req.user.id, artist_id: req.params.id } });
  if (deleted) await Artist.decrement('followers_count', { where: { id: req.params.id } });
  res.json({ success: true, message: 'Artist unfollowed' });
});
