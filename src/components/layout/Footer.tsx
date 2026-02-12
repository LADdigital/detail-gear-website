import { Link } from 'react-router-dom';
import { Instagram, MapPin, Clock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-brand-navy text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
          <div>
            <img
              src="/detail_gear_png_08:05.png"
              alt="Detail Gear"
              className="h-14 w-auto mb-4 brightness-0 invert"
            />
            <p className="text-gray-300 text-sm leading-relaxed">
              Your local source for professional-grade auto detailing products in Yakima, WA.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Visit Us</h4>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-red-light" />
              <a
                href="https://www.google.com/maps/search/?api=1&query=1001+University+Pkwy+Unit+A+Yakima+WA+98901"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-gray-300 hover:text-white transition-colors"
              >
                1001 University Pkwy, Unit A<br />Yakima, WA 98901
              </a>
            </div>
            <div className="flex items-start gap-3 text-sm text-gray-300">
              <Clock className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-red-light" />
              <div>
                <p>Tue - Fri: 9am - 3pm</p>
                <p>Saturday: 9am - 1pm</p>
                <p className="text-gray-500">Sun - Mon: Closed</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Links</h4>
            <nav className="flex flex-col gap-2 text-sm text-gray-300">
              <Link to="/policies" className="hover:text-white transition-colors">Policies</Link>
              <Link to="/contact" className="hover:text-white transition-colors">Contact</Link>
              <Link to="/about" className="hover:text-white transition-colors">About</Link>
              <Link to="/store-info" className="hover:text-white transition-colors">Store Info</Link>
              <Link to="/account/business" className="hover:text-white transition-colors">Businesses</Link>
            </nav>
            <a
              href="https://www.instagram.com/detailgearofyakima"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors"
            >
              <Instagram className="w-5 h-5" />
              @detailgearofyakima
            </a>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 text-center text-xs text-gray-500">
          &copy; {new Date().getFullYear()} Detail Gear. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
