import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Save } from 'lucide-react';

interface Setting {
  id: string;
  setting_key: string;
  setting_value: string;
}

const DEFAULT_SETTINGS = [
  { key: 'default_discount_chemicals', label: 'Default Chemical Discount (%)', type: 'number' },
  { key: 'default_discount_tools', label: 'Default Tools Discount (%)', type: 'number' },
  { key: 'default_discount_polishers', label: 'Default Polisher Discount (%)', type: 'number' },
  { key: 'business_program_title', label: 'Business Program Title', type: 'text' },
  { key: 'business_program_description', label: 'Business Program Description', type: 'textarea' },
  { key: 'terms_and_conditions', label: 'Terms & Conditions', type: 'textarea' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error: err } = await supabase
          .from('admin_settings')
          .select('setting_key, setting_value');

        if (err) throw err;

        const settingsMap: Record<string, string> = {};
        data?.forEach((setting) => {
          settingsMap[setting.setting_key] = setting.setting_value;
        });

        setSettings(settingsMap);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (key: string, value: string) => {
    setSettings({ ...settings, [key]: value });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      for (const [key, value] of Object.entries(settings)) {
        const { data: existing } = await supabase
          .from('admin_settings')
          .select('id')
          .eq('setting_key', key)
          .maybeSingle();

        if (existing) {
          const { error: err } = await supabase
            .from('admin_settings')
            .update({ setting_value: value })
            .eq('setting_key', key);

          if (err) throw err;
        } else {
          const { error: err } = await supabase
            .from('admin_settings')
            .insert({ setting_key: key, setting_value: value });

          if (err) throw err;
        }
      }

      setSuccess('Settings saved successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Site Settings</h1>
        <p className="text-gray-600 mt-1">Manage global configuration and program settings</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          {success}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-8 space-y-8">
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-6">Default Discounts</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Default Chemical Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.default_discount_chemicals || ''}
                onChange={(e) => handleChange('default_discount_chemicals', e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Applied to new business account approvals</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Default Tools Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.default_discount_tools || ''}
                onChange={(e) => handleChange('default_discount_tools', e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Applied to new business account approvals</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Default Polisher Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.default_discount_polishers || ''}
                onChange={(e) => handleChange('default_discount_polishers', e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Applied to new business account approvals</p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Business Program</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Program Title
              </label>
              <input
                type="text"
                value={settings.business_program_title || ''}
                onChange={(e) => handleChange('business_program_title', e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Displayed on business program pages</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Program Description
              </label>
              <textarea
                value={settings.business_program_description || ''}
                onChange={(e) => handleChange('business_program_description', e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Displayed on business application page</p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Legal</h2>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Terms & Conditions
            </label>
            <textarea
              value={settings.terms_and_conditions || ''}
              onChange={(e) => handleChange('terms_and_conditions', e.target.value)}
              rows={6}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">Displayed during business account application</p>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-200 flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition-colors"
          >
            <Save size={20} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
