# Checkout Flow Diagram

## Complete User Journey

```
┌─────────────────────────────────────────────────────────────────┐
│                         HOME PAGE                               │
│                    View Featured Products                        │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                           User browses
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│                       SHOP / CATEGORY PAGE                       │
│                 View products with filters                       │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                      Click on product
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│                      PRODUCT DETAIL PAGE                         │
│         View images, description, variants, pricing              │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                      Click "Add to Cart"
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│              Item added to cart (context + localStorage)         │
│                  Cart icon shows count                           │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                  (User may add more items)
                                ↓
                      Click cart icon
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│                      CART DRAWER (NEW)                           │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Your Cart                                           [X]  │    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │                                                         │    │
│  │  [IMG] Product Name - Variant           [qty]         │    │
│  │  $19.99              [−] 2 [+]  [trash]               │    │
│  │                                                         │    │
│  │  [IMG] Product Name - Variant           [qty]         │    │
│  │  $29.99              [−] 1 [+]  [trash]               │    │
│  │                                                         │    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │ Subtotal:                              $69.97          │    │
│  │ ┌─────────────────────────────────────────────────────┐│    │
│  │ │ Checkout Button                                    ││    │
│  │ └─────────────────────────────────────────────────────┘│    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                      Click "Checkout"
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│                    CHECKOUT PAGE (NEW)                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ CHECKOUT                                                │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │                                                          │   │
│  │ ┌─────────────────────────────┐  ┌─────────────────────┐│   │
│  │ │ PICKUP DETAILS              │  │ ORDER SUMMARY       ││   │
│  │ ├─────────────────────────────┤  ├─────────────────────┤│   │
│  │ │                             │  │ [IMG] Product 1     ││   │
│  │ │ Full Name *                 │  │ $19.99 × 2 = $39.98 ││   │
│  │ │ [_____________________]     │  │ [−] [2] [+] [trash] ││   │
│  │ │                             │  │                     ││   │
│  │ │ Email *                     │  │ [IMG] Product 2     ││   │
│  │ │ [_____________________]     │  │ $29.99 × 1 = $29.99 ││   │
│  │ │                             │  │ [−] [1] [+] [trash] ││   │
│  │ │ Phone Number *              │  ├─────────────────────┤│   │
│  │ │ [_____________________]     │  │ Subtotal: $69.97    ││   │
│  │ │                             │  │                     ││   │
│  │ │ Preferred Pickup Time *     │  │ Total: $69.97       ││   │
│  │ │ [ASAP              ▼]       │  │ (sticky on desktop) ││   │
│  │ │                             │  └─────────────────────┘│   │
│  │ │ Order Notes (Optional)      │                        │   │
│  │ │ [_____________________]     │                        │   │
│  │ │ [_____________________]     │                        │   │
│  │ │                             │                        │   │
│  │ │ ┌─────────────────────────┐ │                        │   │
│  │ │ │ Pay Now Button          │ │                        │   │
│  │ │ └─────────────────────────┘ │                        │   │
│  │ └─────────────────────────────┘                        │   │
│  │                                                          │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                      Click "Pay Now"
                                ↓
       ┌────────────────────────────────────────────┐
       │ Validation:                                │
       │ - Name: ✓ (not empty)                      │
       │ - Email: ✓ (valid format)                  │
       │ - Phone: ✓ (not empty)                     │
       │ - Pickup Time: ✓ (selected)                │
       │ - Cart: ✓ (has items)                      │
       └────────────────────────────────────────────┘
                                ↓
       ┌────────────────────────────────────────────┐
       │ Frontend calls:                            │
       │ POST /functions/v1/                        │
       │     create-square-payment-link             │
       │                                            │
       │ Sends:                                     │
       │ - items: [...]                             │
       │ - customerName: "John Doe"                 │
       │ - customerEmail: "john@..."                │
       │ - customerPhone: "(509)..."                │
       │ - pickupTime: "ASAP"                       │
       │ - notes: "..."                             │
       └────────────────────────────────────────────┘
                                ↓
       ┌────────────────────────────────────────────┐
       │ Edge Function:                             │
       │ create-square-payment-link                 │
       │                                            │
       │ 1. Save pickup_order to DB                 │
       │ 2. Resolve variation IDs                   │
       │ 3. Call Square API                         │
       │ 4. Return payment link URL                 │
       │                                            │
       │ ⚠️  Square receives:                       │
       │ - line_items (catalog IDs + qty)           │
       │ - location_id                              │
       │ - redirect_url                             │
       │                                            │
       │ ❌  Square does NOT receive:               │
       │ - Customer name/email/phone                │
       │ - Pickup time                              │
       │ - Order notes                              │
       │ - Fulfillment details                      │
       └────────────────────────────────────────────┘
                                ↓
                    Frontend receives checkoutUrl
                                ↓
            window.location.href = checkoutUrl
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│                    SQUARE CHECKOUT PAGE                          │
│              (Square handles payment processing)                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Square Payment Checkout                                 │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │                                                          │   │
│  │ Order Summary:                                           │   │
│  │  Product 1 × 2                              $39.98      │   │
│  │  Product 2 × 1                              $29.99      │   │
│  │                                    Total:    $69.97      │   │
│  │                                                          │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │                                                          │   │
│  │ Payment Information:                                    │   │
│  │ Card Number: [4111 1111 1111 1111         ]            │   │
│  │ Expiry: [MM/YY]  CVC: [123]                           │   │
│  │ Cardholder Name: [_____________________]               │   │
│  │ Billing Address: [_____________________]               │   │
│  │                                                          │   │
│  │ ┌──────────────────────────────────────────┐            │   │
│  │ │ Complete Payment                         │            │   │
│  │ └──────────────────────────────────────────┘            │   │
│  │                                                          │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                                ↓
                    User enters payment info
                                ↓
                  Click "Complete Payment"
                                ↓
                    Square processes payment
                                ↓
       ┌────────────────────────────────────────────┐
       │ Payment Status:                            │
       │ ✓ Payment successful                       │
       │ ✓ Card charged                             │
       │ ✓ Transaction ID: xyz123                   │
       │                                            │
       │ Square redirects:                          │
       │ GET /order-confirmation?order_id=abc-123  │
       └────────────────────────────────────────────┘
                                ↓
┌─────────────────────────────────────────────────────────────────┐
│               ORDER CONFIRMATION PAGE (NEW)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                                                          │   │
│  │                      ✓ ✓ ✓                              │   │
│  │                                                          │   │
│  │              PAYMENT SUCCESSFUL                         │   │
│  │                                                          │   │
│  │  Thank you for your order!                              │   │
│  │  We've received your payment and are preparing          │   │
│  │  your items.                                            │   │
│  │                                                          │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ WHAT HAPPENS NEXT                                       │   │
│  │                                                          │   │
│  │ ① Orders are typically ready within                    │   │
│  │    30 minutes to 1 hour                                 │   │
│  │                                                          │   │
│  │ ② You'll receive an email confirmation shortly         │   │
│  │                                                          │   │
│  │ ③ We'll send you another notification when your        │   │
│  │    order is ready for pickup                            │   │
│  │                                                          │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ ORDER DETAILS                                           │   │
│  │                                                          │   │
│  │ Name: John Doe                                          │   │
│  │ Email: john@example.com                                 │   │
│  │ Phone: (509) 123-4567                                   │   │
│  │ Pickup Time: ASAP                                       │   │
│  │                                                          │   │
│  │ Items:                                                  │   │
│  │  - Product 1 × 2                              $39.98   │   │
│  │  - Product 2 × 1                              $29.99   │   │
│  │                                                          │   │
│  │ TOTAL:                                       $69.97    │   │
│  │                                                          │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │ ┌──────────────────────────────────────────────────┐    │   │
│  │ │ Continue Shopping                               │    │   │
│  │ └──────────────────────────────────────────────────┘    │   │
│  │                                                          │   │
│  │ Questions? Contact us: support@example.com             │   │
│  │                                                          │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                                ↓
       ┌────────────────────────────────────────────┐
       │ Backend (process-order edge function):     │
       │                                            │
       │ 1. Authenticate user                       │
       │ 2. Get/create customer stats               │
       │ 3. Update lifetime_spend                   │
       │ 4. Update total_orders                     │
       │ 5. Insert order record                     │
       │ 6. Return confirmation                     │
       │                                            │
       │ Frontend:                                  │
       │ 1. Clear cart from context                 │
       │ 2. Clear localStorage                      │
       │ 3. Show confirmation details               │
       │ 4. Send confirmation email                 │
       └────────────────────────────────────────────┘
                                ↓
                    Order complete! ✓
```

