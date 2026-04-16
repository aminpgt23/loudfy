'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('artists', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID, allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      bio: { type: Sequelize.TEXT, allowNull: true },
      image_url: { type: Sequelize.STRING(512), allowNull: true },
      banner_url: { type: Sequelize.STRING(512), allowNull: true },
      is_verified: { type: Sequelize.BOOLEAN, defaultValue: false },
      followers_count: { type: Sequelize.INTEGER, defaultValue: 0 },
      monthly_listeners: { type: Sequelize.INTEGER, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('artists', ['name']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('artists');
  },
};
