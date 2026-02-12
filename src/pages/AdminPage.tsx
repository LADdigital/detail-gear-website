import { ShieldAlert, Package, Users, BarChart3, Settings } from 'lucide-react';

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="mb-10">
        <h1>Admin Dashboard</h1>
        <p className="text-gray-500 mt-2">Manage your store</p>
      </div>

      <div className="card p-6 mb-8 border-amber-200 bg-amber-50">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Placeholder Admin Panel</p>
            <p className="text-sm text-amber-700 mt-1">
              Admin tools will be connected to Square in a later step. The cards below are read-only placeholders.
            </p>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Products', value: '12', icon: Package },
          { label: 'Customers', value: '---', icon: Users },
          { label: 'Orders Today', value: '---', icon: BarChart3 },
          { label: 'Revenue', value: '---', icon: Settings },
        ].map((stat) => (
          <div key={stat.label} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <stat.icon className="w-5 h-5 text-gray-400" />
            </div>
            <p className="text-2xl font-bold text-brand-navy">{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card p-6 opacity-60">
          <h3 className="text-base font-semibold text-brand-navy mb-2">Product Management</h3>
          <p className="text-sm text-gray-500">
            Add, edit, and manage your Square catalog products. Sync inventory and pricing.
          </p>
        </div>
        <div className="card p-6 opacity-60">
          <h3 className="text-base font-semibold text-brand-navy mb-2">Order Management</h3>
          <p className="text-sm text-gray-500">
            View and manage customer orders. Process refunds and handle fulfillment.
          </p>
        </div>
        <div className="card p-6 opacity-60">
          <h3 className="text-base font-semibold text-brand-navy mb-2">Customer Management</h3>
          <p className="text-sm text-gray-500">
            View customer accounts, order history, and manage business accounts.
          </p>
        </div>
        <div className="card p-6 opacity-60">
          <h3 className="text-base font-semibold text-brand-navy mb-2">Store Settings</h3>
          <p className="text-sm text-gray-500">
            Update store hours, shipping rates, and other configuration.
          </p>
        </div>
      </div>
    </div>
  );
}