---

## System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                   │
│                      (React + TypeScript)                           │
│                                                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Cart Icon  │  │ CartDrawer    │  │  Checkout    │             │
│  │              │→ │  (simplified) │→ │  Page (NEW)  │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│                                              │                     │
│                                              ↓                     │
│                    ┌────────────────────────────────┐              │
│                    │  Post to edge function         │              │
│                    │  create-square-payment-link    │              │
│                    └────────────────────────────────┘              │
│                            │                                       │
│                            ↓                                       │
│                    ┌────────────────────────────────┐              │
│                    │  Receive checkout URL          │              │
│                    │  Redirect to Square            │              │
│                    └────────────────────────────────┘              │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────────┐
│                      SQUARE SYSTEMS                                │
│                   (Payment Processing)                             │
│                                                                    │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │  Square Checkout API                                      │   │
│  │  - Receives: line items + quantities only                 │   │
│  │  - Does NOT receive: pickup details                       │   │
│  │  - Processes: Payment                                     │   │
│  │  - Returns: Payment confirmation                          │   │
│  │  - Redirects to: /order-confirmation?order_id=xyz        │   │
│  └────────────────────────────────────────────────────────────┘   │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────────┐
│                       BOLT SYSTEMS                                 │
│                  (Order Management)                                │
│                                                                    │
│  ┌──────────────────────────────────┐  ┌───────────────────────┐ │
│  │    Edge Functions                │  │   Database            │ │
│  │  (Serverless Functions)          │  │  (Supabase)           │ │
│  │                                  │  │                       │ │
│  │  create-square-                  │  │  pickup_orders        │ │
│  │  payment-link                    │→ │  - id                 │ │
│  │  - Create payment link           │  │  - customer_name      │ │
│  │  - Save pickup_order             │  │  - customer_email     │ │
│  │  - Return to frontend            │  │  - customer_phone     │ │
│  │                                  │  │  - pickup_time        │ │
│  │  process-order                   │→ │  - notes              │ │
│  │  - Update customer stats         │  │  - line_items        │ │
│  │  - Insert order record           │  │  - total_amount      │ │
│  │  - Return confirmation           │  │  - status            │ │
│  │                                  │  │  - created_at        │ │
│  │  resolve-variations              │  │                       │ │
│  │  - Map item names to variation   │  │ orders                │ │
│  │    IDs in Square catalog         │  │ - id                 │ │
│  │                                  │  │ - customer_id        │ │
│  └──────────────────────────────────┘  │ - items              │ │
│                                        │ - total_amount       │ │
│  ┌──────────────────────────────────┐  │ - created_at         │ │
│  │   Order Confirmation Page         │  └───────────────────────┘ │
│  │                                  │                             │
│  │  - Load order details            │                             │
│  │  - Call process-order            │                             │
│  │  - Show success message          │                             │
│  │  - Clear cart                    │                             │
│  │  - Send confirmation email       │                             │
│  │                                  │                             │
│  └──────────────────────────────────┘                             │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    DATA STORAGE & FLOW                              │
│                                                                     │
│  Frontend (React Context + localStorage)                           │
│  ├─ items: [{variationId, name, quantity, price, ...}]            │
│  ├─ subtotal: number                                               │
│  ├─ fulfillmentType: 'PICKUP'                                      │
│  └─ businessDiscounts: {...}                                       │
│                              ↓                                      │
│  POST to create-square-payment-link                                │
│  ├─ Sends: customerName, customerEmail, customerPhone             │
│  ├─ Sends: pickupTime, notes                                       │
│  ├─ Sends: items (name, quantity, priceCents)                      │
│  └─ ❌ Does NOT send: discount details                             │
│                              ↓                                      │
│  Supabase Database (pickup_orders table)                           │
│  ├─ customer_name                                                   │
│  ├─ customer_email                                                  │
│  ├─ customer_phone                                                  │
│  ├─ pickup_time                                                     │
│  ├─ notes                                                           │
│  ├─ line_items (JSONB): [{name, quantity, priceCents}]            │
│  ├─ total_amount (cents)                                            │
│  ├─ status: 'pending'                                               │
│  └─ created_at                                                      │
│                              ↓                                      │
│  Square API (Payment Link Creation)                                │
│  ├─ Receives: location_id, line_items (catalog IDs), redirect_url │
│  ├─ ❌ Does NOT receive: customer info, pickup details             │
│  └─ Returns: payment_link.url                                      │
│                              ↓                                      │
│  Post-Payment Processing                                           │
│  ├─ Update pickup_orders.status → 'ready'/'completed'             │
│  ├─ Create orders table record                                      │
│  ├─ Update customer_stats                                           │
│  └─ Send confirmation email                                        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Error Handling Flow

