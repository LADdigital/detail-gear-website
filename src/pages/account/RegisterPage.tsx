import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const { signUp } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      await signUp(formData.email, formData.password, {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || '',
      });

      setNeedsEmailConfirmation(true);
      setSuccess(true);
    } catch (err) {
      if (err instanceof Error && err.message.includes('already registered')) {
        setError('An account with this email already exists. Please sign in instead.');
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">Account Created</h1>
          {needsEmailConfirmation ? (
            <>
              <p className="text-gray-600 mb-2">
                Please check your email to confirm your account, then sign in.
              </p>
              <p className="text-sm text-gray-500 mb-8">
                If you don't see the email, check your spam folder. Confirmation emails may take a few minutes.
              </p>
            </>
          ) : (
            <p className="text-gray-600 mb-8">
              Your account is ready. You can now sign in.
            </p>
          )}
          <Link
            to="/account/login"
            className="btn-primary px-8"
          >
            Go to Sign In
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-center text-sm text-gray-600 mb-3">
            Looking for business pricing?
          </p>
          <Link
            to="/account/business"
            className="block text-center py-2.5 px-4 border-2 border-brand-red text-brand-red font-medium rounded-lg hover:bg-brand-red hover:text-white transition-colors"
          >
            Apply for Business Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div className="text-center mb-8">
        <h1 className="text-2xl md:text-3xl">Create Account</h1>
        <p className="text-gray-500 text-sm mt-2">Join Detail Gear for the best detailing experience</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">First Name</label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
              placeholder="First"
              required
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">Last Name</label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
              placeholder="Last"
              required
              disabled={loading}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
            placeholder="you@example.com"
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Phone (optional)</label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
            placeholder="(509) 555-0123"
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Password</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
            placeholder="Create a password"
            required
            disabled={loading}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
            placeholder="Confirm your password"
            required
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          className="btn-primary w-full flex items-center justify-center gap-2"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        Already have an account?{' '}
        <Link to="/account/login" className="text-brand-red hover:text-brand-red-dark font-medium transition-colors">
          Sign in
        </Link>
      </p>

      <div className="mt-8 pt-6 border-t border-gray-200">
        <p className="text-center text-sm text-gray-600 mb-3">
          Looking for business pricing?
        </p>
        <Link
          to="/account/business"
          className="block text-center py-2.5 px-4 border-2 border-brand-red text-brand-red font-medium rounded-lg hover:bg-brand-red hover:text-white transition-colors"
        >
          Apply for Business Account
        </Link>
      </div>
    </div>
  );
}
