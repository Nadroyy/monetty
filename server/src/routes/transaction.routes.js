const { Router } = require('express');
const { body } = require('express-validator');
const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction
} = require('../controllers/transaction.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

const accounts = ['Dale!', 'Nequi', 'Daviplata', 'Efectivo', 'Otro'];
const transactionValidation = [
  body('type')
    .notEmpty().withMessage('El tipo es obligatorio.')
    .isIn(['income', 'expense', 'transfer']).withMessage('El tipo no es válido.'),
  body('amount')
    .notEmpty().withMessage('El monto es obligatorio.')
    .isFloat({ min: 0.01 }).withMessage('El monto debe ser mayor a 0.'),
  body('category')
    .trim()
    .notEmpty().withMessage('La categoría es obligatoria.')
    .isIn(['Comida', 'Transporte', 'Ocio', 'Sueldo', 'Servicios', 'Salud', 'Educación', 'Otros', 'Traslado'])
    .withMessage('La categoría no es válida.')
    .bail()
    .custom((category, { req }) => {
      if (req.body.type === 'transfer' && category !== 'Traslado') {
        throw new Error('Los traslados deben usar la categoría "Traslado".');
      }
      if (req.body.type !== 'transfer' && category === 'Traslado') {
        throw new Error('La categoría "Traslado" solo se permite en movimientos de traslado.');
      }
      return true;
    }),
  body('account').custom((account, { req }) => {
    if (req.body.type !== 'transfer' && !accounts.includes(account)) {
      throw new Error('Selecciona una cuenta válida.');
    }
    return true;
  }),
  body('from_account').custom((fromAccount, { req }) => {
    if (req.body.type === 'transfer' && !accounts.includes(fromAccount)) {
      throw new Error('Selecciona la cuenta de origen.');
    }
    return true;
  }),
  body('to_account').custom((toAccount, { req }) => {
    if (req.body.type === 'transfer') {
      if (!accounts.includes(toAccount)) throw new Error('Selecciona la cuenta de destino.');
      if (toAccount === req.body.from_account) {
        throw new Error('Las cuentas de origen y destino deben ser distintas.');
      }
    }
    return true;
  }),
  body('description')
    .trim()
    .notEmpty().withMessage('La descripción es obligatoria.')
    .isLength({ min: 2, max: 255 }).withMessage('La descripción debe tener entre 2 y 255 caracteres.'),
  body('date')
    .notEmpty().withMessage('La fecha es obligatoria.')
    .isISO8601().withMessage('La fecha debe tener un formato válido (YYYY-MM-DD).')
];

// GET /api/transactions
router.get('/', getTransactions);

// POST /api/transactions
router.post('/', transactionValidation, validate, createTransaction);

// PUT /api/transactions/:id
router.put('/:id', transactionValidation, validate, updateTransaction);

// DELETE /api/transactions/:id
router.delete('/:id', deleteTransaction);

module.exports = router;
