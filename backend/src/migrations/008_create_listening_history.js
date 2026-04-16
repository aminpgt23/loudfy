'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('listening_history', {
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
      progress_sec: { type: Sequelize.INTEGER, defaultValue: 0, comment: 'Last playback position' },
      completed: { type: Sequelize.BOOLEAN, defaultValue: false },
      listened_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addIndex('listening_history', ['user_id', 'listened_at']);
    await queryInterface.addIndex('listening_history', ['song_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('listening_history');
  },
};
