import { useState, useEffect } from 'react';
import { Save, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface ProfileData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  address: string;
  shipping_address: string;
}

const EMPTY_PROFILE: ProfileData = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  address: '',
  shipping_address: '',
};

const INPUT_CLASS =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-colors';

export default function AccountProfileSection() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState<ProfileData>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [sameAsShipping, setSameAsShipping] = useState(false);

  useEffect(() => {
    if (!user) return;

    (async () => {
      const { data } = await supabase
        .from('user_profiles')
        .select('first_name, last_name, email, phone_number, address, shipping_address')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        const profile: ProfileData = {
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          email: data.email || user.email || '',
          phone_number: data.phone_number || '',
          address: data.address || '',
          shipping_address: data.shipping_address || '',
        };
        setForm(profile);
        if (profile.address && profile.address === profile.shipping_address) {
          setSameAsShipping(true);
        }
      } else {
        setForm((prev) => ({ ...prev, email: user.email || '' }));
      }
      setLoading(false);
    })();
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setStatus(null);
  };

  const handleSameAsShipping = (checked: boolean) => {
    setSameAsShipping(checked);
    if (checked) {
      setForm((prev) => ({ ...prev, shipping_address: prev.address }));
    }
  };

  const validate = (): string | null => {
    if (!form.first_name.trim()) return 'First name is required';
    if (!form.last_name.trim()) return 'Last name is required';
    if (!form.email.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) return 'Please enter a valid email address';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const validationError = validate();
    if (validationError) {
      setStatus({ type: 'error', message: validationError });
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      const shippingAddr = sameAsShipping ? form.address : form.shipping_address;

      const { error } = await supabase
        .from('user_profiles')
        .update({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          phone_number: form.phone_number.trim() || null,
          address: form.address.trim() || null,
          shipping_address: shippingAddr.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      if (form.email.trim() !== user.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: form.email.trim(),
        });
        if (emailError) throw emailError;
        setStatus({
          type: 'success',
          message: 'Profile updated. A confirmation link was sent to your new email address.',
        });
      } else {
        setStatus({ type: 'success', message: 'Profile updated successfully.' });
      }

      await refreshUser();
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-6">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-10 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 md:p-8">
      <h2 className="text-lg font-semibold text-brand-navy mb-6">Personal Information</h2>

      {status && (
        <div
          className={`mb-6 p-3 rounded-lg text-sm flex items-start gap-2 ${
            status.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1.5">First Name</label>
            <input
              type="text"
              name="first_name"
              value={form.first_name}
              onChange={handleChange}
              className={INPUT_CLASS}
              required
              disabled={saving}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1.5">Last Name</label>
            <input
              type="text"
              name="last_name"
              value={form.last_name}
              onChange={handleChange}
              className={INPUT_CLASS}
              required
              disabled={saving}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1.5">Email Address</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            className={INPUT_CLASS}
            required
            disabled={saving}
          />
          {form.email !== (user?.email || '') && (
            <p className="text-xs text-amber-600 mt-1">
              Changing your email will require confirmation via the new address.
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1.5">Phone Number</label>
          <input
            type="tel"
            name="phone_number"
            value={form.phone_number}
            onChange={handleChange}
            className={INPUT_CLASS}
            placeholder="(509) 555-0123"
            disabled={saving}
          />
        </div>

        <div className="border-t border-gray-200 pt-5">
          <h3 className="text-sm font-semibold text-brand-navy mb-4">Billing Address</h3>
          <textarea
            name="address"
            value={form.address}
            onChange={(e) => {
              handleChange(e);
              if (sameAsShipping) {
                setForm((prev) => ({ ...prev, address: e.target.value, shipping_address: e.target.value }));
              }
            }}
            rows={3}
            className={INPUT_CLASS + ' resize-none'}
            placeholder="Street address, city, state, ZIP"
            disabled={saving}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-brand-navy">Shipping Address</h3>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sameAsShipping}
                onChange={(e) => handleSameAsShipping(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-brand-red focus:ring-brand-red"
                disabled={saving}
              />
              <span className="text-xs text-gray-600">Same as billing</span>
            </label>
          </div>
          {!sameAsShipping && (
            <textarea
              name="shipping_address"
              value={form.shipping_address}
              onChange={handleChange}
              rows={3}
              className={INPUT_CLASS + ' resize-none'}
              placeholder="Street address, city, state, ZIP"
              disabled={saving}
            />
          )}
          {sameAsShipping && form.address && (
            <p className="text-sm text-gray-500 bg-gray-50 rounded-lg px-4 py-3">
              {form.address}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <button
          type="submit"
          disabled={saving}
          className="btn-primary flex items-center gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}
