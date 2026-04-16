const { LikedSong, FollowedArtist, Download, ListeningHistory } = require('../models/index');
const { Song, Artist, Album } = require('../models/Music');
const { asyncHandler } = require('../middleware/errorHandler');

const SONG_INCLUDE = [
  { model: Artist, as: 'artist', attributes: ['id', 'name', 'image_url'] },
  { model: Album,  as: 'album',  attributes: ['id', 'title', 'cover_url', 'cover_color'] },
];

// GET /me — current user profile
exports.profile = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user.toSafeJSON() });
});

// GET /me/library — liked songs, followed artists
exports.library = asyncHandler(async (req, res) => {
  const [likedSongs, followedArtists] = await Promise.all([
    Song.findAll({
      include: [
        ...SONG_INCLUDE,
        { model: LikedSong, as: 'likedSongs', where: { user_id: req.user.id }, attributes: ['created_at'] },
      ],
      order: [[LikedSong, 'created_at', 'DESC']], limit: 50,
    }).catch(() => []),
    Artist.findAll({
      include: [
        { model: FollowedArtist, as: 'followedArtists', where: { user_id: req.user.id }, attributes: ['created_at'], required: true },
      ],
      order: [[FollowedArtist, 'created_at', 'DESC']],
    }).catch(() => []),
  ]);
  res.json({ success: true, data: { likedSongs, followedArtists } });
});

// Shortcut: liked songs via LikedSong join table
exports.likedSongs = asyncHandler(async (req, res) => {
  const liked = await LikedSong.findAll({
    where: { user_id: req.user.id },
    include: [{ model: Song, as: 'song', include: SONG_INCLUDE }],
    order: [['created_at', 'DESC']],
    limit: 100,
  });
  res.json({ success: true, data: liked.map(l => l.song) });
});

// GET /me/history
exports.history = asyncHandler(async (req, res) => {
  const { limit = 30 } = req.query;
  const history = await ListeningHistory.findAll({
    where: { user_id: req.user.id },
    include: [{ model: Song, as: 'song', include: SONG_INCLUDE }],
    order: [['listened_at', 'DESC']], limit: parseInt(limit),
  });
  res.json({ success: true, data: history });
});

// GET /me/downloads
exports.downloads = asyncHandler(async (req, res) => {
  const downloads = await Download.findAll({
    where: { user_id: req.user.id, status: 'completed' },
    include: [{ model: Song, as: 'song', include: SONG_INCLUDE }],
    order: [['created_at', 'DESC']],
  });
  res.json({ success: true, data: downloads });
});

// PUT /me/profile — update name, profile_img
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, profile_img } = req.body;
  if (name) req.user.name = name;
  if (profile_img) req.user.profile_img = profile_img;
  await req.user.save();
  res.json({ success: true, data: req.user.toSafeJSON() });
});
