import { MapPin, Phone, Mail, Instagram, Clock } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="max-w-2xl mb-12">
        <h1>Contact Us</h1>
        <p className="text-gray-500 mt-2">
          Have a question about a product or need detailing advice? We'd love to hear from you.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div>
          <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Name</label>
              <input
                type="text"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Email</label>
              <input
                type="email"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Subject</label>
              <input
                type="text"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
                placeholder="What's this about?"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Message</label>
              <textarea
                rows={5}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm resize-none"
                placeholder="Tell us how we can help..."
              />
            </div>
            <button type="submit" className="btn-primary">
              Send Message
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="card p-6 space-y-5">
            <h3 className="text-lg font-semibold text-brand-navy">Get in Touch</h3>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-brand-red mt-0.5 flex-shrink-0" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-brand-navy">Address</p>
                <p>1001 University Pkwy, Unit A</p>
                <p>Yakima, WA 98901</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-brand-red mt-0.5 flex-shrink-0" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-brand-navy">Hours</p>
                <p>Tue - Fri: 9am - 3pm</p>
                <p>Saturday: 9am - 1pm</p>
                <p className="text-gray-400">Sun - Mon: Closed</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-brand-red mt-0.5 flex-shrink-0" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-brand-navy">Email</p>
                <p>info@detailgear.com</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-brand-red mt-0.5 flex-shrink-0" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-brand-navy">Phone</p>
                <p>(509) 555-0123</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Instagram className="w-5 h-5 text-brand-red mt-0.5 flex-shrink-0" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-brand-navy">Instagram</p>
                <a
                  href="https://www.instagram.com/detailgearofyakima"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-red hover:text-brand-red-dark transition-colors"
                >
                  @detailgearofyakima
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
