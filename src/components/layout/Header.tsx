import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, X, ChevronDown, LogOut } from 'lucide-react';
import { useCart } from '../../cart/CartContext';
import { useAuth } from '../../contexts/AuthContext';

const SHOP_LINKS = [
  { to: '/shop/exterior', label: 'Exterior' },
  { to: '/shop/interior', label: 'Interior' },
  { to: '/shop/tools', label: 'Tools' },
  { to: '/shop/accessories', label: 'Accessories' },
];

const NAV_LINKS = [
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/store-info', label: 'Store Info' },
];

export default function Header({ onCartOpen }: { onCartOpen: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { user, signOut, businessStatus } = useAuth();

  const getDisplayName = () => {
    if (!user) return '';
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    if (user.first_name) return user.first_name;
    if (user.last_name) return user.last_name;
    return user.email;
  };

  useEffect(() => {
    setMobileOpen(false);
    setShopOpen(false);
    setMobileShopOpen(false);
    setAccountOpen(false);
  }, [location]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShopOpen(false);
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          <Link to="/" className="flex-shrink-0">
            <img
              src="/detail_gear_png_08:05.png"
              alt="Detail Gear"
              className="h-12 md:h-16 w-auto"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setShopOpen(!shopOpen)}
                className="flex items-center gap-1 text-sm font-medium text-brand-navy hover:text-brand-red transition-colors"
              >
                Shop
                <ChevronDown className={`w-4 h-4 transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
              </button>
              {shopOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-48 bg-white rounded-lg border border-gray-200 shadow-lg py-2">
                  <Link
                    to="/shop"
                    className="block px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors"
                  >
                    All Products
                  </Link>
                  <div className="border-t border-gray-100 my-1" />
                  {SHOP_LINKS.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="block px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm font-medium text-brand-navy hover:text-brand-red transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
            <Link to="/search" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-navy hover:text-brand-red transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            <div ref={accountDropdownRef} className="relative">
              {user ? (
                <>
                  <button
                    onClick={() => setAccountOpen(!accountOpen)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1 text-brand-navy hover:text-brand-red transition-colors relative"
                    title={`Signed in as ${getDisplayName()}`}
                  >
                    <User className="w-5 h-5" />
                    <ChevronDown className={`w-3 h-3 transition-transform hidden md:block ${accountOpen ? 'rotate-180' : ''}`} />
                    <span className="absolute bottom-1 right-1 w-2 h-2 bg-green-500 rounded-full"></span>
                  </button>
                  {accountOpen && (
                    <div className="absolute top-full right-0 mt-3 w-56 bg-white rounded-lg border border-gray-200 shadow-lg py-2">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-xs text-gray-500">Signed in as</p>
                        <p className="text-sm font-medium text-brand-navy truncate">{getDisplayName()}</p>
                      </div>
                      <Link
                        to="/account"
                        className="block px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors"
                      >
                        My Account
                      </Link>
                      <Link
                        to="/account/orders"
                        className="block px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors"
                      >
                        Order History
                      </Link>
                      {businessStatus.hasApprovedAccount && (
                        <div className="px-4 py-2">
                          <div className="inline-flex items-center gap-1 px-2 py-1 bg-green-50 border border-green-200 rounded text-xs text-green-700 font-medium">
                            Business: Approved
                          </div>
                        </div>
                      )}
                      {businessStatus.hasPendingApplication && !businessStatus.hasApprovedAccount && (
                        <div className="px-4 py-2">
                          <div className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700 font-medium">
                            Business: Pending
                          </div>
                        </div>
                      )}
                      <div className="border-t border-gray-100 my-1" />
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <button
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1 text-brand-navy hover:text-brand-red transition-colors relative"
                  title="Sign in"
                >
                  <User className="w-5 h-5" />
                  <ChevronDown className={`w-3 h-3 transition-transform hidden md:block ${accountOpen ? 'rotate-180' : ''}`} />
                </button>
              )}
              {!user && accountOpen && (
                <div className="absolute top-full right-0 mt-3 w-56 bg-white rounded-lg border border-gray-200 shadow-lg py-2">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm text-gray-600">Sign in to your account to get started</p>
                  </div>
                  <Link
                    to="/account/login"
                    className="block px-4 py-2 text-sm text-brand-navy hover:bg-brand-cream transition-colors font-medium"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/account/register"
                    className="block px-4 py-2 text-sm text-brand-red hover:bg-brand-cream transition-colors font-medium"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
            <button
              onClick={onCartOpen}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-navy hover:text-brand-red transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute top-1 right-0 w-4 h-4 bg-brand-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {totalItems > 9 ? '9+' : totalItems}
                </span>
              )}
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-navy"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-200">
          <div className="px-4 py-3 space-y-0.5">
            <button
              onClick={() => setMobileShopOpen(!mobileShopOpen)}
              className="flex items-center justify-between w-full px-3 min-h-[44px] text-sm font-medium text-brand-navy rounded-lg hover:bg-brand-cream active:bg-brand-cream-dark transition-colors"
            >
              Shop
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileShopOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileShopOpen && (
              <div className="pl-4 space-y-0.5">
                <Link to="/shop" className="block px-3 min-h-[44px] leading-[44px] text-sm text-brand-navy rounded-lg hover:bg-brand-cream active:bg-brand-cream-dark transition-colors">
                  All Products
                </Link>
                {SHOP_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="block px-3 min-h-[44px] leading-[44px] text-sm text-brand-navy rounded-lg hover:bg-brand-cream active:bg-brand-cream-dark transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="block px-3 min-h-[44px] leading-[44px] text-sm font-medium text-brand-navy rounded-lg hover:bg-brand-cream active:bg-brand-cream-dark transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
