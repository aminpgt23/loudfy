const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = require('./User');
const { Song, Artist, Album } = require('./Music');

const Playlist = sequelize.define('Playlist', {
  id:                 { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:            { type: DataTypes.UUID, allowNull: false },
  name:               { type: DataTypes.STRING(150), allowNull: false },
  description:        { type: DataTypes.TEXT, allowNull: true },
  cover_url:          { type: DataTypes.STRING(512), allowNull: true },
  is_public:          { type: DataTypes.BOOLEAN, defaultValue: true },
  total_songs:        { type: DataTypes.INTEGER, defaultValue: 0 },
  total_duration_sec: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'playlists' });

const PlaylistSong = sequelize.define('PlaylistSong', {
  playlist_id:{ type: DataTypes.UUID, allowNull: false },
  song_id:    { type: DataTypes.UUID, allowNull: false },
  position:   { type: DataTypes.INTEGER, defaultValue: 0 },
  added_by:   { type: DataTypes.UUID, allowNull: true },
  added_at:   { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'playlist_songs', timestamps: false });

const LikedSong = sequelize.define('LikedSong', {
  user_id:    { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  song_id:    { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'liked_songs', timestamps: false });

const FollowedArtist = sequelize.define('FollowedArtist', {
  user_id:    { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  artist_id:  { type: DataTypes.UUID, allowNull: false, primaryKey: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'followed_artists', timestamps: false });

const ListeningHistory = sequelize.define('ListeningHistory', {
  id:           { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:      { type: DataTypes.UUID, allowNull: false },
  song_id:      { type: DataTypes.UUID, allowNull: false },
  progress_sec: { type: DataTypes.INTEGER, defaultValue: 0 },
  completed:    { type: DataTypes.BOOLEAN, defaultValue: false },
  listened_at:  { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'listening_history', timestamps: false });

const Download = sequelize.define('Download', {
  id:         { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:    { type: DataTypes.UUID, allowNull: false },
  song_id:    { type: DataTypes.UUID, allowNull: false },
  status:     { type: DataTypes.ENUM('pending', 'downloading', 'completed', 'failed', 'deleted'), defaultValue: 'pending' },
  local_path: { type: DataTypes.STRING(512), allowNull: true },
  file_size:  { type: DataTypes.BIGINT, allowNull: true },
}, { tableName: 'downloads' });

const PaymentAccount = sequelize.define('PaymentAccount', {
  id:                  { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:             { type: DataTypes.UUID, allowNull: false },
  bank_code:           { type: DataTypes.STRING(20), allowNull: false },
  account_number_enc:  { type: DataTypes.TEXT, allowNull: false },
  account_name:        { type: DataTypes.STRING(150), allowNull: false },
  is_verified:         { type: DataTypes.BOOLEAN, defaultValue: false },
  is_active:           { type: DataTypes.BOOLEAN, defaultValue: true },
  xendit_channel_code: { type: DataTypes.STRING(50), allowNull: true },
}, { tableName: 'payment_accounts' });

const Transaction = sequelize.define('Transaction', {
  id:                     { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  user_id:                { type: DataTypes.UUID, allowNull: false },
  payment_account_id:     { type: DataTypes.UUID, allowNull: true },
  type:                   { type: DataTypes.ENUM('transfer', 'subscription', 'refund'), defaultValue: 'transfer' },
  amount:                 { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  fee:                    { type: DataTypes.DECIMAL(15, 2), defaultValue: 0 },
  net_amount:             { type: DataTypes.DECIMAL(15, 2), allowNull: false },
  status:                 { type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed', 'reversed'), defaultValue: 'pending' },
  note:                   { type: DataTypes.STRING(255), allowNull: true },
  xendit_disbursement_id: { type: DataTypes.STRING(255), allowNull: true },
  xendit_reference_id:    { type: DataTypes.STRING(255), allowNull: true },
  failure_reason:         { type: DataTypes.STRING(255), allowNull: true },
  ip_address:             { type: DataTypes.STRING(45), allowNull: true },
  device_info:            { type: DataTypes.JSON, allowNull: true },
}, { tableName: 'transactions' });

// ─── Associations ─────────────────────────────────────────────
User.hasMany(Playlist, { foreignKey: 'user_id', as: 'playlists' });
Playlist.belongsTo(User, { foreignKey: 'user_id', as: 'owner' });

Playlist.belongsToMany(Song, { through: PlaylistSong, foreignKey: 'playlist_id', otherforeignKey: 'song_id', as: 'songs' });
Song.belongsToMany(Playlist, { through: PlaylistSong, foreignKey: 'song_id', as: 'playlists' });

User.belongsToMany(Song,   { through: LikedSong,      foreignKey: 'user_id',   as: 'likedSongs' });
User.belongsToMany(Artist, { through: FollowedArtist, foreignKey: 'user_id',   as: 'followedArtists' });

User.hasMany(ListeningHistory, { foreignKey: 'user_id', as: 'history' });
ListeningHistory.belongsTo(Song, { foreignKey: 'song_id', as: 'song' });

User.hasMany(Download, { foreignKey: 'user_id', as: 'downloads' });
Download.belongsTo(Song, { foreignKey: 'song_id', as: 'song' });

User.hasMany(PaymentAccount, { foreignKey: 'user_id', as: 'paymentAccounts' });
PaymentAccount.hasMany(Transaction, { foreignKey: 'payment_account_id', as: 'transactions' });
Transaction.belongsTo(PaymentAccount, { foreignKey: 'payment_account_id', as: 'account' });
User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions' });

module.exports = {
  Playlist, PlaylistSong, LikedSong, FollowedArtist,
  ListeningHistory, Download, PaymentAccount, Transaction,
};
