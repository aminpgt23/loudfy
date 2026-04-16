const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Artist = sequelize.define('Artist', {
  id:                { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:           { type: DataTypes.UUID, allowNull: true },
  name:              { type: DataTypes.STRING(150), allowNull: false },
  bio:               { type: DataTypes.TEXT, allowNull: true },
  image_url:         { type: DataTypes.STRING(512), allowNull: true },
  banner_url:        { type: DataTypes.STRING(512), allowNull: true },
  is_verified:       { type: DataTypes.BOOLEAN, defaultValue: false },
  followers_count:   { type: DataTypes.INTEGER, defaultValue: 0 },
  monthly_listeners: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'artists' });

const Album = sequelize.define('Album', {
  id:                  { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  artist_id:           { type: DataTypes.UUID, allowNull: false },
  title:               { type: DataTypes.STRING(200), allowNull: false },
  cover_url:           { type: DataTypes.STRING(512), allowNull: true },
  cover_color:         { type: DataTypes.STRING(7), allowNull: true },
  release_date:        { type: DataTypes.DATEONLY, allowNull: true },
  type:                { type: DataTypes.ENUM('album', 'single', 'ep', 'compilation'), defaultValue: 'album' },
  total_tracks:        { type: DataTypes.INTEGER, defaultValue: 0 },
  is_published:        { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'albums' });

const Song = sequelize.define('Song', {
  id:           { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  album_id:     { type: DataTypes.UUID, allowNull: true },
  artist_id:    { type: DataTypes.UUID, allowNull: false },
  title:        { type: DataTypes.STRING(200), allowNull: false },
  duration_sec: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  file_key:     { type: DataTypes.STRING(512), allowNull: false },
  file_size:    { type: DataTypes.BIGINT, allowNull: true },
  cover_url:    { type: DataTypes.STRING(512), allowNull: true },
  track_number: { type: DataTypes.INTEGER, allowNull: true },
  play_count:   { type: DataTypes.BIGINT, defaultValue: 0 },
  is_premium:   { type: DataTypes.BOOLEAN, defaultValue: false },
  is_published: { type: DataTypes.BOOLEAN, defaultValue: true },
  genre:        { type: DataTypes.STRING(50), allowNull: true },
  lyrics:       { type: DataTypes.TEXT('long'), allowNull: true },
}, { tableName: 'songs' });

// ─── Associations ─────────────────────────────────────────────
Artist.hasMany(Album,  { foreignKey: 'artist_id', as: 'albums' });
Album.belongsTo(Artist,{ foreignKey: 'artist_id', as: 'artist' });

Artist.hasMany(Song,   { foreignKey: 'artist_id', as: 'songs' });
Song.belongsTo(Artist, { foreignKey: 'artist_id', as: 'artist' });

Album.hasMany(Song,    { foreignKey: 'album_id',  as: 'songs' });
Song.belongsTo(Album,  { foreignKey: 'album_id',  as: 'album' });

module.exports = { Artist, Album, Song };
