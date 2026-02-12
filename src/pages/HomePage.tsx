import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Loader2 } from 'lucide-react';
import CategoryNav from '../components/ui/CategoryNav';
import ProductGrid from '../components/ui/ProductGrid';
import { useCatalog } from '../services/useCatalog';

export default function HomePage() {
  const { products, categories, loading } = useCatalog();
  const featured = products.filter(p => p.isInStock).slice(0, 4);

  return (
    <div>
      <section className="bg-brand-navy py-16 md:py-24 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-2">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">
                Detail Gear for Everyone
              </h1>
              <p className="text-xl md:text-2xl text-gray-300 mb-8 leading-relaxed">
                From Enthusiasts to Pros
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/shop"
                  className="flex items-center justify-center gap-2 px-8 py-3 min-h-[44px] bg-brand-red hover:bg-brand-red-dark active:bg-brand-red-dark text-white font-semibold rounded-lg transition-colors sm:w-auto"
                >
                  Shop Products
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/account/business"
                  className="flex items-center justify-center px-8 py-3 min-h-[44px] border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-brand-navy active:bg-white active:text-brand-navy transition-colors sm:w-auto"
                >
                  Business Accounts
                </Link>
              </div>
            </div>
            <div className="lg:col-span-1 flex justify-end">
              <div className="w-full max-w-sm">
                <img
                  src="/img_0141.jpeg"
                  alt="Detail Gear products showcase"
                  className="w-full h-auto object-contain rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>


      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="text-center mb-10">
          <h2>Shop by Category</h2>
          <p className="text-gray-500 mt-2">Find exactly what you need for your next detail</p>
        </div>
        <CategoryNav categories={categories} loading={loading} />
      </section>

      <section className="bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2>Featured Products</h2>
              <p className="text-gray-500 mt-2">Top picks from our collection</p>
            </div>
            <Link
              to="/shop"
              className="hidden md:inline-flex items-center gap-1 text-sm font-medium text-brand-red hover:text-brand-red-dark transition-colors"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <ProductGrid products={featured} />
          )}
          <div className="mt-8 text-center md:hidden">
            <Link to="/shop" className="btn-secondary text-sm">
              View All Products
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="bg-brand-navy rounded-2xl p-8 md:p-12 text-center">
          <h2 className="text-white">Visit Us in Yakima</h2>
          <p className="text-gray-300 mt-3 max-w-md mx-auto">
            1001 University Pkwy, Unit A, Yakima, WA 98901
          </p>
          <p className="text-gray-400 text-sm mt-2">
            Tue - Fri: 9am - 3pm &bull; Sat: 9am - 1pm
          </p>
          <Link to="/store-info" className="btn-primary mt-6">
            Get Directions
          </Link>
        </div>
      </section>
    </div>
  );
}
