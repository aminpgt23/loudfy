'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('songs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      album_id: {
        type: Sequelize.UUID, allowNull: true,
        references: { model: 'albums', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      artist_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'artists', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      title: { type: Sequelize.STRING(200), allowNull: false },
      duration_sec: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      file_key: { type: Sequelize.STRING(512), allowNull: false, comment: 'S3 object key for audio' },
      file_size: { type: Sequelize.BIGINT, allowNull: true },
      cover_url: { type: Sequelize.STRING(512), allowNull: true },
      track_number: { type: Sequelize.INTEGER, allowNull: true },
      play_count: { type: Sequelize.BIGINT, defaultValue: 0 },
      is_premium: { type: Sequelize.BOOLEAN, defaultValue: false },
      is_published: { type: Sequelize.BOOLEAN, defaultValue: true },
      genre: { type: Sequelize.STRING(50), allowNull: true },
      lyrics: { type: Sequelize.TEXT('long'), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('songs', ['artist_id']);
    await queryInterface.addIndex('songs', ['album_id']);
    await queryInterface.addIndex('songs', ['play_count']);
    await queryInterface.addIndex('songs', ['genre']);
    // Full-text search index
    await queryInterface.sequelize.query('ALTER TABLE songs ADD FULLTEXT INDEX ft_songs_title (title)');
  },

  async down(queryInterface) {
    await queryInterface.dropTable('songs');
  },
};
