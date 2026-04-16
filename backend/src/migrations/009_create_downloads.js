'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('downloads', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      song_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'songs', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      status: { type: Sequelize.ENUM('pending', 'downloading', 'completed', 'failed', 'deleted'), defaultValue: 'pending' },
      local_path: { type: Sequelize.STRING(512), allowNull: true },
      file_size: { type: Sequelize.BIGINT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addConstraint('downloads', {
      fields: ['user_id', 'song_id'],
      type: 'unique',
      name: 'uq_user_song_download',
    });
    await queryInterface.addIndex('downloads', ['user_id', 'status']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('downloads');
  },
};
