const { Download } = require('../models/index');
const { Song, Artist, Album } = require('../models/Music');
const { getSignedUrl, BUCKETS } = require('../config/s3');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// POST /downloads/:songId
exports.createDownload = asyncHandler(async (req, res) => {
  if (req.user.role === 'free') throw new AppError('Downloads require Premium subscription', 403);

  const song = await Song.findByPk(req.params.songId, {
    include: [
      { model: Artist, as: 'artist', attributes: ['id', 'name'] },
      { model: Album,  as: 'album',  attributes: ['id', 'title', 'cover_url'] },
    ],
  });
  if (!song) throw new AppError('Song not found', 404);

  // Check if already downloaded
  const existing = await Download.findOne({
    where: { user_id: req.user.id, song_id: req.params.songId, status: 'completed' },
  });
  if (existing) return res.json({ success: true, message: 'Already downloaded', data: existing });

  // Generate signed download URL (1 hour TTL)
  const downloadUrl = await getSignedUrl(BUCKETS.AUDIO, song.file_key, 3600);

  // Create/update download record
  const [download] = await Download.findOrCreate({
    where: { user_id: req.user.id, song_id: req.params.songId },
    defaults: { status: 'pending' },
  });
  await download.update({ status: 'downloading' });

  res.json({
    success: true,
    data: {
      download_id: download.id,
      downloadUrl,
      song: {
        id: song.id,
        title: song.title,
        duration_sec: song.duration_sec,
        file_size: song.file_size,
        cover_url: song.cover_url || song.album?.cover_url,
        artist: song.artist?.name,
        album: song.album?.title,
      },
    },
  });
});

// POST /downloads/:songId/complete — called by mobile when download finishes
exports.completeDownload = asyncHandler(async (req, res) => {
  const { local_path } = req.body;
  const download = await Download.findOne({ where: { user_id: req.user.id, song_id: req.params.songId } });
  if (!download) throw new AppError('Download record not found', 404);
  await download.update({ status: 'completed', local_path });
  res.json({ success: true, message: 'Download marked complete' });
});

// DELETE /downloads/:songId
exports.deleteDownload = asyncHandler(async (req, res) => {
  const download = await Download.findOne({ where: { user_id: req.user.id, song_id: req.params.songId } });
  if (!download) throw new AppError('Download not found', 404);
  await download.update({ status: 'deleted', local_path: null });
  res.json({ success: true, message: 'Download deleted' });
});
