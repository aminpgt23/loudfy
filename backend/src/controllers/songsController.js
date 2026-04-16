const { Song, Artist, Album } = require('../models/Music');
const { LikedSong, ListeningHistory } = require('../models/index');
const { getSignedUrl, headObject, getObjectStream, BUCKETS } = require('../config/s3');
const { cache } = require('../config/redis');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { Op } = require('sequelize');

const SONG_INCLUDE = [
  { model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url', 'is_verified'] },
  { model: Album,  as: 'album',  attributes: ['id', 'title', 'cover_url', 'cover_color', 'release_date'] },
];

// ─── List Songs ─────────────────────────────────────────────────
exports.list = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, genre } = req.query;
  const offset = (page - 1) * limit;
  const where = { is_published: true };
  if (genre) where.genre = genre;

  const cacheKey = `songs:list:${page}:${limit}:${genre || 'all'}`;
  const cached = await cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached });

  const { count, rows } = await Song.findAndCountAll({
    where, include: SONG_INCLUDE, limit: parseInt(limit), offset, order: [['created_at', 'DESC']],
  });

  const data = { songs: rows, total: count, page: parseInt(page), pages: Math.ceil(count / limit) };
  await cache.set(cacheKey, data, 120);
  res.json({ success: true, data });
});

// ─── Get Song By ID ─────────────────────────────────────────────
exports.getById = asyncHandler(async (req, res) => {
  const song = await Song.findOne({
    where: { id: req.params.id, is_published: true },
    include: SONG_INCLUDE,
  });
  if (!song) throw new AppError('Song not found', 404);

  // Attach signed cover URL
  const streamUrl = await getSignedUrl(BUCKETS.AUDIO, song.file_key);
  const result = { ...song.toJSON(), streamUrl };

  // Is liked?
  if (req.user) {
    const liked = await LikedSong.findOne({ where: { user_id: req.user.id, song_id: song.id } });
    result.isLiked = !!liked;
  }

  res.json({ success: true, data: result });
});

// ─── Stream (HTTP Range) ─────────────────────────────────────────
exports.stream = asyncHandler(async (req, res) => {
  const song = await Song.findByPk(req.params.id, { attributes: ['id', 'file_key', 'file_size', 'is_premium'] });
  if (!song) throw new AppError('Song not found', 404);
  if (song.is_premium && req.user?.role === 'free') throw new AppError('Premium required', 403);

  const range = req.headers.range;
  const fileSize = song.file_size || 0;

  if (!range) {
    // Return signed URL redirect for full file
    const signedUrl = await getSignedUrl(BUCKETS.AUDIO, song.file_key);
    return res.redirect(302, signedUrl);
  }

  // HTTP Range request → 206 Partial Content
  const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
  const start = parseInt(startStr, 10);
  const end   = endStr ? parseInt(endStr, 10) : fileSize - 1;
  const chunkSize = end - start + 1;

  res.writeHead(206, {
    'Content-Range': `bytes ${start}-${end}/${fileSize}`,
    'Accept-Ranges': 'bytes',
    'Content-Length': chunkSize,
    'Content-Type': 'audio/mpeg',
    'Cache-Control': 'no-cache',
  });

  const stream = getObjectStream(BUCKETS.AUDIO, song.file_key, `bytes=${start}-${end}`);
  stream.pipe(res);

  // Track play count (fire and forget)
  Song.increment('play_count', { where: { id: song.id } }).catch(() => {});
  if (req.user) {
    ListeningHistory.create({ user_id: req.user.id, song_id: song.id, progress_sec: 0 }).catch(() => {});
  }
});

// ─── Like / Unlike ──────────────────────────────────────────────
exports.like = asyncHandler(async (req, res) => {
  const song = await Song.findByPk(req.params.id);
  if (!song) throw new AppError('Song not found', 404);
  await LikedSong.findOrCreate({ where: { user_id: req.user.id, song_id: req.params.id }, defaults: {} });
  res.json({ success: true, message: 'Song liked' });
});

exports.unlike = asyncHandler(async (req, res) => {
  await LikedSong.destroy({ where: { user_id: req.user.id, song_id: req.params.id } });
  res.json({ success: true, message: 'Song unliked' });
});
