const { Playlist, PlaylistSong } = require('../models/index');
const { Song, Artist, Album } = require('../models/Music');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { sequelize } = require('../config/database');

const SONG_INCLUDE = [
  { model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url'] },
  { model: Album,  as: 'album',  attributes: ['id', 'title', 'cover_url'] },
];

// Create playlist
exports.create = asyncHandler(async (req, res) => {
  const { name, description, is_public = true } = req.body;
  if (!name) throw new AppError('Playlist name required', 400);
  const playlist = await Playlist.create({ user_id: req.user.id, name, description, is_public });
  res.status(201).json({ success: true, data: playlist });
});

// Get user's playlists
exports.myPlaylists = asyncHandler(async (req, res) => {
  const playlists = await Playlist.findAll({ where: { user_id: req.user.id }, order: [['updated_at', 'DESC']] });
  res.json({ success: true, data: playlists });
});

// Get playlist by ID with songs
exports.getById = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findByPk(req.params.id, {
    include: [{
      model: Song, as: 'songs', include: SONG_INCLUDE,
      through: { attributes: ['position', 'added_at'] },
      order: [[PlaylistSong, 'position', 'ASC']],
    }],
  });
  if (!playlist) throw new AppError('Playlist not found', 404);
  if (!playlist.is_public && playlist.user_id !== req.user.id) throw new AppError('Access denied', 403);
  res.json({ success: true, data: playlist });
});

// Update playlist
exports.update = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findByPk(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);
  if (playlist.user_id !== req.user.id) throw new AppError('Access denied', 403);
  const { name, description, is_public, cover_url } = req.body;
  await playlist.update({ name, description, is_public, cover_url });
  res.json({ success: true, data: playlist });
});

// Delete playlist
exports.remove = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findByPk(req.params.id);
  if (!playlist) throw new AppError('Playlist not found', 404);
  if (playlist.user_id !== req.user.id) throw new AppError('Access denied', 403);
  await playlist.destroy();
  res.json({ success: true, message: 'Playlist deleted' });
});

// Add song to playlist
exports.addSong = asyncHandler(async (req, res) => {
  const { song_id } = req.body;
  if (!song_id) throw new AppError('song_id required', 400);
  const playlist = await Playlist.findByPk(req.params.id);
  if (!playlist || playlist.user_id !== req.user.id) throw new AppError('Access denied', 403);

  const song = await Song.findByPk(song_id);
  if (!song) throw new AppError('Song not found', 404);

  const maxPos = await PlaylistSong.max('position', { where: { playlist_id: playlist.id } }) || 0;
  await PlaylistSong.findOrCreate({
    where: { playlist_id: playlist.id, song_id },
    defaults: { position: maxPos + 1, added_by: req.user.id, added_at: new Date() },
  });

  // Update totals
  const totalSongs = await PlaylistSong.count({ where: { playlist_id: playlist.id } });
  const totalDuration = await Song.sum('duration_sec', {
    where: { id: { [require('sequelize').Op.in]: [(await PlaylistSong.findAll({ where: { playlist_id: playlist.id }, attributes: ['song_id'] })).map(ps => ps.song_id)] } },
  });
  await playlist.update({ total_songs: totalSongs, total_duration_sec: totalDuration || 0 });

  res.json({ success: true, message: 'Song added to playlist' });
});

// Remove song from playlist
exports.removeSong = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findByPk(req.params.id);
  if (!playlist || playlist.user_id !== req.user.id) throw new AppError('Access denied', 403);
  await PlaylistSong.destroy({ where: { playlist_id: req.params.id, song_id: req.params.songId } });
  const count = await PlaylistSong.count({ where: { playlist_id: playlist.id } });
  await playlist.update({ total_songs: count });
  res.json({ success: true, message: 'Song removed from playlist' });
});
