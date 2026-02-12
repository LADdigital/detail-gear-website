import { Link } from 'react-router-dom';
import { Award, Users, MapPin, Heart } from 'lucide-react';

export default function AboutPage() {
  return (
    <div>
      <section className="bg-brand-navy">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-2xl">
            <h1 className="text-white">About Detail Gear</h1>
            <p className="text-gray-300 text-lg mt-4 leading-relaxed">
              Detail Gear was built from a simple frustration — having to order quality detailing products online and wait days to get them, or settling for whatever big box stores happened to carry. We knew Yakima deserved better. So we created the kind of shop we wished existed when we first started detailing.
            </p>
            <p className="text-gray-300 text-lg mt-4 leading-relaxed">
              We're not a chain or a distributor pretending to be enthusiasts. We're detailers, car lovers, and small business owners who genuinely use the products we sell. Every product on our shelves is chosen based on real performance, not marketing hype.
            </p>
            <p className="text-gray-300 text-lg mt-4 leading-relaxed">
              Whether you're maintaining your daily driver, protecting your investment, or running a professional detailing business, our goal is to give you access to professional-grade tools, chemicals, and knowledge — all locally.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2>Our Story</h2>
            <p className="text-gray-600 mt-4 leading-relaxed">
              Detail Gear started as an extension of our passion for the automotive industry and detailing culture. After years of working hands-on with vehicles and seeing how difficult it was for both hobbyists and professionals to consistently find reliable products locally, we decided to build a space dedicated entirely to the detailing community.
            </p>
            <p className="text-gray-600 mt-4 leading-relaxed">
              We focus heavily on education and product transparency. If we carry it, we've tested it. If we recommend it, we trust it. Our mission isn't just to sell products. It's to help people get better results, avoid wasting money, and take pride in their vehicles.
            </p>
            <p className="text-gray-600 mt-4 leading-relaxed">
              Being locally owned means everything to us. We're committed to supporting Yakima's car culture, local detailers, dealerships, and weekend enthusiasts who care about their rides as much as we do.
            </p>
          </div>
          <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden">
            <img
              src="/img_0508.jpeg"
              alt="Detail Gear store interior"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <h2 className="text-center mb-12">Why Detail Gear?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: Award, title: 'Quality Products', desc: 'We only carry professional-grade products that we test and trust.' },
              { icon: Users, title: 'Expert Advice', desc: 'Our team uses every product we sell. Ask us anything.' },
              { icon: MapPin, title: 'Local Business', desc: 'Proudly serving the Yakima community with personalized service.' },
              { icon: Heart, title: 'Passion Driven', desc: 'We love detailing as much as you do. That\'s our promise.' },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <div className="w-14 h-14 rounded-full bg-brand-cream flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-6 h-6 text-brand-red" />
                </div>
                <h3 className="text-base font-semibold text-brand-navy">{item.title}</h3>
                <p className="text-sm text-gray-500 mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center">
        <h2>Ready to Get Started?</h2>
        <p className="text-gray-500 mt-2 max-w-md mx-auto">
          Browse our selection of professional-grade detailing products.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Shop Now
        </Link>
      </section>
    </div>
  );
}
