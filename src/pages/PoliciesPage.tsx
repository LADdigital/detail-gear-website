export default function PoliciesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <h1 className="mb-10">Policies</h1>

      <div className="space-y-10">
        <section>
          <h2 className="text-xl font-semibold text-brand-navy mb-3">Shipping Policy</h2>
          <div className="text-gray-600 text-sm leading-relaxed space-y-3">
            <p>
              We ship all orders within 1-2 business days. Standard shipping typically takes 3-5 business days depending on your location.
            </p>
            <p>
              Orders over $75 qualify for free standard shipping within the contiguous United States.
            </p>
            <p>
              Local pickup is available at our Yakima location during business hours. Select "Local Pickup" at checkout.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-brand-navy mb-3">Return Policy</h2>
          <div className="text-gray-600 text-sm leading-relaxed space-y-3">
            <p>
              We accept returns on unopened products within 30 days of purchase. Items must be in their original packaging and in resalable condition.
            </p>
            <p>
              To initiate a return, please contact us with your order number and reason for return.
            </p>
            <p>
              Opened or used products may be exchanged at our discretion. Please reach out to discuss your situation.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-brand-navy mb-3">Privacy Policy</h2>
          <div className="text-gray-600 text-sm leading-relaxed space-y-3">
            <p>
              We collect only the information necessary to process your orders and provide customer support. We never sell your personal information to third parties.
            </p>
            <p>
              Your payment information is processed securely through our payment provider and is never stored on our servers.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-brand-navy mb-3">Contact</h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            If you have questions about any of our policies, please don't hesitate to reach out at{' '}
            <a href="mailto:info@detailgear.com" className="text-brand-red hover:text-brand-red-dark transition-colors">
              info@detailgear.com
            </a>{' '}
            or visit us in store.
          </p>
        </section>
      </div>
    </div>
  );
}
