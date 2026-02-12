# Order Tracking, Lifetime Spend & Square Sync Implementation

## Overview

This implementation provides complete order tracking, customer spend analytics, and optional Square customer syncing without breaking checkout or requiring Square API calls to succeed.

## Architecture

### Core Principles
- **Orders created locally** in Supabase after successful checkout redirect
- **Spend tracking lives in Supabase** (system of record)
- **Square sync is best-effort** (fails silently, never blocks checkout)
- **Business discounts enforced** before checkout is initiated

### Key Flows

#### 1. Order Creation Flow
```
Checkout Success (Square Redirect)
    ↓
OrderCompletePage Mounted
    ↓
Calculate Totals (with business discounts)
    ↓
Create Order in Supabase
    ↓
Update Customer Stats (lifetime_spend)
    ↓
Optionally Sync Square Customer
    ↓
Clear Cart & Show Confirmation
```

#### 2. Discount Calculation Flow
```
Cart Items + Business Account
    ↓
Calculate Item Discounts (by category)
    ↓
Subtotal = Sum of original prices
Discount Total = Sum of discounts
Tax = 0 (currently)
Total = Subtotal - Discount Total
    ↓
Store in Order Record
```

## Database Schema

### Orders Table
```sql
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  business_account_id uuid REFERENCES business_accounts(id),

  -- Customer Info
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,

  -- Order Details
  fulfillment_type text DEFAULT 'pickup',
  pickup_time text NOT NULL,
  notes text,

  -- Pricing (in cents)
  subtotal integer NOT NULL,
  tax integer NOT NULL DEFAULT 0,
  discount_total integer NOT NULL DEFAULT 0,
  total_amount integer NOT NULL,

  -- Line Items (JSON array)
  line_items jsonb NOT NULL,

  -- Square Integration
  square_order_id text,
  square_payment_id text,

  -- Status
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'fulfilled')),

  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

### Customer Stats Table
```sql
CREATE TABLE customer_stats (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) UNIQUE,

  -- Analytics
  lifetime_spend numeric DEFAULT 0,
  total_orders integer DEFAULT 0,
  last_order_at timestamptz,

  -- Square Integration
  square_customer_id text UNIQUE,

  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

### RLS Policies

**Orders Table:**
- Users can view their own orders
- Admins can view all orders
- Users and admins can create orders
- Only owners and admins can update orders

**Customer Stats Table:**
- Users can view their own stats
- Admins can view all stats
- System can update on order creation

## Service Layer

### Order Tracking Service (`src/services/orderTracking.ts`)

#### Functions

**createOrder(orderData)**
- Creates a new order record
- Stores all cart items as JSON
- Calculates and stores subtotal, tax, discount_total, total
- Returns formatted Order object
- Never throws; returns null on error

**updateCustomerStats(userId, businessAccountId, totalAmount)**
- Updates or creates customer_stats record
- Increments total_orders count
- Adds to lifetime_spend
- Updates last_order_at timestamp
- Returns success boolean

**getUserOrders(userId, limit=50)**
- Retrieves user's order history
- Orders by creation date descending
- Returns array of Order objects

**getAllOrders(limit=100)**
- Admin-only view of all orders
- Returns array of Order objects

**updateOrderStatus(orderId, status)**
- Changes order status (pending, paid, fulfilled)
- Updates updated_at timestamp
- Returns success boolean

### Checkout Helper Service (`src/services/checkoutHelper.ts`)

**calculateCheckoutTotals(items, businessAccount)**
- Calculates subtotal, discountTotal, tax, total
- Applies business discounts for each item
- Returns CheckoutCalculation object

**formatLineItemsForCheckout(items)**
- Formats items for checkout API
- Converts prices to cents
- Includes catalog object IDs

### Square Sync Service (`src/services/squareSync.ts`)

**syncSquareCustomer(data)**
- Optional, non-blocking customer sync
- Calls create-square-customer edge function
- Returns Square customer ID or null
- Never fails checkout
- Always logs warnings, never throws

## Hooks

### useCustomerStats()

```typescript
const { stats, loading, error, refetch } = useCustomerStats();

// Returns:
// {
//   lifetimeSpend: number,
//   totalOrders: number,
//   lastOrderAt: string | null,
//   averageOrderValue: number
// }
```

- Auto-fetches user's stats on mount
- Refetch function for manual refresh
- Used in BusinessAccountPage

## UI Components

### OrderHistoryPage (`src/pages/account/OrderHistoryPage.tsx`)

