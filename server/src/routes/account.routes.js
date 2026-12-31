const { Router } = require('express');
const { body, param } = require('express-validator');
const { getAccounts, setOpeningBalance } = require('../controllers/account.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { ACCOUNTS } = require('../utils/accounts');

const router = Router();

router.use(authMiddleware);

router.get('/', getAccounts);

router.put(
  '/:account',
  [
    param('account').isIn(ACCOUNTS).withMessage('La cuenta no es válida.'),
    body('opening_balance')
      .isFloat({ min: 0, max: 9999999999.99 })
      .withMessage('El saldo inicial debe ser un monto válido igual o mayor a cero.'),
    body('opening_date')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .isISO8601({ strict: true, strictSeparator: true })
      .withMessage('La fecha de corte debe tener el formato YYYY-MM-DD.')
  ],
  validate,
  setOpeningBalance
);

module.exports = router;
