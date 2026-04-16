'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('playlists', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      cover_url: { type: Sequelize.STRING(512), allowNull: true },
      is_public: { type: Sequelize.BOOLEAN, defaultValue: true },
      total_songs: { type: Sequelize.INTEGER, defaultValue: 0 },
      total_duration_sec: { type: Sequelize.INTEGER, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('playlists', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('playlists');
  },
};
