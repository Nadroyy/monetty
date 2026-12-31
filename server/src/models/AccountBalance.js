const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AccountBalance = sequelize.define('AccountBalance', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    account: {
      type: DataTypes.STRING(32),
      allowNull: false
    },
    opening_balance: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: { args: [0], msg: 'El saldo inicial no puede ser negativo.' }
      }
    },
    opening_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    opening_timestamp: {
      type: DataTypes.DATE,
      allowNull: false
    }
  }, {
    tableName: 'account_balances',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      { unique: true, fields: ['user_id', 'account'] },
      { fields: ['user_id'] }
    ]
  });

  return AccountBalance;
};
