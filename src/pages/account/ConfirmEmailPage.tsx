import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type ConfirmationState = 'loading' | 'success' | 'error' | 'expired' | 'waiting';

export default function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<ConfirmationState>('loading');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const emailParam = searchParams.get('email');

  useEffect(() => {
    const confirm = async () => {
      if (code) {
        try {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            if (exchangeError.message?.includes('expired')) {
              setState('expired');
            } else {
              setError(exchangeError.message || 'Failed to confirm email');
              setState('error');
            }
            return;
          }
          await supabase.auth.signOut();
          setState('success');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Confirmation failed');
          setState('error');
        }
        return;
      }

      if (tokenHash && type) {
        try {
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'signup' | 'email',
          });
          if (verifyError) {
            if (verifyError.message?.includes('expired')) {
              setState('expired');
            } else {
              setError(verifyError.message || 'Failed to confirm email');
              setState('error');
            }
            return;
          }
          await supabase.auth.signOut();
          setState('success');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Confirmation failed');
          setState('error');
        }
        return;
      }

      if (emailParam) {
        setEmail(emailParam);
        setState('waiting');
        return;
      }

      setState('waiting');
    };

    confirm();
  }, [code, tokenHash, type, emailParam]);

  const handleResendConfirmation = async () => {
    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setResending(true);
    setError('');
    setResendSuccess(false);

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
      });

      if (resendError) {
        setError(resendError.message || 'Failed to resend confirmation email');
      } else {
        setResendSuccess(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend confirmation email');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      {state === 'loading' && (
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <Loader2 className="w-12 h-12 text-brand-red animate-spin" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Confirming Email</h1>
          <p className="text-gray-600">Please wait while we verify your email address...</p>
        </div>
      )}

      {state === 'success' && (
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Email Verified Successfully!</h1>
          <p className="text-gray-600 mb-2">
            Your email address has been confirmed and your account is ready.
          </p>
          <p className="text-gray-700 font-medium mb-6">
            Please sign in using your email and password to access your account.
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-blue-900">
              <strong>Note:</strong> For security, you are not automatically signed in. Return to the homepage or use the button below to sign in with your credentials.
            </p>
          </div>
          <Link
            to="/account/login"
            className="btn-primary px-8"
          >
            Sign In Now
          </Link>
        </div>
      )}

      {state === 'error' && (
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="w-16 h-16 text-red-600" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Confirmation Failed</h1>
          <p className="text-red-600 mb-6">{error}</p>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
            <p className="text-sm font-medium text-gray-900 mb-2">Try resending the confirmation email</p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-red mb-2"
            />
            <button
              onClick={handleResendConfirmation}
              disabled={resending || !email}
              className="w-full px-3 py-2 bg-brand-red hover:bg-brand-red-dark text-white text-sm font-medium rounded transition-colors disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Resend Confirmation Email'}
            </button>
            {resendSuccess && (
              <p className="text-green-700 text-sm mt-2 font-medium">
                Confirmation email sent! Check your inbox and spam folder.
              </p>
            )}
          </div>

          <Link
            to="/account/login"
            className="text-brand-red hover:text-brand-red-dark font-medium transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      )}

      {state === 'expired' && (
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="w-16 h-16 text-yellow-600" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Link Expired</h1>
          <p className="text-gray-600 mb-6">
            Your confirmation link has expired. Please request a new one below.
          </p>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-900">Resend Confirmation Email</p>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-3 py-2 mt-2 border border-blue-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  disabled={resending}
                />
                <button
                  onClick={handleResendConfirmation}
                  disabled={resending || !email}
                  className="mt-2 w-full px-3 py-2 bg-brand-red hover:bg-brand-red-dark text-white text-sm font-medium rounded transition-colors disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend Email'}
                </button>
                {resendSuccess && (
                  <p className="text-green-700 text-sm mt-2 font-medium">
                    Confirmation email sent! Check your inbox and spam folder.
                  </p>
                )}
              </div>
            </div>
          </div>

          <Link
            to="/account/login"
            className="text-brand-red hover:text-brand-red-dark font-medium transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      )}

      {state === 'waiting' && (
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <Mail className="w-16 h-16 text-brand-red" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">Confirm Your Email</h1>
          {email ? (
            <p className="text-gray-600 mb-6">
              We've sent a confirmation email to <strong>{email}</strong>. Please click the link in the email to verify your account.
            </p>
          ) : (
            <p className="text-gray-600 mb-6">
              Enter your email below to resend a confirmation link.
            </p>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-900">
            <p className="font-medium mb-2">Didn't receive the email?</p>
            <ul className="text-left space-y-1 text-xs mb-3">
              <li>Check your spam folder</li>
              <li>Wait a few minutes for the email to arrive</li>
              <li>Make sure you entered the correct email address</li>
            </ul>
          </div>

          {!email && (
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-red mb-3"
            />
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {resendSuccess && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
              Confirmation email sent! Check your inbox and spam folder.
            </div>
          )}

          <button
            onClick={handleResendConfirmation}
            disabled={resending || !email}
            className="w-full px-4 py-2 border border-brand-red text-brand-red hover:bg-brand-cream rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend Confirmation Email'}
          </button>

          <p className="mt-4 text-sm text-gray-500">
            <Link
              to="/account/login"
              className="text-brand-red hover:text-brand-red-dark font-medium transition-colors"
            >
              Back to Sign In
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
