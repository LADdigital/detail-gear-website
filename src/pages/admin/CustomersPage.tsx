import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { CheckCircle, XCircle } from 'lucide-react';

interface Customer {
  id: string;
  business_application_id?: string;
  business_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  account_type: 'business' | 'reseller';
  discount_chemicals: number;
  discount_tools: number;
  discount_polishers: number;
  lifetime_spend: number;
  square_customer_id?: string;
  status: 'active' | 'suspended';
  approved_at: string;
  created_at: string;
}

function CustomerDetail({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    discount_chemicals: 0,
    discount_tools: 0,
    discount_polishers: 0,
    status: 'active' as const,
  });

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        const { data, error: err } = await supabase
          .from('business_customers')
          .select('*')
          .eq('id', customerId)
          .maybeSingle();

        if (err) throw err;
        if (data) {
          setCustomer(data);
          setFormData({
            contact_name: data.contact_name,
            contact_email: data.contact_email,
            contact_phone: data.contact_phone,
            discount_chemicals: data.discount_chemicals,
            discount_tools: data.discount_tools,
            discount_polishers: data.discount_polishers,
            status: data.status,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load customer');
      } finally {
        setLoading(false);
      }
    };

    fetchCustomer();
  }, [customerId]);

  const handleSave = async () => {
    if (!customer) return;
    setSaving(true);
    setError(null);

    try {
      const { error: err } = await supabase
        .from('business_customers')
        .update(formData)
        .eq('id', customer.id);

      if (err) throw err;
      setCustomer({ ...customer, ...formData });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!customer) return <div className="p-8">Customer not found</div>;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">{customer.business_name}</h1>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-6 mb-8 bg-white rounded-lg border border-gray-200 p-6">
        <div>
          <p className="text-sm text-gray-600">Account Type</p>
          <p className="text-lg font-semibold text-gray-900 capitalize">{customer.account_type}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Lifetime Spend</p>
          <p className="text-lg font-semibold text-emerald-600">${customer.lifetime_spend.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Created</p>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(customer.created_at).toLocaleDateString()}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Status</p>
          <span className={`inline-flex items-center gap-2 text-lg font-semibold ${
            customer.status === 'active' ? 'text-green-600' : 'text-red-600'
          }`}>
            {customer.status === 'active' ? <CheckCircle size={20} /> : <XCircle size={20} />}
            {customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-6">Contact Information</h2>

        <div className="space-y-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Contact Name</label>
            <input
              type="text"
              value={formData.contact_name}
              onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Email</label>
            <input
              type="email"
              value={formData.contact_email}
              onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Phone</label>
            <input
              type="tel"
              value={formData.contact_phone}
              onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <h3 className="text-lg font-bold text-gray-900 mb-4 pt-6 border-t border-gray-200">Discounts</h3>
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Chemicals (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.discount_chemicals}
              onChange={(e) => setFormData({ ...formData, discount_chemicals: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Tools (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.discount_tools}
              onChange={(e) => setFormData({ ...formData, discount_tools: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Polishers (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.discount_polishers}
              onChange={(e) => setFormData({ ...formData, discount_polishers: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        <h3 className="text-lg font-bold text-gray-900 mb-4 pt-6 border-t border-gray-200">Status</h3>
        <div className="mb-8">
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'suspended' })}
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CustomersPage() {
  const { id: customerId } = useParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        let query = supabase
          .from('business_customers')
          .select('*')
          .order('created_at', { ascending: false });

        if (statusFilter !== 'all') {
          query = query.eq('status', statusFilter);
        }

        const { data, error } = await query;
        if (error) throw error;
        setCustomers(data || []);
      } catch (err) {
        console.error('Error fetching customers:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, [statusFilter]);

  if (customerId) {
    return <CustomerDetail customerId={customerId} />;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Business Customers</h1>
        <p className="text-gray-600 mt-1">Manage approved business accounts</p>
      </div>

      <div className="mb-6 flex gap-2">
        {(['all', 'active', 'suspended'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : customers.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-600">No customers found</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Business Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Discounts
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Lifetime Spend
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-gray-900">{customer.business_name}</p>
                      <p className="text-xs text-gray-500">{customer.contact_email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {customer.account_type.charAt(0).toUpperCase() + customer.account_type.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">
                        <p>Chem: {customer.discount_chemicals}%</p>
                        <p>Tools: {customer.discount_tools}%</p>
                        <p>Polish: {customer.discount_polishers}%</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="text-sm font-bold text-emerald-600">${customer.lifetime_spend.toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                        customer.status === 'active'
                          ? 'text-green-800 bg-green-100'
                          : 'text-red-800 bg-red-100'
                      } px-2.5 py-0.5 rounded-full`}>
                        {customer.status === 'active' ? <CheckCircle size={14} /> : <XCircle size={14} />}
                        {customer.status.charAt(0).toUpperCase() + customer.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <a
                        href={`/admin/customers/${customer.id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                      >
                        Edit
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