```
┌──────────────────────────────────────┐
│   User Submits Checkout Form         │
└──────────────────────────────────────┘
         ↓              ↓              ↓
         │              │              │
    Validation      Network          Backend
    Errors          Errors           Errors
         │              │              │
         ↓              ↓              ↓
   ┌─────────────┐  ┌─────────────┐  ┌──────────────┐
   │ Show error  │  │ Show error  │  │ Show error   │
   │ on form     │  │ inline      │  │ inline       │
   │ Disable     │  │ Keep cart   │  │ Keep cart    │
   │ submit      │  │ Retry btn   │  │ Retry btn    │
   │             │  │             │  │              │
   │ Examples:   │  │ Examples:   │  │ Examples:    │
   │ - Empty     │  │ - Network   │  │ - Variation  │
   │   field     │  │   timeout   │  │   not found  │
   │ - Invalid   │  │ - 500 error │  │ - Square     │
   │   email     │  │             │  │   api error  │
   │ - No items  │  │             │  │              │
   └─────────────┘  └─────────────┘  └──────────────┘
         ↓              ↓              ↓
         └──────────────┬──────────────┘
                        │
                User can:
                - Fix form
                - Retry
                - Continue browsing
                - Cart preserved
```

---

## State Management

```
Global State (CartContext)
│
├─ items: CartItem[]
│  └─ {itemId, variationId, name, variantName, unitPrice, quantity, imageUrl}
│
├─ subtotal: number (pre-discount)
│
├─ fulfillmentType: 'PICKUP'
│
├─ businessDiscounts: {
│   chemicals: number
│   tools: number
│   polishers: number
│  }
│
├─ clearCart()
├─ addItem()
├─ removeItem()
├─ updateQuantity()
├─ setFulfillmentType()
└─ setBusinessDiscounts()


Component State (CheckoutPage)
│
├─ customerName: string
├─ customerEmail: string
├─ customerPhone: string
├─ pickupTime: string (ASAP | 30_MIN | 1_HOUR | 2_HOURS)
├─ notes: string
├─ error: string | null
└─ submitting: boolean


Component State (OrderConfirmationPage)
│
├─ loading: boolean
├─ error: string | null
└─ orderDetails: OrderDetails | null
```

