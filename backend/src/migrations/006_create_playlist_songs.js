'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('playlist_songs', {
      playlist_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'playlists', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      song_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'songs', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      position: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      added_by: {
        type: Sequelize.UUID, allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      added_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addConstraint('playlist_songs', {
      fields: ['playlist_id', 'song_id'],
      type: 'unique',
      name: 'uq_playlist_song',
    });
    await queryInterface.addIndex('playlist_songs', ['playlist_id', 'position']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('playlist_songs');
  },
};
