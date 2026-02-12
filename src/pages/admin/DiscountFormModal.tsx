import { useState, useEffect, useRef } from 'react';
import { X, Search, User, Briefcase, Loader2 } from 'lucide-react';
import {
  AccountDiscount,
  CreateDiscountPayload,
  searchUsers,
} from '../../services/discountService';

interface DiscountFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateDiscountPayload) => Promise<void>;
  editingDiscount?: AccountDiscount | null;
}

interface UserResult {
  id: string;
  email: string;
  role: string;
  business_name?: string;
}

export default function DiscountFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingDiscount,
}: DiscountFormModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<UserResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResult | null>(null);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const [formData, setFormData] = useState<CreateDiscountPayload>({
    user_id: '',
    name: '',
    type: 'percentage',
    value: 0,
    category: 'all',
    min_order_amount: 0,
    is_active: true,
    starts_at: null,
    expires_at: null,
    notes: null,
  });

  useEffect(() => {
    if (editingDiscount) {
      setFormData({
        user_id: editingDiscount.user_id,
        name: editingDiscount.name,
        type: editingDiscount.type,
        value: Number(editingDiscount.value),
        category: editingDiscount.category,
        min_order_amount: Number(editingDiscount.min_order_amount),
        is_active: editingDiscount.is_active,
        starts_at: editingDiscount.starts_at
          ? editingDiscount.starts_at.slice(0, 16)
          : null,
        expires_at: editingDiscount.expires_at
          ? editingDiscount.expires_at.slice(0, 16)
          : null,
        notes: editingDiscount.notes,
      });
      setSelectedUser({ id: editingDiscount.user_id, email: '', role: '' });
    } else {
      setFormData({
        user_id: '',
        name: '',
        type: 'percentage',
        value: 0,
        category: 'all',
        min_order_amount: 0,
        is_active: true,
        starts_at: null,
        expires_at: null,
        notes: null,
      });
      setSelectedUser(null);
      setUserSearch('');
    }
    setError(null);
  }, [editingDiscount, isOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleUserSearch(value: string) {
    setUserSearch(value);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    if (value.length < 2) {
      setUserResults([]);
      setShowResults(false);
      return;
    }

    setSearching(true);
    searchTimeout.current = setTimeout(async () => {
      const results = await searchUsers(value);
      setUserResults(results);
      setShowResults(true);
      setSearching(false);
    }, 300);
  }

  function selectUser(user: UserResult) {
    setSelectedUser(user);
    setFormData((prev) => ({ ...prev, user_id: user.id }));
    setUserSearch(user.email);
    setShowResults(false);
  }

  function validate(): string | null {
    if (!formData.user_id && !editingDiscount) return 'Please select a user';
    if (!formData.name.trim()) return 'Discount name is required';
    if (formData.value <= 0) return 'Discount value must be greater than 0';
    if (formData.type === 'percentage' && formData.value > 100)
      return 'Percentage cannot exceed 100%';
    if (formData.type === 'conditional' && (!formData.min_order_amount || formData.min_order_amount <= 0))
      return 'Conditional discounts require a minimum order amount';
    if (formData.starts_at && formData.expires_at && new Date(formData.starts_at) >= new Date(formData.expires_at))
      return 'End date must be after start date';
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload: CreateDiscountPayload = {
        ...formData,
        starts_at: formData.starts_at ? new Date(formData.starts_at).toISOString() : null,
        expires_at: formData.expires_at ? new Date(formData.expires_at).toISOString() : null,
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save discount');
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {editingDiscount ? 'Edit Discount' : 'Create Discount'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {!editingDiscount && (
            <div ref={searchRef} className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Customer / Account
              </label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => handleUserSearch(e.target.value)}
                  onFocus={() => userResults.length > 0 && setShowResults(true)}
                  placeholder="Search by email..."
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
                {searching && (
                  <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
                )}
              </div>
              {showResults && userResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {userResults.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => selectUser(u)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left transition-colors"
                    >
                      {u.role === 'business' ? (
                        <Briefcase size={16} className="text-sky-500 flex-shrink-0" />
                      ) : (
                        <User size={16} className="text-gray-400 flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{u.email}</p>
                        {u.business_name && (
                          <p className="text-xs text-gray-500 truncate">{u.business_name}</p>
                        )}
                      </div>
                      <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                        u.role === 'business'
                          ? 'bg-sky-100 text-sky-700'
                          : u.role === 'admin'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {u.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {selectedUser && (
                <p className="mt-1.5 text-xs text-emerald-600">
                  Selected: {selectedUser.email || 'User ' + selectedUser.id.slice(0, 8)}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Discount Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., VIP 20% Off Chemicals"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as CreateDiscountPayload['type'] })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_amount">Fixed Amount ($)</option>
                <option value="conditional">Conditional</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Value {formData.type === 'percentage' || formData.type === 'conditional' ? '(%)' : '($)'}
              </label>
              <input
                type="number"
                min="0"
                max={formData.type === 'percentage' || formData.type === 'conditional' ? 100 : undefined}
                step={formData.type === 'fixed_amount' ? '0.01' : '1'}
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as CreateDiscountPayload['category'] })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="all">All Categories</option>
                <option value="chemicals">Chemicals</option>
                <option value="tools">Tools</option>
                <option value="polishers">Polishers</option>
              </select>
            </div>
            {formData.type === 'conditional' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Min Order ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.min_order_amount || 0}
                  onChange={(e) => setFormData({ ...formData, min_order_amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Start Date <span className="text-gray-400">(optional)</span>
              </label>
              <input
                type="datetime-local"
                value={formData.starts_at || ''}
                onChange={(e) => setFormData({ ...formData, starts_at: e.target.value || null })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                End Date <span className="text-gray-400">(optional)</span>
              </label>
              <input
                type="datetime-local"
                value={formData.expires_at || ''}
                onChange={(e) => setFormData({ ...formData, expires_at: e.target.value || null })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Notes <span className="text-gray-400">(internal)</span>
            </label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value || null })}
              rows={2}
              placeholder="Internal notes about this discount..."
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                formData.is_active ? 'bg-emerald-500' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  formData.is_active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-sm text-gray-700">
              {formData.is_active ? 'Active' : 'Disabled'}
            </span>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 disabled:bg-gray-400 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : editingDiscount ? (
                'Update Discount'
              ) : (
                'Create Discount'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
