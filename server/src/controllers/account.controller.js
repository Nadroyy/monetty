const { Op } = require('sequelize');
const { AccountBalance, Transaction } = require('../models');
const { ACCOUNTS } = require('../utils/accounts');

const calculateAccountSummaries = (settings, transactions) => {
  const settingsByAccount = new Map(settings.map(setting => [setting.account, setting]));
  const changeInCents = new Map(ACCOUNTS.map(account => [account, 0]));

  const addChange = (account, cents) => {
    if (changeInCents.has(account)) {
      changeInCents.set(account, changeInCents.get(account) + cents);
    }
  };

  transactions.forEach(transaction => {
    const amountInCents = Math.round(Number(transaction.amount) * 100);

    ACCOUNTS.forEach(account => {
      const setting = settingsByAccount.get(account);
      if (!setting || transaction.date < setting.opening_date) return;
      if (
        transaction.date === setting.opening_date
        && new Date(transaction.created_at) <= new Date(setting.opening_timestamp)
      ) return;

      if (transaction.type === 'income' && transaction.account === account) {
        addChange(account, amountInCents);
      } else if (transaction.type === 'expense' && transaction.account === account) {
        addChange(account, -amountInCents);
      } else if (transaction.type === 'transfer') {
        if (transaction.from_account === account) addChange(account, -amountInCents);
        if (transaction.to_account === account) addChange(account, amountInCents);
      }
    });
  });

  return ACCOUNTS.map(account => {
    const setting = settingsByAccount.get(account);
    if (!setting) {
      return {
        account,
        configured: false,
        opening_balance: null,
        opening_date: null,
        current_balance: null
      };
    }

    const openingBalance = Number(setting.opening_balance);
    const openingBalanceInCents = Math.round(openingBalance * 100);

    return {
      account,
      configured: true,
      opening_balance: openingBalance,
      opening_date: setting.opening_date,
      current_balance: (openingBalanceInCents + changeInCents.get(account)) / 100
    };
  });
};

const getAccountSummaries = async (userId) => {
  const settings = await AccountBalance.findAll({
    where: { user_id: userId },
    order: [['account', 'ASC']]
  });

  if (settings.length === 0) {
    return calculateAccountSummaries([], []);
  }

  const earliestOpeningDate = settings
    .map(setting => setting.opening_date)
    .sort()[0];

  const transactions = await Transaction.findAll({
    where: {
      user_id: userId,
      date: { [Op.gte]: earliestOpeningDate }
    },
    attributes: ['type', 'amount', 'date', 'created_at', 'account', 'from_account', 'to_account']
  });

  return calculateAccountSummaries(settings, transactions);
};

const getAccounts = async (req, res) => {
  try {
    const accounts = await getAccountSummaries(req.user.id);
    res.json({ success: true, data: { accounts } });
  } catch (error) {
    console.error('Error al obtener saldos de cuentas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener los saldos de las cuentas.'
    });
  }
};

const setOpeningBalance = async (req, res) => {
  try {
    const { account } = req.params;
    const { opening_balance, opening_date } = req.body;
    const [setting, created] = await AccountBalance.findOrCreate({
      where: { user_id: req.user.id, account },
      defaults: {
        user_id: req.user.id,
        account,
        opening_balance,
        opening_date,
        opening_timestamp: new Date()
      }
    });

    if (!created) {
      await setting.update({ opening_balance, opening_date, opening_timestamp: new Date() });
    }

    const accounts = await getAccountSummaries(req.user.id);
    res.json({
      success: true,
      message: 'Saldo inicial guardado.',
      data: { accounts }
    });
  } catch (error) {
    console.error('Error al guardar saldo inicial:', error);
    res.status(500).json({
      success: false,
      message: 'Error al guardar el saldo inicial.'
    });
  }
};

module.exports = { getAccounts, setOpeningBalance, calculateAccountSummaries };
