import { useCallback, useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import api from '../services/api';
import { formatCurrency, formatDate, todayISO } from '../utils/format';

const AccountsPanel = ({ refreshKey }) => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingAccount, setEditingAccount] = useState(null);
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingDate, setOpeningDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  const fetchAccounts = useCallback(async () => {
    setError('');
    try {
      const response = await api.get('/accounts');
      setAccounts(response.data.data.accounts);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los saldos de las cuentas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts, refreshKey]);

  const startEditing = (account) => {
    setEditingAccount(account);
    setOpeningBalance(account.configured ? String(account.opening_balance) : '');
    setOpeningDate(account.opening_date || todayISO());
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const response = await api.put(`/accounts/${encodeURIComponent(editingAccount.account)}`, {
        opening_balance: Number(openingBalance),
        opening_date: openingDate
      });
      setAccounts(response.data.data.accounts);
      setEditingAccount(null);
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(errors
        ? errors.map(item => item.message).join(', ')
        : err.response?.data?.message || 'No se pudo guardar el saldo inicial.');
    } finally {
      setSaving(false);
    }
  };

  const configuredAccounts = accounts.filter(account => account.configured);
  const configuredTotal = configuredAccounts.reduce(
    (total, account) => total + Number(account.current_balance),
    0
  );

  return (
    <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Wallet size={20} className="text-emerald-600" />
            <h2 className="text-lg font-bold text-gray-800">Saldos por cuenta</h2>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {configuredAccounts.length
              ? `Total de ${configuredAccounts.length} cuenta${configuredAccounts.length === 1 ? '' : 's'} configurada${configuredAccounts.length === 1 ? '' : 's'}`
              : 'Configura el saldo inicial de tus billeteras'}
          </p>
        </div>
        {configuredAccounts.length > 0 && (
          <p className="text-xl font-bold text-gray-800">{formatCurrency(configuredTotal)}</p>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Cargando saldos...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {accounts.map(account => (
            <article key={account.account} className="rounded-xl border border-gray-100 bg-slate-50 p-4">
              <p className="text-sm font-medium text-gray-500">{account.account}</p>
              {account.configured ? (
                <>
                  <p className={`mt-1 text-lg font-bold ${
                    account.current_balance < 0 ? 'text-red-600' : 'text-gray-800'
                  }`}>
                    {formatCurrency(account.current_balance)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Saldo inicial al {formatDate(account.opening_date)}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-gray-400">Sin configurar</p>
              )}
              <button
                type="button"
                onClick={() => startEditing(account)}
                className="mt-3 text-sm font-medium text-emerald-700 hover:text-emerald-800"
              >
                {account.configured ? 'Editar saldo inicial' : 'Configurar saldo'}
              </button>
            </article>
          ))}
        </div>
      )}

      {!loading && (
        <p className="mt-4 text-xs text-gray-500">
          En la fecha de corte se cuentan los movimientos registrados después de guardar el saldo; en fechas posteriores se cuentan todos los movimientos. Los movimientos anteriores o sin cuenta asignada no se incluyen.
        </p>
      )}

      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSave} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                Saldo inicial: {editingAccount.account}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Registra el saldo que ves en la billetera. Se usará como punto de partida para calcular los movimientos posteriores.
              </p>
            </div>
            <div>
              <label htmlFor="opening-balance" className="mb-1 block text-sm font-medium text-gray-700">
                Saldo inicial (COP)
              </label>
              <input
                id="opening-balance"
                type="number"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={openingBalance}
                onChange={event => setOpeningBalance(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div>
              <label htmlFor="opening-date" className="mb-1 block text-sm font-medium text-gray-700">
                Fecha de corte
              </label>
              <input
                id="opening-date"
                type="date"
                value={openingDate}
                onChange={event => setOpeningDate(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="w-full rounded-lg bg-gray-100 py-2.5 font-medium text-gray-700 hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Guardando...' : 'Guardar saldo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};

export default AccountsPanel;