---

## Sequence Diagram

```
User              Frontend          Edge Function      Square          Database
  │                  │                    │               │               │
  ├─ Add items ─→ │ CartContext      │                │               │
  │  to cart        └─ (stored)       │                │               │
  │                                   │                │               │
  ├─ Click cart ──→ │ CartDrawer       │                │               │
  │                  │ (show items)    │                │               │
  │                                   │                │               │
  ├─ Click ────────→ │ Navigate to      │                │               │
  │ Checkout         │ /checkout        │                │               │
  │                  └─ CheckoutPage    │                │               │
  │                                   │                │               │
  ├─ Fill form ───→ │ State updates    │                │               │
  │                  │ (name, email,   │                │               │
  │                  │  phone, pickup,  │                │               │
  │                  │  notes)          │                │               │
  │                                   │                │               │
  ├─ Click ────────→ │ POST request     │                │               │
  │ Pay Now          │ (validation ✓) ─→ create-square- │               │
  │                  │                  │  payment-link │               │
  │                  │                  │                │               │
  │                  │                  ├─ Save order ──────────────→ │
  │                  │                  │  (insert)                   │
  │                  │                  │                ←─ order_id ─┘
  │                  │                  │                │               │
  │                  │                  ├─ Resolve      │               │
  │                  │                  │  variations    │               │
  │                  │                  │                │               │
  │                  │                  ├─ Call Square ────────────→ │
  │                  │                  │  API                       │
  │                  │                  │                ←─ payment_│
  │                  │                  │                  link_url─┘
  │                  │                  │                │               │
  │                  │ ←─ checkoutUrl ──┤                │               │
  │                  │                  │                │               │
  │ ←─ Redirect ──── │ window.location  │                │               │
  │ to Square        │ = checkoutUrl    │                │               │
  │                  │                  │                │               │
  ├─ Payment ──────────────────────────────────────────→ │ Process ───→ │
  │ info                                │                │ payment     │
  │                                      │                │               │
  ├─ Complete ─────────────────────────────────────────→ │ Charge      │
  │ payment                              │                │ card        │
  │                  ←─ 302 Redirect ────────────────────┤ to          │
  │ (to confirmation) redirect_url      │                │ order-conf? │
  │                  │                  │                │ order_id=xyz│
  │                                      │                │               │
  │ ┌────────────────┐                   │                │               │
  │ │ OrderConf Page │                   │                │               │
  │ │ loads          │                   │                │               │
  │ └────────────────┘                   │                │               │
  │                  │                   │                │               │
  │                  ├─ POST ────────────→ process-order  │               │
  │                  │ (get order ID)      (update stats) │               │
  │                  │                     │               │               │
  │                  │                     ├─ Update ────────────────→ │
  │                  │                     │  customer     │               │
  │                  │                     │  stats        │               │
  │                  │ ←─ order details ───┤               │               │
  │                  │                     │               │               │
  │ ←─ Show success ─┤ Display            │               │               │
  │ page             │ confirmation        │               │               │
  │                  │ + order details     │               │               │
  │                  │ + timeline          │               │               │
  │                  │ + continue shopping │               │               │
  │                  │ button              │               │               │
  │                  │                   │                │               │
  │ (Receives email confirmation)        │                │               │
  │                                      │                │               │
  └──────────────────────────────────────────────────────────────────────┘
```

