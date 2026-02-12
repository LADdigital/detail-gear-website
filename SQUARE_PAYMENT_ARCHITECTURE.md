# Square Payment Integration - Complete Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER / CLIENT                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  CheckoutPage Component                                          │
│  ├─ Collects customer info                                       │
│  ├─ Manages cart items                                           │
│  ├─ Validates form data                                          │
│  └─ Calls edge function on Pay button click                      │
│                                                                   │
│  Error Handling & Logging                                        │
│  ├─ Console logs for debugging                                   │
│  ├─ PaymentDiagnostics component (dev mode)                      │
│  └─ User-facing error messages                                   │
│                                                                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                    POST request with:
                    - customer data
                    - cart items
                    - pricing info
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              SUPABASE EDGE FUNCTION TIER                         │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  create-square-payment-link/index.ts                             │
│  ├─ Validate request format                                      │
│  ├─ Verify customer information                                  │
│  ├─ Calculate totals (subtotal, tax, discounts)                  │
│  ├─ Create pickup_order record in database                       │
│  ├─ Build Square payment link request                            │
│  └─ Call Square API to create payment link                       │
│                                                                   │
│  Response: { checkoutUrl: "https://connect.squareup.com/..." }  │
│                                                                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                    Response returned
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│            DATABASE TIER (Supabase PostgreSQL)                   │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  pickup_orders table                                             │
│  ├─ id (UUID, primary key)                                       │
│  ├─ customer_name, customer_email, customer_phone                │
│  ├─ line_items (JSONB array of products)                         │
│  ├─ status ('pending' → 'paid' → 'fulfilled')                    │
│  ├─ total_amount (in cents)                                      │
│  ├─ coupon_code (applied discount)                               │
│  ├─ square_payment_id (after payment)                            │
│  └─ created_at, updated_at timestamps                            │
│                                                                   │
│  coupon_codes table (for validation)                             │
│  ├─ code (unique)                                                │
│  ├─ type ('fixed' or 'percentage')                               │
│  ├─ value (discount amount)                                      │
│  ├─ max_uses, times_used (usage tracking)                        │
│  ├─ starts_at, ends_at (validity period)                         │
│  └─ active (boolean)                                             │
│                                                                   │
│  Row Level Security (RLS)                                        │
│  ├─ pickup_orders: Accessible via authenticated users            │
│  └─ coupon_codes: Read-only for validation                       │
│                                                                   │
└────────────────────────────────────────────────────────────────┘
                           │
                 Frontend receives URL
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                    BROWSER REDIRECT                              │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  window.location.href = data.checkoutUrl                         │
│  ↓                                                                │
│  User navigates to Square's hosted checkout page                 │
│                                                                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                    SQUARE PAYMENT GATEWAY                        │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Square Checkout Page                                            │
│  ├─ Display order items                                          │
│  ├─ Display total amount                                         │
│  ├─ Collect payment method                                       │
│  ├─ Process payment securely                                     │
│  └─ Redirect back to site_url/order/complete                     │
│                                                                   │
│  Payment Methods Supported                                       │
│  ├─ Credit/Debit Cards                                           │
│  ├─ Digital Wallets                                              │
│  ├─ ACH (if enabled)                                             │
│  └─ Other configured methods                                     │
│                                                                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
             User completes payment
             Square redirects to:
          https://detailgearofyakima.com/order/complete
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              ORDER COMPLETION FLOW                               │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  OrderCompletePage Component                                     │
│  ├─ Extract order confirmation from URL params                   │
│  ├─ Call process-order edge function                             │
│  └─ Display order summary to user                                │
│                                                                   │
│  process-order Edge Function                                     │
│  ├─ Verify payment was successful                                │
│  ├─ Update pickup_order status to 'paid'                         │
│  ├─ Store square_payment_id                                      │
│  ├─ Update customer stats (lifetime_spend, total_orders)         │
│  ├─ Create order record                                          │
│  └─ Clear user's cart                                            │
│                                                                   │
│  Database Updates                                                │
│  ├─ pickup_orders.status = 'paid'                                │
│  ├─ pickup_orders.square_payment_id = Square ID                  │
│  ├─ orders table: New order created                              │
│  ├─ customer_stats: Lifetime spend updated                       │
│  └─ cart: Cleared                                                │
│                                                                   │
└────────────────────────────────────────────────────────────────┘
```

---

## Component Hierarchy

```
App Router
├─ Route: /checkout → CheckoutPage
│  ├─ Header (top navigation)
│  ├─ CheckoutForm
│  │  ├─ CustomerInfoSection
│  │  ├─ PickupDetailsSection
│  │  ├─ CartItemsSection
│  │  ├─ CouponApplySection
│  │  ├─ PayButton (type="submit")
│  │  └─ PaymentDiagnostics (dev mode only)
│  └─ OrderSummary
│
├─ Route: /order/complete → OrderCompletePage
│  ├─ OrderConfirmation (loading state)
│  ├─ OrderDetails (success state)
│  │  ├─ OrderNumber
│  │  ├─ CustomerInfo
│  │  ├─ PickupTime
│  │  ├─ OrderItems
│  │  └─ NextSteps
│  └─ ErrorDisplay (failure state)
```

---

## Data Flow: Payment Request

### Frontend → Edge Function

```typescript
// CheckoutPage.tsx - handleCheckout()
{
  "customerName": "John Doe",           // From form input
  "customerEmail": "john@example.com",   // From form input
  "customerPhone": "(509) 123-4567",     // From form input
  "pickupTime": "ASAP",                  // From dropdown select
  "notes": "Please ring doorbell",       // From textarea
  "couponCode": "SAVE20",                // Optional
  "couponDiscountCents": 2000,           // Calculated on frontend
  "items": [
    {
      "name": "Product A - Color: Red",
      "quantity": 2,
      "priceCents": 2999      // Already includes business discounts
    },
    {
      "name": "Product B",
      "quantity": 1,
      "priceCents": 1499
    }
  ]
}
```

### Edge Function Validation

```typescript
// create-square-payment-link/index.ts

