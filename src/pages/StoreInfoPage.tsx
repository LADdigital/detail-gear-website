import { MapPin, Clock, Navigation, Instagram } from 'lucide-react';
import { STORE_INFO } from '../config/store';

const HOURS = [
  { day: 'Monday', hours: 'Closed' },
  { day: 'Tuesday', hours: '9:00 AM - 3:00 PM' },
  { day: 'Wednesday', hours: '9:00 AM - 3:00 PM' },
  { day: 'Thursday', hours: '9:00 AM - 3:00 PM' },
  { day: 'Friday', hours: '9:00 AM - 3:00 PM' },
  { day: 'Saturday', hours: '9:00 AM - 1:00 PM' },
  { day: 'Sunday', hours: 'Closed' },
];

export default function StoreInfoPage() {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="mb-12">
        <h1>Store Info</h1>
        <p className="text-gray-500 mt-2">Come visit us in Yakima</p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="space-y-8">
          <div className="card p-6 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <MapPin className="w-5 h-5 text-brand-red" />
              <h3 className="text-lg font-semibold text-brand-navy">Location</h3>
            </div>
            <div className="text-center mb-6">
              <p className="text-sm text-gray-600 leading-relaxed">
                {STORE_INFO.address}
              </p>
            </div>
            <div className="flex justify-center">
              <a
                href={STORE_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-sm"
              >
                <Navigation className="w-4 h-4 mr-2" />
                Get Directions
              </a>
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-5 h-5 text-brand-red" />
              <h3 className="text-lg font-semibold text-brand-navy">Hours</h3>
            </div>
            <div className="space-y-2">
              {HOURS.map((h) => (
                <div
                  key={h.day}
                  className={`flex items-center justify-between text-sm py-1.5 px-3 rounded-lg ${
                    h.day === today ? 'bg-brand-red/5 text-brand-red font-semibold' : 'text-gray-600'
                  }`}
                >
                  <span>{h.day}</span>
                  <span className={h.hours === 'Closed' ? 'text-gray-400' : ''}>{h.hours}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-4">
              <Instagram className="w-5 h-5 text-brand-red" />
              <h3 className="text-lg font-semibold text-brand-navy">Follow Us</h3>
            </div>
            <a
              href="https://www.instagram.com/detailgearofyakima"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block min-h-[44px] leading-[44px] text-sm text-brand-red hover:text-brand-red-dark active:text-brand-red-dark transition-colors font-medium"
            >
              @detailgearofyakima
            </a>
          </div>
        </div>

        <div className="rounded-xl overflow-hidden bg-gray-100 border border-gray-200 min-h-[300px] md:min-h-[420px]">
          <iframe
            title={`${STORE_INFO.name} Location`}
            src="https://maps.google.com/maps?q=1001+University+Pkwy+Unit+A+Yakima+WA+98901&t=&z=15&ie=UTF8&iwloc=&output=embed"
            className="w-full h-full min-h-[300px] md:min-h-[420px]"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}
