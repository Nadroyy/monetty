'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('account_balances', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      account: {
        type: Sequelize.STRING(32),
        allowNull: false
      },
      opening_balance: {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false
      },
      opening_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      opening_timestamp: {
        type: Sequelize.DATE,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('account_balances', ['user_id', 'account'], {
      unique: true,
      name: 'idx_account_balances_user_account'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('account_balances');
  }
};