// Step 1: Validate format
✓ Items array not empty
✓ Customer name, email, phone provided

// Step 2: Validate email format
✓ Matches regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Step 3: Validate coupon (if provided)
✓ Code exists in database
✓ Currently active
✓ Not expired
✓ Usage limit not exceeded

// Step 4: Calculate totals
Subtotal = sum(item.price * item.quantity)
CouponDiscount = couponDiscountCents
AfterCoupon = Subtotal - CouponDiscount
Tax = AfterCoupon * TAX_RATE
Total = AfterCoupon + Tax

// Step 5: Validate total
✓ Total is not NaN
✓ Total >= 0
✓ Total > 0 (for actual payment)

// Step 6: Create database record
INSERT INTO pickup_orders (
  customer_name, customer_email, customer_phone,
  line_items, total_amount, status, coupon_code
) VALUES (...)

// Step 7: Call Square API
POST https://connect.squareup.com/v2/online-checkout/payment-links
Headers: Authorization: Bearer {SQUARE_ACCESS_TOKEN}
Body: {
  idempotency_key: UUID,
  order: {
    location_id: SQUARE_LOCATION_ID,
    line_items: [
      { name, quantity, base_price_money: { amount, currency } }
    ]
  },
  checkout_options: {
    redirect_url: "https://detailgearofyakima.com/order/complete"
  }
}

// Step 8: Return payment link
RESPONSE: {
  "checkoutUrl": "https://connect.squareup.com/merchant/..."
}
```

---

## Error Handling Matrix

```
REQUEST VALIDATION
├─ Empty cart
│  └─ Status: 400 | Error: "Cart is empty"
├─ Missing customer data
│  └─ Status: 400 | Error: "Missing customer information"
├─ Invalid email
│  └─ Status: 400 | Error: "Invalid email format"
├─ Cart too large (>100 items)
│  └─ Status: 400 | Error: "Cart too large"
└─ Invalid total calculation
   └─ Status: 400 | Error: "Invalid order total"

COUPON VALIDATION
├─ Coupon not found
│  └─ Status: 400 | Error: "Invalid or expired coupon code"
├─ Coupon not yet active
│  └─ Status: 400 | Error: "Coupon is not yet active"
├─ Coupon expired
│  └─ Status: 400 | Error: "Coupon has expired"
└─ Usage limit exceeded
   └─ Status: 400 | Error: "Coupon usage limit reached"

ENVIRONMENT/CONFIG
├─ Missing env variables
│  └─ Status: 503 | Error: "Missing required environment variables"
├─ No Square access token
│  └─ Status: 503 | Error: "Square API credentials not configured"
└─ Database unavailable
   └─ Status: 500 | Error: "Failed to create pickup order"

SQUARE API
├─ Invalid credentials
│  └─ Status: 500 | Error: "Payment system temporarily unavailable"
├─ Invalid location
│  └─ Status: 500 | Error: "Payment system temporarily unavailable"
├─ Network timeout
│  └─ Status: 500 | Error: "Payment link creation failed"
└─ API error response
   └─ Status: 500 | Error: "Payment system temporarily unavailable"
```

---

## Environment Variables Required

### Frontend (.env)
```env
# Supabase Connection
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...

# Checkout Configuration
VITE_CHECKOUT_TAX_RATE=0.0825

# Square Configuration (Optional - for frontend initialization)
VITE_SQUARE_LOCATION_ID=L...
```

### Edge Function Server (Supabase Dashboard)

Navigate to: Edge Functions → create-square-payment-link → Settings

```env
# Square API Configuration
SQUARE_ACCESS_TOKEN=sq_live_xxxx... or sq_sandbox_xxxx...
SQUARE_LOCATION_ID=Lxxxx...
SQUARE_ENVIRONMENT=production or sandbox
SQUARE_APPLICATION_ID=sq_xxxx...

