import { useEffect, useState } from 'react';
import { Plus, Percent, ToggleLeft, ToggleRight, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  AccountDiscount,
  AccountDiscountWithUser,
  CreateDiscountPayload,
  getAllAccountDiscounts,
  createAccountDiscount,
  updateAccountDiscount,
  toggleDiscountActive,
  deleteAccountDiscount,
  getDiscountStatus,
  formatDiscountValue,
  getCategoryLabel,
} from '../../services/discountService';
import DiscountFormModal from './DiscountFormModal';

type FilterTab = 'all' | 'active' | 'expired' | 'disabled';

export default function DiscountsPage() {
  const { user } = useAuth();
  const [discounts, setDiscounts] = useState<AccountDiscountWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<AccountDiscount | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function fetchDiscounts() {
    try {
      const data = await getAllAccountDiscounts();
      setDiscounts(data);
    } catch (err) {
      console.error('Error loading discounts:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const filtered = discounts.filter((d) => {
    if (filter === 'all') return true;
    const status = getDiscountStatus(d);
    if (filter === 'active') return status.label === 'Active';
    if (filter === 'expired') return status.label === 'Expired' || status.label === 'Scheduled';
    if (filter === 'disabled') return status.label === 'Disabled';
    return true;
  });

  const counts = {
    all: discounts.length,
    active: discounts.filter((d) => getDiscountStatus(d).label === 'Active').length,
    expired: discounts.filter((d) => ['Expired', 'Scheduled'].includes(getDiscountStatus(d).label)).length,
    disabled: discounts.filter((d) => getDiscountStatus(d).label === 'Disabled').length,
  };

  async function handleCreate(data: CreateDiscountPayload) {
    if (!user) return;
    setError(null);
    const result = await createAccountDiscount(data, user.id);
    if (result.error) throw new Error(result.error);
    await fetchDiscounts();
  }

  async function handleUpdate(data: CreateDiscountPayload) {
    if (!editingDiscount) return;
    setError(null);
    const result = await updateAccountDiscount(editingDiscount.id, data);
    if (result.error) throw new Error(result.error);
    setEditingDiscount(null);
    await fetchDiscounts();
  }

  async function handleToggle(d: AccountDiscountWithUser) {
    setError(null);
    const result = await toggleDiscountActive(d.id, !d.is_active);
    if (result.error) {
      setError(result.error);
      return;
    }
    setDiscounts((prev) =>
      prev.map((item) => (item.id === d.id ? { ...item, is_active: !item.is_active } : item))
    );
  }

  async function handleDelete(id: string) {
    setError(null);
    const result = await deleteAccountDiscount(id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setDiscounts((prev) => prev.filter((d) => d.id !== id));
    setDeleteConfirm(null);
  }

  function openEdit(d: AccountDiscount) {
    setEditingDiscount(d);
    setModalOpen(true);
  }

  function openCreate() {
    setEditingDiscount(null);
    setModalOpen(true);
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discount Management</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Create and manage discounts for business and customer accounts
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus size={18} />
          New Discount
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle size={18} className="text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Discounts" value={counts.all} icon={<Percent size={20} />} accent="bg-gray-900" />
        <StatCard label="Active" value={counts.active} icon={<ToggleRight size={20} />} accent="bg-emerald-600" />
        <StatCard label="Scheduled / Expired" value={counts.expired} icon={<AlertCircle size={20} />} accent="bg-amber-500" />
        <StatCard label="Disabled" value={counts.disabled} icon={<ToggleLeft size={20} />} accent="bg-gray-400" />
      </div>

      <div className="mb-6 flex gap-2">
        {(['all', 'active', 'expired', 'disabled'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === tab
                ? 'bg-gray-900 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            <span className="ml-1.5 text-xs opacity-70">({counts[tab]})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Percent size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No discounts found</p>
          <p className="text-gray-400 text-sm mt-1">Create a discount to get started</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Discount
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Account
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Type / Value
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((d) => {
                  const status = getDiscountStatus(d);
                  return (
                    <tr key={d.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-900">{d.name}</p>
                        {d.notes && (
                          <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]">
                            {d.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-900">{d.user_email || 'Unknown'}</p>
                        {d.business_name && (
                          <p className="text-xs text-gray-500">{d.business_name}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-800">
                          {formatDiscountValue(d)}
                        </span>
                        <p className="text-[11px] text-gray-400 mt-1 capitalize">
                          {d.type.replace('_', ' ')}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-gray-600">
                          {getCategoryLabel(d.category)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${status.color}`}>
                          {status.label}
                        </span>
                        {d.expires_at && status.label === 'Active' && (
                          <p className="text-[11px] text-gray-400 mt-1">
                            Expires {new Date(d.expires_at).toLocaleDateString()}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleToggle(d)}
                            title={d.is_active ? 'Disable' : 'Enable'}
                            className={`p-2 rounded-lg transition-colors ${
                              d.is_active
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-gray-400 hover:bg-gray-100'
                            }`}
                          >
                            {d.is_active ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                          </button>
                          <button
                            onClick={() => openEdit(d)}
                            title="Edit"
                            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            <Pencil size={16} />
                          </button>
                          {deleteConfirm === d.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDelete(d.id)}
                                className="px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded hover:bg-red-200 transition-colors"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(null)}
                                className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirm(d.id)}
                              title="Delete"
                              className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DiscountFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingDiscount(null);
        }}
        onSubmit={editingDiscount ? handleUpdate : handleCreate}
        editingDiscount={editingDiscount}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg ${accent} flex items-center justify-center text-white`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
