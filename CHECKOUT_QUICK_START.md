# Checkout Redesign - Quick Start Guide

## New Checkout Flow

```
Cart Drawer (items only)
    ↓ "Checkout" button
/checkout (Pickup Details + Order Summary)
    ↓ "Pay Now" button
Square Payment Link
    ↓ User pays
Square → /order-confirmation (Success Page)
    ↓ Automatic process-order call
Clear cart + Show confirmation
```

---

## What Changed

### CartDrawer (`src/components/layout/CartDrawer.tsx`)
- ❌ Removed: Form fields (name, email, phone, notes, pickup time)
- ❌ Removed: "Pay with Square" button
- ✅ Kept: Items, quantities, pricing
- ✅ Added: "Checkout" button → `/checkout`

### New Pages
- **CheckoutPage** (`/checkout`) - Form + Order summary
- **OrderConfirmationPage** (`/order-confirmation`) - Success page

### New Edge Function
- **create-square-payment-link** - Creates Square payment link WITHOUT fulfillment data

---

## Key Differences from Old Flow

| Aspect | Old | New |
|--------|-----|-----|
| Cart Form | In drawer | Moved to checkout page |
| Order Summary | In drawer | On checkout page, sticky |
| Square Data | Includes pickup info | Payment only |
| Redirect | `/order/complete` | `/order-confirmation` |
| Database | `pickup_orders` | `pickup_orders` (same) |

---

## File Locations

| File | Purpose |
|------|---------|
| `src/components/layout/CartDrawer.tsx` | Simplified cart (items only) |
| `src/pages/CheckoutPage.tsx` | Pickup form + order review |
| `src/pages/OrderConfirmationPage.tsx` | Success page |
| `supabase/functions/create-square-payment-link/index.ts` | Payment link creation |
| `src/App.tsx` | Routes for new pages |

---

## Testing the Flow

### 1. Add Item to Cart
```
Home → Shop → Click product → Add to cart
Cart icon shows count
```

### 2. Open Cart
```
Click cart icon
See items with prices
Quantity controls work
```

### 3. Checkout
```
Click "Checkout" button
Navigate to /checkout
See form + order summary
```

### 4. Fill Form
```
Enter: Name, Email, Phone
Choose: Pickup Time
Optional: Order Notes
Click "Pay Now"
```

### 5. Square Payment
```
Redirected to Square checkout
Enter payment info (test: 4111 1111 1111 1111)
Click Pay
```

### 6. Confirmation
```
Redirected to /order-confirmation
See success message
See order details
Click "Continue Shopping"
```

---

## Route Map

```
/checkout
  ↓
CheckoutPage component
  ├─ Left: Form (name, email, phone, pickup time, notes)
  ├─ Right: Order summary (sticky on desktop)
  └─ Button: "Pay Now"

/order-confirmation?order_id=xyz
  ↓
OrderConfirmationPage component
  ├─ Success message + checkmark
  ├─ Timeline steps
  ├─ Order details (if loaded)
  └─ Buttons: "Continue Shopping"
```

---

## Form Fields

**Required:**
- Full Name
- Email (validated)
- Phone Number
- Pickup Time (dropdown: ASAP, 30min, 1hr, 2hrs)

**Optional:**
- Order Notes

---

## Error Handling

### On Checkout Page
```
Empty cart
  → "Your cart is empty" message

Invalid email
  → "Please enter a valid email address"

Any validation error
  → Show inline message
  → Form preserved
  → "Pay Now" button disabled

Payment link creation fails
  → Error message shown
  → Cart remains intact
  → Can retry
```

### On Order Confirmation
```
No order_id in URL
  → Error message
  → Redirect to /shop after 2s

Order details fail to load
  → Still show success
  → "Continue Shopping" button works
```

---

## Important URLs

**Development:**
- Checkout: `http://localhost:5173/checkout`
- Confirmation: `http://localhost:5173/order-confirmation?order_id=test-123`

**Production:**
- Checkout: `https://yourdomain.com/checkout`
- Confirmation: `https://yourdomain.com/order-confirmation?order_id={id}`

---

## Edge Function Endpoint

**URL:** `https://your-supabase-project.supabase.co/functions/v1/create-square-payment-link`

**Method:** POST

**Headers:**
```
Authorization: Bearer {VITE_SUPABASE_ANON_KEY}
Content-Type: application/json
```

**Body:**
```json
{
  "items": [
    {
      "name": "Product - Variant",
      "quantity": 2,
      "priceCents": 1999
    }
  ],
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "(509) 123-4567",
  "pickupTime": "ASAP",
  "notes": "Special instructions"
}
```

**Response:**
```json
{
  "checkoutUrl": "https://checkout.square.com/..."
}
```

---

## Pickup Times

Stored in `create-square-payment-link` function:
```
ASAP      → As soon as possible
30_MIN    → In 30 minutes
1_HOUR    → In 1 hour
2_HOURS   → In 2 hours
```

Can be extended with more options in CheckoutPage.

---

## Order Summary (Right Column)

**Desktop (sticky):**
- Fixed position on right
- Stays visible while scrolling form
- Shows: items, qty controls, remove, total

