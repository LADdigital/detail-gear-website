import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Loader2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { sendApplicationWebhook } from '../../services/webhookService';

interface FormErrors {
  [key: string]: string;
}

const validateEmail = (email: string): boolean => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

const validatePhone = (phone: string): boolean => {
  const regex = /^[\d\s\-\(\)\+]+$/;
  return regex.test(phone) && phone.replace(/\D/g, '').length >= 10;
};

const validateName = (name: string): boolean => {
  return name.trim().length > 0 && name.trim().length <= 100;
};

const validateAddress = (address: string): boolean => {
  return address.trim().length > 0 && address.trim().length <= 200;
};

const BUSINESS_TYPES = [
  { value: 'mobile-detailing', label: 'Mobile Detailing' },
  { value: 'detail-shop', label: 'Detail Shop' },
  { value: 'dealership', label: 'Dealership' },
  { value: 'fleet-commercial', label: 'Fleet / Commercial' },
  { value: 'other', label: 'Other' },
];

const MONTHLY_VOLUME_OPTIONS = [
  { value: '150-500', label: '$150 - $500' },
  { value: '500-1000', label: '$500 - $1,000' },
  { value: '1000-3000', label: '$1,000 - $3,000' },
  { value: '3000-plus', label: '$3,000+' },
];

const COUNTRY_OPTIONS = [
  { value: 'United States', label: 'United States' },
  { value: 'Canada', label: 'Canada' },
  { value: 'Other', label: 'Other' },
];

const selectStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23374151' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
  backgroundPosition: 'right 12px center',
  backgroundRepeat: 'no-repeat',
  paddingRight: '36px',
};

function inputClasses(hasError: boolean) {
  return `w-full px-4 py-3 border rounded-lg text-sm font-normal transition-colors focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 ${
    hasError ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white hover:border-gray-300'
  }`;
}

function selectClasses(hasError: boolean) {
  return `w-full px-4 py-3 border rounded-lg text-sm font-normal transition-colors focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 appearance-none bg-white ${
    hasError ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
  }`;
}

