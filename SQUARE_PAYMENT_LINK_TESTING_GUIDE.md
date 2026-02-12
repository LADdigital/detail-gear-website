# Square Payment Link Fix - Testing Guide

## Overview

This guide walks you through testing the new custom line items checkout implementation.

---

## Test Scenarios

### Test 1: Basic Single Item Checkout

**Prerequisites:**
- Have a product available on the site
- Know the product name, variant (if any), and price

**Steps:**
1. Navigate to homepage
2. Add one product to cart (with a variant if available)
3. Click checkout/cart icon
4. Fill form:
   - Name: "John Doe"
   - Email: "test@example.com"
   - Phone: "(555) 123-4567"
   - Pickup Time: "ASAP"
   - Notes: (leave empty)
5. Click "Pay Now"

**Expected Results:**
- ✅ No errors displayed
- ✅ Redirected to Square checkout page
- ✅ Square checkout shows product name and price
- ✅ Edge function logs show:
  ```
  [CHECKOUT] Building custom line items for Square Payment Link...
  [CHECKOUT] ✓ Added item: "Product Name - Variant" (qty: 1, price: 3249¢)
  ```

---

### Test 2: Multiple Items with Different Quantities

**Prerequisites:**
- Have multiple products available

**Steps:**
1. Add 3 different products to cart with varying quantities:
   - Product A: qty 1
   - Product B: qty 2
   - Product C: qty 3
2. Go to checkout
3. Fill form fields
4. Click "Pay Now"

**Expected Results:**
- ✅ All 3 items in Square checkout
- ✅ Quantities correct for each item
- ✅ Prices calculated correctly (price × qty)
- ✅ Edge function logs show all 3 items:
  ```
  [CHECKOUT] Item 1:
  [CHECKOUT]   Name: "Product A"
  [CHECKOUT]   Quantity: 1
  [CHECKOUT]   Price: 1234¢
  [CHECKOUT] Item 2:
  [CHECKOUT]   Name: "Product B"
  [CHECKOUT]   Quantity: 2
  [CHECKOUT]   Price: 5678¢
  [CHECKOUT] Item 3:
  [CHECKOUT]   Name: "Product C"
  [CHECKOUT]   Quantity: 3
  [CHECKOUT]   Price: 9012¢
  ```

---

### Test 3: Variant Handling

**Prerequisites:**
- Have a product with variants (size, color, etc.)

**Steps:**
1. Add same product with different variants:
   - Product X - Size Small: qty 1
   - Product X - Size Large: qty 1
2. Go to checkout
3. Fill form
4. Click "Pay Now"

**Expected Results:**
- ✅ Both variants listed as separate line items
- ✅ Names include variant info: "Product X - Size Small", "Product X - Size Large"
- ✅ Square checkout shows both items
- ✅ Each variant has correct price

**Edge Function Logs:**
```
[CHECKOUT] ✓ Added item: "Product X - Size Small" (qty: 1, price: 2500¢)
[CHECKOUT] ✓ Added item: "Product X - Size Large" (qty: 1, price: 2500¢)
```

---

### Test 4: Empty Cart Error

**Steps:**
1. Don't add any products to cart
2. Try to access checkout page directly: `/checkout`
3. Or clear cart and click checkout