- Displays user's order history
- Shows order ID, date, total, status
- Displays business discount applied per order
- Shows line item count
- Protected by authentication

### OrdersPage (Admin) (`src/pages/admin/OrdersPage.tsx`)

- Admin-only order management
- Filter by status (all, pending, paid, fulfilled)
- Analytics: total orders, revenue, business orders, total discounts
- Inline status updates
- Shows customer name and business flag
- Sortable line items preview

### OrderCompletePage (`src/pages/OrderCompletePage.tsx`)

**Enhanced with:**
- Order creation in Supabase
- Customer stats update
- Business discount calculation
- Optional Square customer sync
- Never blocks on Square API

## Admin Dashboard Integration

### Admin Routes
- `/admin/orders` - Order management page
- Shows all admin features described above

### Admin Navigation
- Added "Orders" link to admin sidebar

## Business User Experience

### Business Account Dashboard
- **Displays lifetime spend** from customer_stats
- **Shows total orders** count
- **Member since** year display
- **Quick action button** to view order history

### Order History View
- Authenticated business users can see their orders
- View discount amounts per order
- Track pickup times and order status

## Implementation Details

### Order Creation (OrderCompletePage.tsx)

```typescript
const { subtotal, discountTotal, tax, total } = calculateCheckoutTotals(
  items,
  businessAccount
);

await createOrder({
  userId: user.id,
  businessAccountId: businessAccount?.id,
  customerName: '',
  customerEmail: user.email,
  customerPhone: '',
  pickupTime: 'ASAP',
  lineItems: items,
  subtotal,
  tax,
  discountTotal,
  totalAmount: total,
});

await updateCustomerStats(user.id, businessAccount?.id || null, total);
```

### Business Pricing Flow

1. **Cart** - Items added with retail unitPrice
2. **Checkout** - Discounts calculated on page before redirect
3. **Order** - Stored with original prices + discount amounts
4. **Confirmation** - Shows subtotal, discount, total
5. **History** - Can view discount per order

## Pricing Breakdown Display

### Cart Drawer
- Shows original price per item
- Calculates total discount
- Displays "Business pricing applied"

### Order History
- Displays discount amount
- Shows final price paid
- Green indicator for discounted orders

### Admin Dashboard
- Total discounts across all orders
- Business vs retail split
- Revenue after discounts

## Square Integration (Optional)

### Goals
- Create Square customer record when order placed
- Sync name, email, phone
- Link to order via customer ID
- Never block checkout on failure

### Implementation
- After order created locally
- Call `syncSquareCustomer()`
- Log result but don't fail
- If successful, update customer_stats.square_customer_id

### Edge Case Handling
- Square API down? ✓ Order still created
- Invalid Square credentials? ✓ Silently logged
- Network timeout? ✓ Checkout complete
- Square customer already exists? ✓ No error

## Failure Handling

### If Order Creation Fails
- User sees checkout success
- Order not in history
- Stats not updated
- Recommendation: Improve checkout UI notification

### If Stats Update Fails
- Order created successfully
- Stats not updated
- Can be recalculated from orders
- Admin can force recalculation

### If Square Sync Fails
- Order marked as paid locally
- Square customer not created
- Future Square integration still works
- Log warning for support team

## Security

### RLS Enforcement
- Users cannot access other users' orders
- Admins can see all orders
- Service functions respect auth.uid()

### Data Safety
- Order data immutable after creation
- Status changes tracked
- Timestamps immutable

### No PII Leaks
- Customer names stored as given in checkout
- Email used for contact only
- Phone optional, for order updates

## Migration

### Applied Migration
File: `20260207_add_order_tracking_fields.sql`

**Changes:**
- Added user_id to orders (nullable)
- Added business_account_id to orders (nullable)
- Added subtotal, tax, discount_total fields
- Created indexes for performance
- Updated RLS policies for proper access control

## Testing Checklist

- [ ] Order created on successful checkout
- [ ] Business discount applied to order
- [ ] Customer stats updated
- [ ] User can view their order history
- [ ] Admin can view all orders
- [ ] Admin can filter orders by status
- [ ] Admin can change order status
- [ ] Business user sees discount in order
- [ ] Retail user doesn't see discounts
- [ ] Square sync fails gracefully
- [ ] Order totals match cart totals
- [ ] Lifetime spend calculates correctly

## Future Enhancements

- PDF invoice generation
- Email receipts with order details
- Refund handling (reverse discount)
- Order notes for admins
- Export orders to accounting system
- Webhook integration with Square
- Order tracking email notifications