export default function BusinessPage() {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [hasExistingAccount, setHasExistingAccount] = useState(false);
  const [existingAccountEmail, setExistingAccountEmail] = useState('');

  const validateFormData = (form: HTMLFormElement): boolean => {
    const newErrors: FormErrors = {};
    const fd = new FormData(form);

    if (!(fd.get('business_legal_name') as string)?.trim())
      newErrors.business_legal_name = 'Business name is required';
    if (!(fd.get('business_type') as string))
      newErrors.business_type = 'Business type is required';

    const firstName = (fd.get('first_name') as string)?.trim();
    if (!firstName) newErrors.first_name = 'First name is required';
    else if (!validateName(firstName)) newErrors.first_name = 'First name must be between 1 and 100 characters';

    const lastName = (fd.get('last_name') as string)?.trim();
    if (!lastName) newErrors.last_name = 'Last name is required';
    else if (!validateName(lastName)) newErrors.last_name = 'Last name must be between 1 and 100 characters';

    const email = (fd.get('email') as string)?.trim();
    if (!email) newErrors.email = 'Email is required';
    else if (!validateEmail(email)) newErrors.email = 'Please enter a valid email address';

    const phone = (fd.get('phone') as string)?.trim();
    if (!phone) newErrors.phone = 'Phone number is required';
    else if (!validatePhone(phone)) newErrors.phone = 'Please enter a valid phone number';

    const streetAddress = (fd.get('business_street_address') as string)?.trim();
    if (!streetAddress) newErrors.business_street_address = 'Street address is required';
    else if (!validateAddress(streetAddress)) newErrors.business_street_address = 'Street address must be between 1 and 200 characters';

    const city = (fd.get('city') as string)?.trim();
    if (!city) newErrors.city = 'City is required';
    else if (!validateAddress(city)) newErrors.city = 'City must be between 1 and 200 characters';

    const state = (fd.get('state_province') as string)?.trim();
    if (!state) newErrors.state_province = 'State/Province is required';
    else if (state.length > 50) newErrors.state_province = 'State/Province must be 50 characters or less';

    const zip = (fd.get('zip_postal_code') as string)?.trim();
    if (!zip) newErrors.zip_postal_code = 'ZIP/Postal code is required';
    else if (zip.length > 20) newErrors.zip_postal_code = 'ZIP/Postal code must be 20 characters or less';

    if (!(fd.get('country') as string))
      newErrors.country = 'Country is required';

    if (!(fd.get('years_in_business') as string)?.trim())
      newErrors.years_in_business = 'Years in business is required';
    if (!(fd.get('estimated_monthly_volume') as string))
      newErrors.estimated_monthly_volume = 'Estimated monthly volume is required';
    if (hasExistingAccount && !existingAccountEmail.trim())
      newErrors.existing_account_email = 'Please enter your existing account email';
    else if (hasExistingAccount && !validateEmail(existingAccountEmail.trim()))
      newErrors.existing_account_email = 'Please enter a valid email address';

    if (!fd.get('terms_accepted'))
      newErrors.terms_accepted = 'You must agree to the terms and conditions';

    if (selectedFile) {
      if (!selectedFile.name.toLowerCase().endsWith('.pdf'))
        newErrors.reseller_permit_file = 'File must be a PDF';
      if (selectedFile.size > 10 * 1024 * 1024)
        newErrors.reseller_permit_file = 'File must be smaller than 10MB';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrors(prev => ({ ...prev, reseller_permit_file: 'File must be a PDF' }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, reseller_permit_file: 'File must be smaller than 10MB' }));
      return;
    }
    setSelectedFile(file);
    setErrors(prev => { const n = { ...prev }; delete n.reseller_permit_file; return n; });
  };

  const clearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    if (errors[name]) {
      setErrors(prev => { const n = { ...prev }; delete n[name]; return n; });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateFormData(e.currentTarget)) return;

    setSubmitting(true);

    try {
      const fd = new FormData(e.currentTarget);
      const firstName = (fd.get('first_name') as string).trim();
      const lastName = (fd.get('last_name') as string).trim();
      const contactFullName = `${firstName} ${lastName}`;
      const applicationId = crypto.randomUUID();

      let pdfBase64: string | null = null;
      let pdfFileName: string | null = null;
      if (selectedFile) {
        pdfFileName = selectedFile.name;
        const buffer = await selectedFile.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        pdfBase64 = btoa(binary);
      }

      const { error } = await supabase
        .from('business_applications')
        .insert({
          id: applicationId,
          business_name: (fd.get('business_legal_name') as string).trim(),
          dba_name: (fd.get('dba_name') as string)?.trim() || null,
          business_type: fd.get('business_type') as string,
          contact_first_name: firstName,
          contact_last_name: lastName,
          contact_full_name: contactFullName,
          email: (fd.get('email') as string).trim(),
          phone: (fd.get('phone') as string).trim(),
          years_in_business: parseInt(fd.get('years_in_business') as string) || 0,
          monthly_volume: fd.get('estimated_monthly_volume') as string,
          tax_id: (fd.get('tax_id') as string)?.trim() || null,
          has_existing_detail_gear_account: hasExistingAccount,
          existing_account_email: hasExistingAccount ? existingAccountEmail.trim() : null,
          terms_agreed_at: new Date().toISOString(),
          address: (fd.get('business_street_address') as string).trim(),
          city: (fd.get('city') as string).trim(),
          state: (fd.get('state_province') as string).trim(),
          zip: (fd.get('zip_postal_code') as string).trim(),
          country: (fd.get('country') as string).trim(),
          permit_file_name: pdfFileName,
          vehicles_per_month: 0,
          services: [],
          bulk_buyer: false,
          suppliers: '',
          status: 'pending',
        });

      if (error) throw error;

      sendApplicationWebhook(applicationId, pdfBase64, pdfFileName).catch((err) => {
        console.error('Webhook failed:', err);
      });

      setSubmitted(true);
    } catch (err) {
      setErrors({ submit: err instanceof Error ? err.message : 'Failed to submit application. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center">
          <img src="/detail_gear_png_08:05.png" alt="Detail Gear" className="h-12 mx-auto mb-8" />
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Application Received</h1>
          <p className="text-lg text-gray-600 max-w-xl mx-auto leading-relaxed mb-4">
            Thank you for applying for a business account. We've received your application and will review it shortly.
            We'll contact you within 1-2 business days.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            You'll continue to see retail pricing until your application is approved.
          </p>
          <button
            onClick={() => navigate('/shop')}
            className="px-6 py-3 bg-brand-red hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <img src="/detail_gear_png_08:05.png" alt="Detail Gear" className="h-12 mx-auto mb-8" />
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-3">
            Business Account Program
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Business Accounts are designed for professional detailers and shop owners who purchase
            regularly and want access to exclusive pricing, priority support, and bulk ordering.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10 mb-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Program Benefits</h2>
          <div className="space-y-4">
            {[
              { text: 'Up to 20% OFF professional chemicals', sub: '(excluding Koch Chemie)' },
              { text: '15% OFF tools, accessories, and microfiber towels', sub: '(excluding polishers)' },
              { text: '5% OFF polishers and high-end tools' },
              { text: 'Priority support & faster order processing' },
              { text: 'Built for real shops \u2014 not retail buyers' },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-red-600" />
                </div>
                <div>
                  <p className="text-gray-700 font-medium">{item.text}</p>
                  {item.sub && <p className="text-sm text-gray-500">{item.sub}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 sm:p-10">
          <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
            {errors.submit && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-red-700">{errors.submit}</span>
              </div>
            )}

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Business Information</h3>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Business Legal Name <span className="text-red-600">*</span>
                  </label>
                  <input type="text" name="business_legal_name" onChange={handleInputChange}
                    placeholder="Your business legal name" className={inputClasses(!!errors.business_legal_name)} />
                  {errors.business_legal_name && <p className="text-red-600 text-xs mt-2">{errors.business_legal_name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    DBA (Doing Business As) <span className="text-gray-400 text-xs font-normal">optional</span>
                  </label>
                  <input type="text" name="dba_name" onChange={handleInputChange}
                    placeholder="If your business operates under a different name" className={inputClasses(false)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Business Type <span className="text-red-600">*</span>
                  </label>
                  <select name="business_type" onChange={handleInputChange}
                    className={selectClasses(!!errors.business_type)} style={selectStyle}>
                    <option value="">Select business type</option>
                    {BUSINESS_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                  {errors.business_type && <p className="text-red-600 text-xs mt-2">{errors.business_type}</p>}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Contact Information</h3>
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      First Name <span className="text-red-600">*</span>
                    </label>
                    <input type="text" name="first_name" onChange={handleInputChange}
                      placeholder="John" className={inputClasses(!!errors.first_name)} />
                    {errors.first_name && <p className="text-red-600 text-xs mt-2">{errors.first_name}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Last Name <span className="text-red-600">*</span>
                    </label>
                    <input type="text" name="last_name" onChange={handleInputChange}
                      placeholder="Smith" className={inputClasses(!!errors.last_name)} />
                    {errors.last_name && <p className="text-red-600 text-xs mt-2">{errors.last_name}</p>}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Email Address <span className="text-red-600">*</span>
                    </label>
                    <input type="email" name="email" onChange={handleInputChange}
                      placeholder="business@example.com" className={inputClasses(!!errors.email)} />
                    {errors.email && <p className="text-red-600 text-xs mt-2">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Phone Number <span className="text-red-600">*</span>
                    </label>
                    <input type="tel" name="phone" onChange={handleInputChange}
                      placeholder="(509) 555-0123" className={inputClasses(!!errors.phone)} />
                    {errors.phone && <p className="text-red-600 text-xs mt-2">{errors.phone}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Tax ID / EIN <span className="text-gray-400 text-xs font-normal">optional</span>
                  </label>
                  <input type="text" name="tax_id" onChange={handleInputChange}
                    placeholder="XX-XXXXXXX" className={inputClasses(false)} />
                </div>
                <label className="flex items-start gap-3 cursor-pointer p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                  <input type="checkbox" checked={hasExistingAccount}
                    onChange={(e) => {
                      setHasExistingAccount(e.target.checked);
                      if (!e.target.checked) {
                        setExistingAccountEmail('');
                        setErrors(prev => { const n = { ...prev }; delete n.existing_account_email; return n; });
                      }
                    }}
                    className="w-5 h-5 mt-0.5 cursor-pointer border-gray-300 rounded accent-red-600" />
                  <div>
                    <span className="text-sm text-gray-700 font-medium">I already have a Detail Gear account</span>
                    <p className="text-xs text-gray-500 mt-0.5">If approved, we'll link business pricing to your existing account</p>
                  </div>
                </label>
                {hasExistingAccount && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Existing Account Email <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="email"
                        value={existingAccountEmail}
                        onChange={(e) => {
                          setExistingAccountEmail(e.target.value);
                          if (errors.existing_account_email) {
                            setErrors(prev => { const n = { ...prev }; delete n.existing_account_email; return n; });
                          }
                        }}
                        placeholder="Email used for your Detail Gear account"
                        className={inputClasses(!!errors.existing_account_email)}
                      />
                      {errors.existing_account_email && <p className="text-red-600 text-xs mt-2">{errors.existing_account_email}</p>}
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-xs text-blue-700">
                        Enter the email address you used to create your Detail Gear account so we can link your business pricing.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Business Address</h3>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Business Street Address <span className="text-red-600">*</span>
                  </label>
                  <input type="text" name="business_street_address" onChange={handleInputChange}
                    placeholder="123 Main Street" className={inputClasses(!!errors.business_street_address)} />
                  {errors.business_street_address && <p className="text-red-600 text-xs mt-2">{errors.business_street_address}</p>}
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      City <span className="text-red-600">*</span>
                    </label>
                    <input type="text" name="city" onChange={handleInputChange}
                      placeholder="New York" className={inputClasses(!!errors.city)} />
                    {errors.city && <p className="text-red-600 text-xs mt-2">{errors.city}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      State/Province <span className="text-red-600">*</span>
                    </label>
                    <input type="text" name="state_province" onChange={handleInputChange}
                      placeholder="NY" className={inputClasses(!!errors.state_province)} />
                    {errors.state_province && <p className="text-red-600 text-xs mt-2">{errors.state_province}</p>}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      ZIP/Postal Code <span className="text-red-600">*</span>
                    </label>
                    <input type="text" name="zip_postal_code" onChange={handleInputChange}
                      placeholder="10001" className={inputClasses(!!errors.zip_postal_code)} />
                    {errors.zip_postal_code && <p className="text-red-600 text-xs mt-2">{errors.zip_postal_code}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Country <span className="text-red-600">*</span>
                    </label>
                    <select name="country" onChange={handleInputChange}
                      className={selectClasses(!!errors.country)} style={selectStyle}>
                      <option value="">Select country</option>
                      {COUNTRY_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                    {errors.country && <p className="text-red-600 text-xs mt-2">{errors.country}</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Business Details</h3>
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Years in Business <span className="text-red-600">*</span>
                    </label>
                    <input type="number" name="years_in_business" onChange={handleInputChange}
                      placeholder="e.g., 3" min="0" className={inputClasses(!!errors.years_in_business)} />
                    {errors.years_in_business && <p className="text-red-600 text-xs mt-2">{errors.years_in_business}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Estimated Monthly Volume <span className="text-red-600">*</span>
                    </label>
                    <select name="estimated_monthly_volume" onChange={handleInputChange}
                      className={selectClasses(!!errors.estimated_monthly_volume)} style={selectStyle}>
                      <option value="">Select monthly volume range</option>
                      {MONTHLY_VOLUME_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                    {errors.estimated_monthly_volume && <p className="text-red-600 text-xs mt-2">{errors.estimated_monthly_volume}</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Documentation</h3>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Reseller Permit / Resale Certificate <span className="text-gray-400 text-xs font-normal">optional</span>
              </label>
              <p className="text-xs text-gray-500 mb-4">
                Only required for resellers seeking tax-exempt purchasing. Not required for service-based businesses.
              </p>
              {!selectedFile ? (
                <div onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all ${
                    errors.reseller_permit_file
                      ? 'border-red-300 bg-red-50 hover:border-red-400'
                      : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
                  }`}>
                  <input ref={fileInputRef} type="file" name="reseller_permit_file"
                    onChange={handleFileSelect} className="hidden" accept=".pdf" />
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                      <Upload className="w-6 h-6 text-gray-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-gray-900">Click to upload or drag and drop</p>
                      <p className="text-xs text-gray-500 mt-1">PDF only (up to 10MB)</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <Upload className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                      <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button type="button" onClick={clearFile} className="p-2 text-gray-400 hover:text-red-600 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}
              {errors.reseller_permit_file && <p className="text-red-600 text-xs mt-3">{errors.reseller_permit_file}</p>}
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Business Account Program - Terms & Conditions</h3>
              <div className="bg-white border border-gray-300 rounded-xl p-6 mb-6 text-sm text-gray-700 space-y-5 max-h-96 overflow-y-auto">
                {[
                  { title: '1. Business Purpose', text: 'Business accounts are intended strictly for professional, commercial, or resale-related use. Personal-use purchases are not permitted under business pricing programs.' },
                  { title: '2. Approval & Eligibility', text: 'All business account applications are subject to review and approval by Detail Gear. Approval is not guaranteed and may be revoked at any time if eligibility requirements are no longer met.' },
                  { title: '3. Pricing, Discounts & Program Changes', text: 'All pricing, discounts, and benefits offered through the Business Account Program are subject to change at any time, with or without notice. Detail Gear reserves the right to modify, limit, or remove discounts, pricing tiers, eligible products, or program benefits at its sole discretion.' },
                  { title: '4. Brand & Category Restrictions', text: 'Discounts may vary by brand, category, or product. Certain brands, products, or categories may be excluded from discounts entirely, regardless of account status.' },
                  { title: '5. Account Integrity & Misuse', text: 'Accounts may be suspended or permanently revoked for misuse, misrepresentation, abuse of discounts, resale violations, or personal-use purchases. Any attempt to circumvent pricing rules or program limits may result in immediate termination.' },
                  { title: '6. Right to Refuse Service', text: 'Detail Gear reserves the right to refuse service, cancel orders, or terminate accounts at any time, for any reason, including suspected misuse or non-compliance with program terms.' },
                  { title: '7. Data Privacy & Confidentiality', text: 'All business information submitted through this application is kept confidential and will not be sold, shared, or disclosed to third parties, except as required to operate the business or comply with legal obligations.' },
                  { title: '8. No Guaranteed Pricing', text: 'Business pricing does not guarantee the lowest available price at all times. Promotional pricing, sales, or market conditions may result in temporary price variations.' },
                  { title: '9. Agreement Acceptance', text: 'By submitting this application and checking the agreement box, you acknowledge that you have read, understood, and agree to all Business Account Program Terms & Conditions.' },
                ].map(s => (
                  <div key={s.title}>
                    <h4 className="font-semibold text-gray-900 mb-2">{s.title}</h4>
                    <p className="text-gray-600">{s.text}</p>
                  </div>
                ))}
              </div>

              <label className="flex items-start gap-3 cursor-pointer mb-6">
                <input type="checkbox" name="terms_accepted" onChange={handleInputChange}
                  className="w-5 h-5 mt-0.5 cursor-pointer border-gray-300 rounded accent-red-600" />
                <span className="text-sm text-gray-700">
                  I agree to the Business Account Program Terms & Conditions <span className="text-red-600">*</span>
                </span>
              </label>
              {errors.terms_accepted && <p className="text-red-600 text-xs mb-6">{errors.terms_accepted}</p>}

              <button type="submit" disabled={submitting}
                className="w-full sm:w-auto px-8 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2">
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Submitting...</>
                ) : (
                  'Submit Business Application'
                )}
              </button>

              <p className="text-xs text-gray-500 mt-4">
                Don't have an account yet?{' '}
                <Link to="/account/register" className="text-brand-red hover:underline">Create a personal account</Link>{' '}
                first to start shopping at retail prices while your application is reviewed.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