---

## Component Structure

```
App
├── BrowserRouter
├── AuthProvider
├── CartProvider
├── ScrollToTop
└── Routes
    ├── /checkout → CheckoutPage
    │   ├── Left: PickupDetailsForm
    │   │   ├── NameInput
    │   │   ├── EmailInput
    │   │   ├── PhoneInput
    │   │   ├── PickupTimeSelect
    │   │   ├── NotesTextarea
    │   │   ├── ErrorBanner
    │   │   └── PayNowButton
    │   │
    │   └── Right: OrderSummary (sticky)
    │       ├── ItemsList
    │       │   ├── ItemCard
    │       │   │   ├── ItemImage
    │       │   │   ├── ItemName
    │       │   │   ├── ItemVariant
    │       │   │   ├── ItemPrice
    │       │   │   ├── QuantityControls
    │       │   │   │   ├── MinusButton
    │       │   │   │   ├── QtyDisplay
    │       │   │   │   ├── PlusButton
    │       │   │   │   └── RemoveButton
    │       │   │   └── LineTotal
    │       │   └── (repeats for each item)
    │       │
    │       └── PricingSummary
    │           ├── Subtotal
    │           ├── BusinessDiscount (if applicable)
    │           └── Total
    │
    ├── /order-confirmation → OrderConfirmationPage
    │   ├── SuccessHeader
    │   │   ├── CheckIcon
    │   │   ├── "Payment Successful" Title
    │   │   └── Thank you message
    │   │
    │   ├── TimelineSteps
    │   │   ├── Step1: "Ready in 30-60 mins"
    │   │   ├── Step2: "Email confirmation"
    │   │   └── Step3: "Pickup notification"
    │   │
    │   ├── OrderDetails (if loaded)
    │   │   ├── CustomerInfo
    │   │   ├── ItemsList
    │   │   └── Total
    │   │
    │   └── Footer
    │       ├── ContinueShoppingButton
    │       └── ContactEmail
    │
    └── (other existing routes...)
```

---

This comprehensive diagram shows the entire checkout flow, system architecture, data flow, and component structure for the redesigned checkout system.