**Expected Results:**
- ✅ See message "Your cart is empty"
- ✅ Button to "Continue Shopping"
- ✅ No error submitting (can't submit empty cart)

---

### Test 5: Form Validation

**Steps:**
1. Add product to cart
2. Go to checkout
3. Try submitting with missing fields:

**Test 5a: Missing Name**
- Leave Name empty, fill others
- Click "Pay Now"
- Expected: "Please enter your name" error

**Test 5b: Missing Email**
- Leave Email empty, fill others
- Click "Pay Now"
- Expected: "Please enter your email" error

**Test 5c: Invalid Email**
- Email: "invalid-email"
- Click "Pay Now"
- Expected: "Please enter a valid email address" error

**Test 5d: Missing Phone**
- Leave Phone empty, fill others
- Click "Pay Now"
- Expected: "Please enter your phone number" error

**Test 5e: All Valid**
- Fill all fields correctly
- Click "Pay Now"
- Expected: Redirects to Square

---

### Test 6: Payment Completion Flow

**Steps:**
1. Add product to cart
2. Go to checkout and fill form
3. Click "Pay Now"
4. On Square checkout page, complete payment using:
   - Card: 4242 4242 4242 4242
   - Exp: Any future date (e.g., 12/28)
   - CVC: Any 3 digits (e.g., 123)
5. Click "Pay"

**Expected Results:**
- ✅ Payment processes
- ✅ Redirected to `/order/complete` page
- ✅ Success message displayed
- ✅ Order appears in database (`pickup_orders` table)
- ✅ Order status is "pending"
- ✅ Customer info saved correctly

**Database Check:**
- Query `pickup_orders` table
- Verify latest order has:
  - `customer_name`: "John Doe" (or whatever you entered)
  - `customer_email`: Test email
  - `customer_phone`: Test phone
  - `line_items`: Array with product info
  - `total_amount`: Correct total in cents
  - `status`: "pending"

---

### Test 7: Invalid/Declined Card

**Steps:**
1. Add product to cart
2. Go to checkout and fill form
3. Click "Pay Now"
4. On Square checkout, use declined card:
   - Card: 4000 0000 0000 0002
   - Exp: Any future date
   - CVC: Any 3 digits
5. Click "Pay"

**Expected Results:**
- ✅ Square shows error "Card declined"
- ✅ Can go back and try different payment method
- ✅ No order created in database

---

### Test 8: Browser Console Checks

**During Checkout Form:**
1. Open browser DevTools (F12) → Console tab
2. Fill checkout form
3. Click "Pay Now"
4. Watch console

**Expected:**
- ✅ No red errors
- ✅ No "catalog" warnings
- ✅ No "resolveVariationId" messages
- ✅ No API 404s for "resolve-variations"

---

### Test 9: Edge Function Logs Check

**Prerequisites:** Access to Supabase dashboard

**Steps:**
1. Go to Supabase Dashboard → Edge Functions → create-checkout
2. Perform checkout (Test 1)
3. Look at recent function invocations

**Expected Logs:**
```
=== CREATE_CHECKOUT DEBUG ===
[CHECKOUT] Customer: John Doe (john@example.com)
[CHECKOUT] Location ID: LB683YNQ6E7Y3
[CHECKOUT] Items in cart: 1
[CHECKOUT] Item 1:
[CHECKOUT]   Name: "Product Name - Variant"
[CHECKOUT]   Quantity: 1
[CHECKOUT]   Price: 3249¢

[CHECKOUT] Building custom line items for Square Payment Link...
[CHECKOUT] ✓ Added item: "Product Name - Variant" (qty: 1, price: 3249¢)
[CHECKOUT] Successfully built 1 line item(s)
[CHECKOUT] Ready to create Square Payment Link

[CHECKOUT] Creating Square Payment Link...
[CHECKOUT] Endpoint: POST https://connect.squareup.com/v2/online-checkout/payment-links

[CHECKOUT] Payment Link Payload (sent to Square):
[CHECKOUT]   Idempotency Key: 550e8400-e29b-41d4-a716-446655440000
[CHECKOUT]   Location ID: LB683YNQ6E7Y3
[CHECKOUT]   Items: 1
[CHECKOUT]     Item 1: name="Product Name - Variant", qty=1, amount=3249¢
[CHECKOUT]   Redirect URL: https://detail-gear-retail-u-0brf.bolt.host/order/complete
[CHECKOUT]   Note: Using custom line items (no catalog_object_id)
[CHECKOUT]   Note: No fulfillment/pickup data sent to Square
[CHECKOUT]   Note: Fulfillment handled on Bolt side only

[CHECKOUT] Square Response Status: 201
[CHECKOUT] ✓ Payment Link Created Successfully
[CHECKOUT] Payment Link URL: https://checkout.square.site/pay/...
=== END CREATE_CHECKOUT ===
```

**Should NOT see:**
- ❌ "RESOLVE_VARIATIONS DEBUG"
- ❌ "Failed to resolve variation"
- ❌ "resolve-variations"
- ❌ "[SEARCH]" logs
- ❌ "catalog_object_id"

---

### Test 10: Idempotency Key Verification

**Why:** Square uses idempotency_key to prevent duplicate payments if request is retried

**Steps:**
1. Look at edge function logs for payment link creation
2. Note the idempotency key (should be UUID format)

**Example:**
```
[CHECKOUT] Idempotency Key: 550e8400-e29b-41d4-a716-446655440000
```

**Expected:**
- ✅ Each checkout attempt has a DIFFERENT UUID
- ✅ Format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
- ✅ Not empty or null

---

### Test 11: Pricing Accuracy

**Steps:**
1. Add product with known price (e.g., $32.49)
2. In cart, verify displayed price is $32.49
3. Go to checkout
4. Check Square checkout page

**Expected:**
- ✅ Square shows $32.49
- ✅ Edge function logs show 3249 cents
- ✅ No rounding errors
- ✅ Decimal to cents conversion correct

**Math Check:**
- $32.49 × 100 = 3249 cents ✓
- Edge logs: "price: 3249¢" ✓

---

### Test 12: Database Integrity

**Steps:**
1. Complete 3 test payments
2. Query the database

**Query:**
```sql
SELECT * FROM pickup_orders
ORDER BY created_at DESC
LIMIT 3;
```

**Expected:**
- ✅ 3 orders created
- ✅ All have `status: "pending"`
- ✅ `line_items` is JSON array with products
- ✅ `total_amount` is correct (in cents)
- ✅ `pickup_time` saved correctly
- ✅ `notes` saved (even if empty string)

**Example Row:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "customer_name": "John Doe",
  "customer_email": "john@example.com",
  "customer_phone": "(555) 123-4567",
  "pickup_time": "ASAP",
  "notes": "",
  "line_items": [
    {
      "name": "Product Name - Variant",
      "quantity": 1,
      "priceCents": 3249
    }
  ],
  "total_amount": 3249,
  "status": "pending",
  "created_at": "2024-01-15T14:30:00Z"
}
```

---

## Regression Tests

### ❌ These Should NO LONGER HAPPEN

1. **Catalog lookup failures:**
   - "Item not found in catalog"
   - "Item not available at this location"
   - "Could not resolve variation"

2. **Catalog-related errors:**
   - "Item temporarily unavailable"
   - "Variation ID mismatch"

3. **Catalog API calls:**
   - `resolve-variations` function invocations
   - Square Catalog Search API calls
   - "Failed to resolve variation" logs

---

## Performance Checks

### Speed Test
- Measure checkout to Square redirect time
- Should be <2 seconds (previously could be 5-10s with catalog lookups)

**Test:**
1. Measure time from clicking "Pay Now" to reaching Square checkout
2. Should be noticeably faster than before

---

## Error Handling Tests

### Test: Network Timeout
1. Throttle network to "Slow 4G" in DevTools
2. Attempt checkout
3. Expected: Might timeout or show "Unable to start payment. Please try again."

### Test: Invalid Location ID
1. Temporarily change SQUARE_LOCATION_ID env var
2. Attempt checkout
3. Expected: Square API error, shows "Unable to start payment"

### Test: Missing Square Token
1. Temporarily remove/invalidate SQUARE_ACCESS_TOKEN
2. Attempt checkout
3. Expected: "Square API credentials not configured" in edge function

---

## Smoke Test Checklist

Run this quick checklist before deploying:

- [ ] Add single product to cart
- [ ] Checkout and fill form
- [ ] Click "Pay Now"
- [ ] Redirects to Square (no error)
- [ ] Check edge function logs for custom line items
- [ ] Verify no "resolve-variations" or catalog messages
- [ ] Complete payment on Square
- [ ] Redirected to `/order/complete`
- [ ] Order in database with correct data
- [ ] Browser console has no errors
- [ ] Build: `npm run build` ✓

---

## Sign-Off

After running all tests above, checkout implementation is verified:

- ✅ Custom line items working
- ✅ No catalog resolution
- ✅ Proper error handling
- ✅ Database integration
- ✅ Square integration
- ✅ Payment flow complete
- ✅ Performance improved
- ✅ No regressions

**Ready for Production! 🚀**

---

## Support

If tests fail, check:
1. Edge function logs (Supabase Dashboard)
2. Browser console errors (F12)
3. Network tab (F12) for failed requests
4. Database connection to pickup_orders table
5. Square API status (https://status.square.com)

---

## Documentation

See full implementation details in:
- `SQUARE_PAYMENT_LINK_FIX_IMPLEMENTATION.md` - Technical details
- `SQUARE_PAYMENT_LINK_QUICK_START.md` - Quick reference
