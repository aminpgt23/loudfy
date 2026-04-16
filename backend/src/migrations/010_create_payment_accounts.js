'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('payment_accounts', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      bank_code: { type: Sequelize.STRING(20), allowNull: false, comment: 'BCA, BNI, BRI, MANDIRI, OVO, GOPAY, DANA' },
      account_number_enc: { type: Sequelize.TEXT, allowNull: false, comment: 'AES-256 encrypted account number' },
      account_name: { type: Sequelize.STRING(150), allowNull: false },
      is_verified: { type: Sequelize.BOOLEAN, defaultValue: false },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
      xendit_channel_code: { type: Sequelize.STRING(50), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('payment_accounts', ['user_id', 'is_active']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('payment_accounts');
  },
};
