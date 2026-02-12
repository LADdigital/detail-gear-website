import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Download, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { retryWebhook } from '../../services/webhookService';
import { useAuth } from '../../contexts/AuthContext';

interface Application {
  id: string;
  business_name: string;
  business_legal_name: string;
  dba_name?: string;
  business_type: string;
  years_in_business: number;
  monthly_volume: string;
  business_description: string;
  contact_full_name: string;
  email: string;
  phone: string;
  permit_file_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  internal_notes?: string;
  created_at: string;
  webhook_sent_at?: string;
  webhook_last_response?: string;
  webhook_last_error?: string;
  approved_at?: string;
  approved_by_admin_user_id?: string;
  has_existing_detail_gear_account?: boolean;
  existing_account_email?: string;
}

interface ApplicationDetailProps {
  applicationId: string;
}

function ApplicationDetail({ applicationId }: ApplicationDetailProps) {
  const { user } = useAuth();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [notes, setNotes] = useState('');
  const [accountType, setAccountType] = useState<'business' | 'reseller'>('business');
  const [discounts, setDiscounts] = useState({
    chemicals: 20,
    tools: 15,
    polishers: 5,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchApplication = async () => {
      try {
        const { data, error: err } = await supabase
          .from('business_applications')
          .select('*')
          .eq('id', applicationId)
          .maybeSingle();

        if (err) throw err;
        if (data) {
          setApplication(data);
          setNotes(data.internal_notes || '');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load application');
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [applicationId]);

  const handleApprove = async () => {
    if (!application || !user?.id) return;
    setSaving(true);
    setError(null);

    try {
      const { data: existingAccount } = await supabase
        .from('business_accounts')
        .select('id')
        .eq('application_id', application.id)
        .maybeSingle();

      if (!existingAccount) {
        const { error: accountErr } = await supabase
          .from('business_accounts')
          .insert({
            application_id: application.id,
            company_name: application.business_name || application.business_legal_name,
            email: application.email,
            phone: application.phone,
            status: 'active',
            pricing_config: {
              discount_chemicals: discounts.chemicals,
              discount_tools: discounts.tools,
              discount_polishers: discounts.polishers,
            },
            approved_at: new Date().toISOString(),
          });

        if (accountErr) throw accountErr;
      }

      const { error: appErr } = await supabase
        .from('business_applications')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by_admin_user_id: user.id,
          notes: notes,
        })
        .eq('id', application.id);

      if (appErr) throw appErr;

      setApplication({
        ...application,
        status: 'approved',
        notes: notes,
        approved_at: new Date().toISOString(),
        approved_by_admin_user_id: user.id,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve application');
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    if (!application || !notes.trim()) {
      setError('Please add internal notes before rejecting');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const { error: err } = await supabase
        .from('business_applications')
        .update({
          status: 'rejected',
          notes: notes,
        })
        .eq('id', application.id);

      if (err) throw err;
      setApplication({ ...application, status: 'rejected', notes: notes });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject application');
    } finally {
      setSaving(false);
    }
  };

  const handleRetryWebhook = async () => {
    if (!application) return;
    setRetrying(true);
    setError(null);

    try {
      const result = await retryWebhook(application.id);

      if (result.success) {
        const { data: updated } = await supabase
          .from('business_applications')
          .select('webhook_sent_at, webhook_last_response, webhook_last_error')
          .eq('id', application.id)
          .maybeSingle();

        if (updated) {
          setApplication({
            ...application,
            webhook_sent_at: updated.webhook_sent_at,
            webhook_last_response: updated.webhook_last_response,
            webhook_last_error: updated.webhook_last_error,
          });
        }
      } else {
        setError(result.error || 'Failed to retry webhook');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry webhook');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!application) return <div className="p-8">Application not found</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{application.business_legal_name}</h1>
        <p className="text-gray-600 mt-1">{application.business_type}</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-6 mb-8 bg-white rounded-lg border border-gray-200 p-6">
        <div>
          <p className="text-sm text-gray-600">Contact Name</p>
          <p className="text-lg font-semibold text-gray-900">{application.contact_full_name}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Email</p>
          <p className="text-lg font-semibold text-gray-900">{application.email}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Phone</p>
          <p className="text-lg font-semibold text-gray-900">{application.phone}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Years in Business</p>
          <p className="text-lg font-semibold text-gray-900">{application.years_in_business}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">DBA Name</p>
          <p className="text-lg font-semibold text-gray-900">{application.dba_name || 'N/A'}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Monthly Volume</p>
          <p className="text-lg font-semibold text-gray-900">{application.monthly_volume}</p>
        </div>
      </div>

      <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Business Description</h2>
        <p className="text-gray-700">{application.business_description}</p>
      </div>

      {application.has_existing_detail_gear_account && (
        <div className="mb-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h2 className="text-lg font-bold text-blue-900 mb-2">Existing Account</h2>
          <p className="text-sm text-blue-800">
            This applicant has an existing Detail Gear account
            {application.existing_account_email && `: ${application.existing_account_email}`}
          </p>
        </div>
      )}

      <div className={`mb-8 rounded-lg border p-6 ${
        application.webhook_last_error && !application.webhook_sent_at
          ? 'bg-red-50 border-red-300'
          : application.webhook_sent_at
          ? 'bg-green-50 border-green-200'
          : 'bg-gray-50 border-gray-200'
      }`}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">Webhook Status</h2>
            {application.webhook_sent_at ? (
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle size={18} />
                <span className="text-sm font-medium">Sent successfully</span>
              </div>
            ) : application.webhook_last_error ? (
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle size={18} />
                <span className="text-sm font-medium">Failed to send</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-gray-600">
                <AlertCircle size={18} />
                <span className="text-sm font-medium">Not sent</span>
              </div>
            )}
          </div>
          {application.webhook_last_error && !application.webhook_sent_at && (
            <button
              onClick={handleRetryWebhook}
              disabled={retrying}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <RefreshCw size={16} className={retrying ? 'animate-spin' : ''} />
              {retrying ? 'Retrying...' : 'Retry Webhook'}
            </button>
          )}
        </div>

        {application.webhook_sent_at && (
          <div className="text-sm text-gray-700">
            <p><strong>Sent at:</strong> {new Date(application.webhook_sent_at).toLocaleString()}</p>
            {application.webhook_last_response && (
              <p className="mt-2"><strong>Response:</strong> {application.webhook_last_response}</p>
            )}
          </div>
        )}

        {application.webhook_last_error && (
          <div className="text-sm text-red-800 mt-2">
            <p><strong>Error:</strong> {application.webhook_last_error}</p>
          </div>
        )}
      </div>

      {application.permit_file_url && (
        <div className="mb-8 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Reseller Permit</h2>
          <a
            href={application.permit_file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <Download size={18} />
            Download PDF
          </a>
        </div>
      )}

      {application.status === 'pending' && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Approval Details</h2>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-900 mb-2">Account Type</label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as 'business' | 'reseller')}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="business">Business</option>
              <option value="reseller">Reseller</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Chemicals (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={discounts.chemicals}
                onChange={(e) => setDiscounts({ ...discounts, chemicals: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Tools (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={discounts.tools}
                onChange={(e) => setDiscounts({ ...discounts, tools: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Polishers (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={discounts.polishers}
                onChange={(e) => setDiscounts({ ...discounts, polishers: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-900 mb-2">Internal Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Add notes about this application (required for rejection)..."
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleApprove}
              disabled={saving}
              className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle size={20} />
              {saving ? 'Approving...' : 'Approve Application'}
            </button>
            <button
              onClick={handleReject}
              disabled={saving}
              className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <XCircle size={20} />
              {saving ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </div>
      )}

      {application.status !== 'pending' && (
        <div className={`p-4 rounded-lg flex items-center gap-2 ${
          application.status === 'approved'
            ? 'bg-green-50 border border-green-200'
            : 'bg-red-50 border border-red-200'
        }`}>
          {application.status === 'approved' ? (
            <CheckCircle className="text-green-600" size={20} />
          ) : (
            <XCircle className="text-red-600" size={20} />
          )}
          <div>
            <p className={`font-semibold ${application.status === 'approved' ? 'text-green-900' : 'text-red-900'}`}>
              {application.status === 'approved' ? 'Approved' : 'Rejected'}
            </p>
            {application.internal_notes && (
              <p className={`text-sm ${application.status === 'approved' ? 'text-green-800' : 'text-red-800'}`}>
                {application.internal_notes}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApplicationsPage() {
  const { id: applicationId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'webhook-failed'>('all');

  useEffect(() => {
    const filterParam = searchParams.get('filter');
    if (filterParam === 'webhook-failed') {
      setStatusFilter('webhook-failed');
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        let query = supabase
          .from('business_applications')
          .select('*')
          .order('created_at', { ascending: false });

        if (statusFilter === 'webhook-failed') {
          query = query
            .not('webhook_last_error', 'is', null)
            .is('webhook_sent_at', null);
        } else if (statusFilter !== 'all') {
          query = query.eq('status', statusFilter);
        }

        const { data, error } = await query;
        if (error) throw error;
        setApplications(data || []);
      } catch (err) {
        console.error('Error fetching applications:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [statusFilter]);

  if (applicationId) {
    return <ApplicationDetail applicationId={applicationId} />;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Business Applications</h1>
        <p className="text-gray-600 mt-1">Review and manage business account applications</p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {(['all', 'pending', 'approved', 'rejected', 'webhook-failed'] as const).map((status) => (
          <button
            key={status}
            onClick={() => {
              setStatusFilter(status);
              setSearchParams(status === 'webhook-failed' ? { filter: 'webhook-failed' } : {});
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              statusFilter === status
                ? status === 'webhook-failed'
                  ? 'bg-red-600 text-white'
                  : 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {status === 'webhook-failed' ? 'Webhook Failed' : status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-600">No applications found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <a
              key={app.id}
              href={`/admin/applications/${app.id}`}
              className="block bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 hover:bg-blue-50 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{app.business_name || app.business_legal_name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{app.email} • {app.phone}</p>
                  <p className="text-sm text-gray-500 mt-1">{app.business_type}</p>
                </div>
                <div className="flex items-center gap-3">
                  {app.webhook_last_error && !app.webhook_sent_at ? (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 flex items-center gap-1">
                      <AlertCircle size={14} />
                      Webhook Failed
                    </span>
                  ) : app.webhook_sent_at ? (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 flex items-center gap-1">
                      <CheckCircle size={14} />
                      Webhook Sent
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                      No Webhook
                    </span>
                  )}
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    app.status === 'pending'
                      ? 'bg-yellow-100 text-yellow-800'
                      : app.status === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
