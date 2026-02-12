# Square Payment Link Fix - Quick Start

## ✅ Implementation Complete

Square Payment Link creation has been fixed to use custom line items instead of catalog object ID resolution.

---

## What Changed

### Edge Function: `create-checkout/index.ts`
- ✅ Removed `resolveVariationId()` function (catalog resolution)
- ✅ Changed `SquareLineItem` interface to use custom fields:
  - `name` (item name)
  - `quantity` (string)
  - `base_price_money` (amount in cents + currency)
- ✅ Simplified line item creation (no catalog lookup)
- ✅ Updated logging to show custom line items

### Frontend: `CheckoutPage.tsx`
- ✅ Removed `catalogObjectId` from request payload
- ✅ Item request now only sends: name, quantity, priceCents

---

## Square Payment Link Format

```json
{
  "idempotency_key": "uuid-v4",
  "order": {
    "location_id": "LB683YNQ6E7Y3",
    "line_items": [
      {
        "name": "Product Name - Variant",
        "quantity": "1",
        "base_price_money": {
          "amount": 3249,
          "currency": "USD"
        }
      }
    ]
  },
  "checkout_options": {
    "redirect_url": "https://detail-gear-retail-u-0brf.bolt.host/order/complete"
  }
}
```

**Key Points:**
- No `catalog_object_id` needed
- Price is in cents (priceCents from cart)
- Redirects to `/order/complete` after payment
- Each cart item becomes one line item

---

## How It Works

```
User adds products to cart
    ↓
User fills checkout form (name, email, phone)
    ↓
User clicks "Pay"
    ↓
Frontend sends cart to create-checkout edge function
    ↓
Edge function:
  1. Saves order to database (pickup_orders)
  2. Builds custom line items (NO catalog lookup)
  3. Creates Square Payment Link
  4. Returns payment_link.url
    ↓
User redirected to Square checkout
    ↓
User completes payment on Square
    ↓
User redirected back to /order/complete
```

---

## Testing

### Quick Test
1. Add product to cart
2. Go to checkout
3. Fill form (name, email, phone, pickup time)
4. Click "Pay Now"
5. Should redirect to Square checkout (no errors)

### Check Logs
Look for `[CHECKOUT]` messages in edge function logs:
- Should show item names, quantities, prices
- Should NOT show "resolve-variations" or "catalog" messages
- Should show "Using custom line items (no catalog_object_id)"

### Expected Error Message (if fails)
```
"Unable to start payment. Please try again."
```

NOT:
```
"Item not available for checkout"
"Could not resolve variation"
(these catalog-based errors are gone)
```

---

## Benefits

✅ No catalog dependency - works with items not in Square catalog
✅ Faster - no catalog lookup API calls
✅ Simpler - less error handling
✅ More reliable - fewer failure points
✅ Better UX - consistent error messages

---

## Configuration

No configuration needed! Just deploy and go.

All needed values are already set:
- `SQUARE_LOCATION_ID`: LB683YNQ6E7Y3
- `SQUARE_ACCESS_TOKEN`: Configured
- `SQUARE_ENVIRONMENT`: production or sandbox
- Redirect URL: `/order/complete`

---

## If Something Goes Wrong

### Checkout shows error
1. Check browser console for error message
2. Look at edge function logs for `[CHECKOUT]` output
3. Verify customer fields are filled
4. Try again

### Payment link not created
1. Check edge function status
2. Verify Square API credentials
3. Check if Square API is down

### User not redirected after payment
1. Verify redirect URL in logs: should be `/order/complete`
2. Check browser console for errors
3. Make sure `/order/complete` page exists

---

## Files Changed

```
supabase/functions/create-checkout/index.ts
  - Removed catalog resolution
  - Added custom line items
  - Updated logging

src/pages/CheckoutPage.tsx
  - Removed catalogObjectId
```

## Build Status
```
✓ 1605 modules transformed
✓ built in 7.45s
✓ No errors
```

---

## Summary

Checkout now uses custom line items directly instead of relying on catalog object IDs. This makes it:
- **Faster** (no catalog lookups)
- **Simpler** (straightforward logic)
- **More Reliable** (fewer failure points)
- **More Flexible** (works with any items)

Ready for production use! 🚀

---

## Full Documentation

See `SQUARE_PAYMENT_LINK_FIX_IMPLEMENTATION.md` for detailed technical documentation.
