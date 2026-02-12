import { CheckCircle } from 'lucide-react';

export default function BusinessApplicationSubmittedPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          Application received
        </h2>
        <p className="text-gray-600 mb-8 leading-relaxed">
          Our team will review your submission and contact you within 1–2 business days.
        </p>
        <a href="/" className="inline-block px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors duration-200">
          Back to Home
        </a>
      </div>
    </div>
  );
}
