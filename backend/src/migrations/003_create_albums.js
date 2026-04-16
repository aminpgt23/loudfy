'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('albums', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      artist_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'artists', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      title: { type: Sequelize.STRING(200), allowNull: false },
      cover_url: { type: Sequelize.STRING(512), allowNull: true },
      cover_color: { type: Sequelize.STRING(7), allowNull: true, comment: 'Dominant hex color extracted from cover' },
      release_date: { type: Sequelize.DATEONLY, allowNull: true },
      type: { type: Sequelize.ENUM('album', 'single', 'ep', 'compilation'), defaultValue: 'album' },
      total_tracks: { type: Sequelize.INTEGER, defaultValue: 0 },
      is_published: { type: Sequelize.BOOLEAN, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('albums', ['artist_id']);
    await queryInterface.addIndex('albums', ['release_date']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('albums');
  },
};
