import { useState } from 'react';
import { Lock, Loader2, CheckCircle, AlertCircle, Trash2, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const INPUT_CLASS =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-colors';

export default function AccountSecuritySection() {
  return (
    <div className="space-y-6">
      <PasswordChangeCard />
      <AccountDeletionCard />
    </div>
  );
}

function PasswordChangeCard() {
  const { user } = useAuth();
  const [form, setForm] = useState({ current: '', newPass: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setStatus(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (form.newPass.length < 6) {
      setStatus({ type: 'error', message: 'New password must be at least 6 characters.' });
      return;
    }
    if (form.newPass !== form.confirm) {
      setStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: form.current,
      });

      if (signInError) {
        setStatus({ type: 'error', message: 'Current password is incorrect.' });
        setSaving(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: form.newPass });
      if (error) throw error;

      setForm({ current: '', newPass: '', confirm: '' });
      setStatus({ type: 'success', message: 'Password changed successfully.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to change password.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-6 md:p-8">
      <div className="flex items-center gap-2 mb-6">
        <Lock className="w-5 h-5 text-brand-navy" />
        <h2 className="text-lg font-semibold text-brand-navy">Change Password</h2>
      </div>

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

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1.5">Current Password</label>
          <input
            type="password"
            name="current"
            value={form.current}
            onChange={handleChange}
            className={INPUT_CLASS}
            required
            disabled={saving}
            autoComplete="current-password"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1.5">New Password</label>
          <input
            type="password"
            name="newPass"
            value={form.newPass}
            onChange={handleChange}
            className={INPUT_CLASS}
            required
            disabled={saving}
            minLength={6}
            autoComplete="new-password"
          />
          <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1.5">Confirm New Password</label>
          <input
            type="password"
            name="confirm"
            value={form.confirm}
            onChange={handleChange}
            className={INPUT_CLASS}
            required
            disabled={saving}
            minLength={6}
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="mt-6">
        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Updating...
            </>
          ) : (
            'Update Password'
          )}
        </button>
      </div>
    </form>
  );
}

function AccountDeletionCard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    if (confirmText !== 'DELETE' || !user) return;

    setDeleting(true);
    setError('');

    try {
      const { error: profileError } = await supabase
        .from('user_profiles')
        .update({
          first_name: 'Deleted',
          last_name: 'User',
          phone_number: null,
          address: null,
          shipping_address: null,
          email: null,
          account_type: 'deleted',
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (profileError) throw profileError;

      await signOut();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
      setDeleting(false);
    }
  };

  return (
    <div className="card p-6 md:p-8 border-red-200">
      <div className="flex items-center gap-2 mb-2">
        <Trash2 className="w-5 h-5 text-red-600" />
        <h2 className="text-lg font-semibold text-red-700">Delete Account</h2>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Permanently delete your account and all associated data. This action cannot be undone.
      </p>

      {!showConfirm ? (
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="text-sm text-red-600 hover:text-red-700 font-medium transition-colors min-h-[44px]"
        >
          Delete my account
        </button>
      ) : (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800">Are you sure?</p>
              <p className="text-sm text-red-700 mt-1">
                This will permanently erase your profile information. Type <strong>DELETE</strong> below to confirm.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-2 bg-red-100 text-red-700 text-sm rounded">
              {error}
            </div>
          )}

          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder='Type "DELETE" to confirm'
            className="w-full px-4 py-2.5 border border-red-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
            disabled={deleting}
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDelete}
              disabled={confirmText !== 'DELETE' || deleting}
              className="px-4 py-2.5 min-h-[44px] bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Account Permanently'
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowConfirm(false);
                setConfirmText('');
                setError('');
              }}
              className="px-4 py-2.5 min-h-[44px] text-sm text-gray-600 font-medium hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