# Database Configuration
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# Site Configuration
SITE_URL=https://detailgearofyakima.com
CHECKOUT_TAX_RATE=0.0825
```

---

## Security Measures

### 1. Input Validation
- All customer data trimmed and validated
- Email format validated
- Cart items verified for valid structure
- Totals recalculated server-side (never trust client)

### 2. Row Level Security (RLS)
```sql
-- pickup_orders can only be viewed by the system
-- process-order edge function uses SERVICE_ROLE_KEY for write access

-- coupon_codes is read-only for validation
-- Only backend can modify coupon usage

-- customer_stats updated via edge function only
-- Users cannot directly modify their stats
```

### 3. API Token Security
- SUPABASE_ANON_KEY: Limited read access (used by frontend)
- SUPABASE_SERVICE_ROLE_KEY: Full access (used by edge functions)
- SQUARE_ACCESS_TOKEN: Stored server-side only (never exposed to client)

### 4. Payment Flow Security
- Square handles all payment processing
- No credit card data touches your servers
- Redirect back via Square's secure webhook mechanism
- Order status verified before updating database

### 5. CORS Protection
All edge functions set CORS headers:
```typescript
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
```

---

## Database Schema

### pickup_orders
```sql
CREATE TABLE pickup_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  pickup_time text NOT NULL,
  notes text DEFAULT '',
  line_items jsonb NOT NULL,          -- [{name, quantity, priceCents}]
  total_amount integer NOT NULL,      -- in cents
  status text DEFAULT 'pending',      -- 'pending', 'paid', 'fulfilled'
  coupon_code text,
  discount_amount integer DEFAULT 0,  -- coupon discount in cents
  square_payment_id text,             -- populated after Square payment
  square_order_id text,               -- populated after Square payment
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS enabled, accessible via service role key
-- Indexes on: customer_email, status, created_at
```

### coupon_codes
```sql
CREATE TABLE coupon_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,          -- e.g., "SAVE20"
  type text NOT NULL,                 -- 'fixed' or 'percentage'
  value numeric NOT NULL,             -- amount or percentage
  active boolean DEFAULT true,
  starts_at timestamptz,              -- when code becomes valid
  ends_at timestamptz,                -- when code expires
  max_uses integer,                   -- null = unlimited
  times_used integer DEFAULT 0,       -- incremented per use
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS enabled, read-only for authenticated users
-- Indexes on: code, active, ends_at
```

---

## Monitoring & Debugging

### Browser Console Logs
All logs prefixed with `[CHECKOUT]`:
```
[CHECKOUT] Starting payment process...
[CHECKOUT] Customer: {name, email}
[CHECKOUT] Items count: 3
[CHECKOUT] Stock validation passed, calling edge function...
[CHECKOUT] Response status: 200
[CHECKOUT] Redirecting to Square checkout...
```

### Edge Function Logs
All logs prefixed with `[PAYMENT]`:
```
[PAYMENT] Customer: John Doe (john@example.com)
[PAYMENT] Items: 3
[PAYMENT] Subtotal: 5999c ($59.99)
[PAYMENT] Tax: 495c ($4.95)
[PAYMENT] Total: 6494c ($64.94)
[PAYMENT] Pickup order created: uuid
[PAYMENT] Creating Square Payment Link...
[PAYMENT] Square Response: 200
[PAYMENT] Payment Link URL: https://connect.squareup.com/...
```

### Debugging Tools
```javascript
// In browser console (dev mode only)
paymentDebugger.checkEnvironment()     // Verify env vars
paymentDebugger.testEdgeFunction()     // Test connection
paymentDebugger.downloadLogs()         // Export debug logs
paymentDebugger.validateCartData()     // Validate cart
paymentDebugger.validateCustomerData() // Validate customer info
```

---

## Testing Checklist

- [ ] Form validation works (invalid emails rejected)
- [ ] Stock validation works (out of stock items blocked)
- [ ] Coupon validation works (expired/invalid coupons rejected)
- [ ] Tax calculation is correct
- [ ] Discount calculation is correct
- [ ] Edge function receives request correctly
- [ ] Pickup order created in database
- [ ] Square payment link generated
- [ ] Redirect to Square checkout works
- [ ] Can complete payment on Square
- [ ] Redirected back to /order/complete
- [ ] Order completion page displays correctly
- [ ] Order appears in database with 'paid' status
- [ ] Customer stats updated (lifetime_spend, total_orders)
- [ ] Cart cleared after successful payment
- [ ] Error handling works for all failure scenarios

---

## Production Deployment Checklist

- [ ] SQUARE_ENVIRONMENT set to "production"
- [ ] SQUARE_ACCESS_TOKEN updated to production token
- [ ] SITE_URL set to production domain
- [ ] Error messages are user-friendly (no technical details)
- [ ] Logging is minimized (no sensitive data logged)
- [ ] All environment variables verified
- [ ] Database backups configured
- [ ] Monitor error rates
- [ ] Test payment with live Square account
- [ ] Verify receipt emails sent correctly
- [ ] Customer support process documented
