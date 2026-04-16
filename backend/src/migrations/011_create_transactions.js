'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('transactions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      payment_account_id: {
        type: Sequelize.UUID, allowNull: true,
        references: { model: 'payment_accounts', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      type: { type: Sequelize.ENUM('transfer', 'subscription', 'refund'), defaultValue: 'transfer' },
      amount: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
      fee: { type: Sequelize.DECIMAL(15, 2), defaultValue: 0 },
      net_amount: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
      status: { type: Sequelize.ENUM('pending', 'processing', 'completed', 'failed', 'reversed'), defaultValue: 'pending' },
      note: { type: Sequelize.STRING(255), allowNull: true },
      xendit_disbursement_id: { type: Sequelize.STRING(255), allowNull: true, unique: true },
      xendit_reference_id: { type: Sequelize.STRING(255), allowNull: true },
      failure_reason: { type: Sequelize.STRING(255), allowNull: true },
      ip_address: { type: Sequelize.STRING(45), allowNull: true },
      device_info: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('transactions', ['user_id', 'status']);
    await queryInterface.addIndex('transactions', ['xendit_disbursement_id']);
    await queryInterface.addIndex('transactions', ['created_at']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable('transactions');
  },
};
