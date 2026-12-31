import { useState } from 'react';
import { X } from 'lucide-react';
import { useTransactions } from '../context/TransactionContext';
import { ACCOUNTS, CATEGORIES, EXPENSE_CATEGORIES } from '../utils/constants';
import { todayISO } from '../utils/format';

const TransactionForm = ({ transaction, onClose }) => {
  const { createTransaction, updateTransaction } = useTransactions();
  const isEditing = !!transaction?.id;

  const [formData, setFormData] = useState({
    type: transaction?.type || 'expense',
    amount: transaction?.amount || '',
    category: transaction?.category || 'Comida',
    description: transaction?.description || '',
    date: transaction?.date?.split('T')[0] || todayISO(),
    account: transaction?.account || (isEditing ? '' : 'Nequi'),
    from_account: transaction?.from_account || 'Nequi',
    to_account: transaction?.to_account || 'Daviplata'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const categories = formData.type === 'transfer'
    ? ['Traslado']
    : formData.type === 'expense'
      ? EXPENSE_CATEGORIES
      : CATEGORIES;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTypeChange = (type) => {
    setFormData(prev => {
      const availableCategories = type === 'expense' ? EXPENSE_CATEGORIES : CATEGORIES;
      const category = type === 'transfer'
        ? 'Traslado'
        : availableCategories.includes(prev.category)
          ? prev.category
          : type === 'expense' ? 'Comida' : 'Otros';

      return { ...prev, type, category };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (formData.type === 'transfer' && formData.from_account === formData.to_account) {
      setError('Las cuentas de origen y destino deben ser distintas.');
      return;
    }
    setLoading(true);

    try {
      const data = {
        ...formData,
        amount: parseFloat(formData.amount),
        account: formData.type === 'transfer' ? null : formData.account,
        from_account: formData.type === 'transfer' ? formData.from_account : null,
        to_account: formData.type === 'transfer' ? formData.to_account : null
      };

      if (isEditing) {
        await updateTransaction(transaction.id, data);
      } else {
        await createTransaction(data);
      }
      onClose();
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        setError(errors.map(e => e.message).join(', '));
      } else {
        setError(err.response?.data?.message || 'Error al guardar la transacción');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-bold text-gray-800">
            {isEditing ? 'Editar Movimiento' : 'Nuevo Movimiento'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition" aria-label="Cerrar formulario">
            <X size={24} />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Tipo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`py-2 px-4 rounded-lg font-medium transition ${
                  formData.type === 'income'
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Ingreso
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`py-2 px-4 rounded-lg font-medium transition ${
                  formData.type === 'expense'
                    ? 'bg-red-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Gasto
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('transfer')}
                className={`py-2 px-3 rounded-lg font-medium transition ${
                  formData.type === 'transfer'
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Traslado
              </button>
            </div>
          </div>

          {formData.type === 'transfer' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="from_account" className="block text-sm font-medium text-gray-700 mb-1">
                  Desde
                </label>
                <select
                  id="from_account"
                  name="from_account"
                  value={formData.from_account}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  required
                >
                  {ACCOUNTS.map(account => <option key={account} value={account}>{account}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="to_account" className="block text-sm font-medium text-gray-700 mb-1">
                  Hacia
                </label>
                <select
                  id="to_account"
                  name="to_account"
                  value={formData.to_account}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  required
                >
                  {ACCOUNTS.map(account => <option key={account} value={account}>{account}</option>)}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="account" className="block text-sm font-medium text-gray-700 mb-1">
                Cuenta
              </label>
              <select
                id="account"
                name="account"
                value={formData.account}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                required
              >
                <option value="" disabled>Selecciona una cuenta</option>
                {ACCOUNTS.map(account => <option key={account} value={account}>{account}</option>)}
              </select>
            </div>
          )}

          {/* Monto */}
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
              Monto ($)
            </label>
            <input
              id="amount"
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
              placeholder="0.00"
              min="0.01"
              step="0.01"
              required
            />
          </div>

          {/* Categoría */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
              Categoría
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
              required
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Descripción */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Descripción
            </label>
            <input
              id="description"
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
              placeholder={formData.type === 'transfer'
                ? 'Ej: Pasar dinero de Nequi a Daviplata'
                : 'Ej: Almuerzo en restaurante'}
              required
              minLength={2}
              maxLength={255}
            />
          </div>

          {/* Fecha */}
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              Fecha
            </label>
            <input
              id="date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
              required
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Guardando...' : isEditing ? 'Actualizar' : 'Guardar Movimiento'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;