**Mobile:**
- Below the form
- Full width
- Scrollable items list

---

## Cart Drawer (Left Side)

**No Changes to:**
- Item display
- Quantity +/- controls
- Remove button
- Stock checking
- Business discounts

**Simplified:**
- No form (moved to checkout)
- No pickup time selection
- Just "Checkout" button

---

## Styling Classes Used

**Buttons:**
- `btn-primary` - Brand red, full width

**Forms:**
- `rounded-lg` - 8px border radius
- `focus:ring-2 focus:ring-brand-red` - Red focus ring

**Grid:**
- `grid grid-cols-1 lg:grid-cols-3 gap-8` - Desktop 3-col, mobile 1-col
- `lg:col-span-2` / `lg:col-span-1` - Form/summary widths

**Colors:**
- Brand red: `#B22234`
- Brand navy: `#1B2A4A`
- Gray borders: `border-gray-300`

---

## What Square Does NOT Know

✅ Square only receives:
- Line items (catalog object IDs)
- Quantities and prices
- Location ID
- Redirect URL

❌ Square does NOT receive:
- Customer name
- Customer email/phone
- Pickup time
- Order notes
- Fulfillment method
- Any Bolt-specific data

This data is stored in Bolt's `pickup_orders` table instead.

---

## What Bolt Receives from Square

✅ Bolt receives:
- Payment confirmation
- Order ID (from Square)
- Payment status
- Customer can be matched via email/phone

Then Bolt:
- Updates `pickup_orders` status
- Sends email confirmation
- Tracks customer stats
- Manages fulfillment

---

## Database

### pickup_orders Table

**New Fields:**
```
id              UUID (primary key)
customer_name   Text
customer_email  Text
customer_phone  Text
pickup_time     Text (ASAP, 30_MIN, 1_HOUR, 2_HOURS)
notes           Text
line_items      JSONB (array of items)
total_amount    Integer (cents)
status          Text (pending, ready, completed)
created_at      Timestamp
```

**No changes needed** - Table already exists from old implementation.

---

## Browser Console

When testing, you'll see in console:
- GET requests to fetch products
- POST to create-square-payment-link
- Redirect to Square
- POST to process-order

All should complete without errors.

---

## Debugging Tips

### Check Cart State
```javascript
// In browser console on checkout page
useCart() // Check items, subtotal, etc.
```

### Check Form Values
```
Fill form → Open DevTools Network
POST create-square-payment-link → Preview
See exactly what was sent
```

### Check Edge Function Logs
```
Supabase Dashboard
  → Edge Functions
  → create-square-payment-link
  → Logs tab
```

### Test Square Credentials
- If payment link creation fails
- Check: SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID env vars
- Check Square dashboard: APIKeys section

---

## Success Indicators

✅ Everything working if:
- Cart drawer simplifies (no form)
- Checkout page loads at /checkout
- Form validation works
- "Pay Now" redirects to Square
- Payment completes
- Redirected to /order-confirmation
- Confirmation page shows success
- Cart is cleared

---

## Common Issues & Fixes

**Issue:** Cart drawer still shows form
- **Fix:** Hard refresh browser (Ctrl+F5)
- **Check:** Did CartDrawer.tsx get saved?

**Issue:** Checkout page is blank
- **Fix:** Check browser console for errors
- **Check:** Did CheckoutPage.tsx get deployed?

**Issue:** "Unable to start payment" error
- **Fix:** Check network tab for failed POST request
- **Fix:** Check edge function logs in Supabase
- **Fix:** Verify cart not empty

**Issue:** Redirected to Square but payment doesn't work
- **Fix:** Make sure you're using test card: 4111 1111 1111 1111
- **Fix:** Check Square dashboard API keys

**Issue:** Never redirected back after payment
- **Fix:** Check Square dashboard → event delivery
- **Fix:** Make sure redirect_url is correct
- **Fix:** Check SITE_URL env variable

---

## Deployment Checklist

- [x] CartDrawer.tsx modified
- [x] CheckoutPage.tsx created
- [x] OrderConfirmationPage.tsx created
- [x] create-square-payment-link edge function deployed
- [x] Routes added to App.tsx
- [x] Build passes (no errors)
- [ ] Tested with real Square account
- [ ] Email notifications configured
- [ ] Analytics tracking added (optional)
- [ ] Users notified of new flow (optional)

---

## Next Actions

1. **Test Locally**
   ```
   npm run dev
   Add item → Cart → Checkout → Square → Confirmation
   ```

2. **Test with Test Square Account**
   - Use test card: 4111 1111 1111 1111
   - Expiry: Any future date
   - CVC: Any 3 digits

3. **Monitor First Day**
   - Check edge function logs
   - Monitor error rates
   - Gather user feedback

4. **Deploy to Production**
   - Confidence check on staging
   - Deploy to production
   - Monitor error tracking

---

## Timeline

- Old flow: `CartDrawer` → `create-checkout` → Square → `OrderCompletePage`
- New flow: `CartDrawer` → `CheckoutPage` → `create-square-payment-link` → Square → `OrderConfirmationPage`

Same database, same Square integration, much better UX.

---

**Status:** ✅ Complete and ready for use
