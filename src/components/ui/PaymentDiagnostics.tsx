import { useState } from 'react';
import { ChevronDown, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { paymentDebugger } from '../../services/paymentDebugger';

interface DiagnosticResult {
  name: string;
  status: 'ok' | 'warning' | 'error';
  message: string;
}

export default function PaymentDiagnostics() {
  const [expanded, setExpanded] = useState(false);
  const [diagnostics, setDiagnostics] = useState<DiagnosticResult[]>([]);
  const [testing, setTesting] = useState(false);

  const runDiagnostics = async () => {
    setTesting(true);
    const results: DiagnosticResult[] = [];

    const env = paymentDebugger.checkEnvironment();

    results.push({
      name: 'Supabase URL',
      status: env.supabaseUrl ? 'ok' : 'error',
      message: env.supabaseUrl
        ? 'VITE_SUPABASE_URL is configured'
        : 'VITE_SUPABASE_URL is missing',
    });

    results.push({
      name: 'Supabase Key',
      status: env.supabaseKey ? 'ok' : 'error',
      message: env.supabaseKey
        ? 'VITE_SUPABASE_ANON_KEY is configured'
        : 'VITE_SUPABASE_ANON_KEY is missing',
    });

    const edgeTest = await paymentDebugger.testEdgeFunction();
    results.push({
      name: 'Edge Function Connection',
      status: edgeTest.success ? 'ok' : 'error',
      message: edgeTest.success
        ? 'Edge function is reachable'
        : `Error: ${edgeTest.error || 'Connection failed'}`,
    });

    setDiagnostics(results);
    setTesting(false);
  };

  const statusIcon = (status: 'ok' | 'warning' | 'error') => {
    switch (status) {
      case 'ok':
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
    }
  };

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <span className="text-sm font-medium text-gray-700">Payment Diagnostics (Dev)</span>
        <ChevronDown
          className={`w-4 h-4 text-gray-600 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 space-y-3">
          <button
            onClick={runDiagnostics}
            disabled={testing}
            className="w-full px-3 py-2 text-sm font-medium bg-gray-900 text-white rounded hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            {testing ? 'Running...' : 'Run Diagnostics'}
          </button>

          {diagnostics.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {diagnostics.map((result, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-3 p-2 rounded text-xs ${
                    result.status === 'ok'
                      ? 'bg-green-50'
                      : result.status === 'warning'
                        ? 'bg-yellow-50'
                        : 'bg-red-50'
                  }`}
                >
                  <div className="flex-shrink-0 mt-0.5">{statusIcon(result.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div
                      className={`font-medium ${
                        result.status === 'ok'
                          ? 'text-green-900'
                          : result.status === 'warning'
                            ? 'text-yellow-900'
                            : 'text-red-900'
                      }`}
                    >
                      {result.name}
                    </div>
                    <div
                      className={`text-xs mt-0.5 ${
                        result.status === 'ok'
                          ? 'text-green-700'
                          : result.status === 'warning'
                            ? 'text-yellow-700'
                            : 'text-red-700'
                      }`}
                    >
                      {result.message}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-gray-200 pt-2">
            <button
              onClick={() => {
                paymentDebugger.downloadLogs();
              }}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              Download Debug Logs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
