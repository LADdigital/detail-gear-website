# Verification - Payment Link Fix

## Quick Verification Checklist

Use this checklist to verify the payment link fix is correctly implemented.

---

## Code Verification

### 1. Check create-checkout Edge Function

**Location:** `supabase/functions/create-checkout/index.ts`

**✅ Verify: SquareLineItem interface**
```typescript
// Should be:
interface SquareLineItem {
  name: string;
  quantity: string;
  base_price_money: {
    amount: number;
    currency: string;
  };
}

// NOT:
interface SquareLineItem {
  catalog_object_id: string;
  quantity: string;
}
```

**✅ Verify: No catalog resolution**
Search for these - should NOT exist:
```
resolveVariationId
resolve-variations
catalog_object_id: result.variationId
searchCatalogByName
VariationResolveResponse
```

**✅ Verify: Custom line items creation**
Should have:
```typescript
const paymentLinkItems: SquareLineItem[] = body.items.map((item) => ({
  name: item.name,
  quantity: String(item.quantity),
  base_price_money: {
    amount: item.priceCents,
    currency: "USD",
  },
}));
```

**✅ Verify: Correct logging**
Should see:
```
[CHECKOUT] Building custom line items for Square Payment Link...
[CHECKOUT] ✓ Added item: "..." (qty: X, price: XXXc)
[CHECKOUT] Using custom line items (no catalog_object_id)
```

---

### 2. Check CheckoutPage Component

**Location:** `src/pages/CheckoutPage.tsx`

**✅ Verify: No catalogObjectId in payload**
Around line 113-118, should be:
```typescript
items: items.map((item) => ({
  name: item.variantName ? `${item.name} - ${item.variantName}` : item.name,
  quantity: item.quantity,
  priceCents: Math.round(item.unitPrice * 100),
})),
```

NOT:
```typescript
items: items.map((item) => ({
  name: item.variantName ? `${item.name} - ${item.variantName}` : item.name,
  quantity: item.quantity,
  priceCents: Math.round(item.unitPrice * 100),
  catalogObjectId: item.itemId,  // ❌ Should not be here
})),
```

---

### 3. Verify Build Success

**Command:**
```bash
npm run build
```

**Expected Output:**
```
✓ 1605 modules transformed
✓ built in ~7s
(no errors)
```

**✅ Build should pass with NO errors**

---

## Runtime Verification

### 1. Test Checkout

**Steps:**
1. Add product to cart
2. Go to `/checkout`
3. Fill form (name, email, phone)
4. Click "Pay Now"

**Expected:**
- ✅ No JavaScript errors
- ✅ Redirects to Square checkout
- ✅ Product shows with correct price

---

### 2. Check Browser Console

**While on checkout page:**

**Should NOT see:**
- ❌ `resolveVariationId is not defined`
- ❌ `catalog` errors
- ❌ 404 for `resolve-variations`
- ❌ Red error messages

**Should see:**
- ✅ Network requests to `/functions/v1/create-checkout`
- ✅ Redirect to `checkout.square.site`

---

### 3. Check Edge Function Logs

**In Supabase Dashboard:**
1. Go to Edge Functions
2. Click `create-checkout`
3. Look at recent invocations

**Should see:**
```
[CHECKOUT] Building custom line items for Square Payment Link...
[CHECKOUT] ✓ Added item: "Product Name" (qty: 1, price: 3249¢)
[CHECKOUT] Successfully built 1 line item(s)
[CHECKOUT] Creating Square Payment Link...
[CHECKOUT] Payment Link Payload (sent to Square):
[CHECKOUT]   Items: 1
[CHECKOUT]     Item 1: name="Product Name", qty=1, amount=3249¢
[CHECKOUT]   Note: Using custom line items (no catalog_object_id)
[CHECKOUT] ✓ Payment Link Created Successfully
```

**Should NOT see:**
- ❌ `RESOLVE_VARIATIONS`
- ❌ `[SEARCH]` messages
- ❌ `resolve-variations` function calls
- ❌ `Failed to resolve variation`

---

### 4. Verify Redirect URL

**In edge function logs, look for:**
```
[CHECKOUT] Redirect URL: https://detail-gear-retail-u-0brf.bolt.host/order/complete
```

**Should be:**
- ✅ `/order/complete` (not `/order-complete?order_id=...`)
- ✅ Matches your site URL

---

### 5. Test Payment Completion

**Using test card:**
1. Card: `4242 4242 4242 4242`
2. Exp: Any future date
3. CVC: Any 3 digits

**Expected:**
- ✅ Payment processes
- ✅ Redirected to `/order/complete`
- ✅ Order appears in `pickup_orders` table
- ✅ Order has status: `"pending"`

---

## Database Verification

### Check pickup_orders Table

**Query:**
```sql
SELECT * FROM pickup_orders ORDER BY created_at DESC LIMIT 1;
```

**Should contain:**
- ✅ `customer_name` - Your test name
- ✅ `customer_email` - Your test email
- ✅ `customer_phone` - Your test phone
- ✅ `line_items` - JSON array with product info
- ✅ `total_amount` - Total in cents
- ✅ `status` - "pending"

**Example:**
```json
{
  "line_items": [
    {
      "name": "Product Name - Variant",
      "quantity": 1,
      "priceCents": 3249
    }
  ],
  "total_amount": 3249,
  "status": "pending"
}
```

---

## No Regressions Check

### ✅ These should STILL work

- [ ] Product search and filtering
- [ ] Product detail pages
- [ ] Category browsing
- [ ] Adding to cart
- [ ] Updating quantities
- [ ] Removing from cart
- [ ] Viewing cart
- [ ] Pickup time selection
- [ ] Notes field
- [ ] All form validation

---

## Performance Check

**Measure checkout to Square redirect time:**

1. Open DevTools → Network tab
2. Do complete checkout
3. Measure time from "Pay Now" click to Square page load

**Expected:**
- ✅ < 2 seconds (typically 1-1.5s)
- ✅ Noticeably faster than before (was 5-10s)
- ✅ Only ONE POST to `create-checkout` function

**Network should show:**
```
POST /functions/v1/create-checkout → 200 OK
  Response: { checkoutUrl: "https://checkout.square.site/..." }
```

---

## Final Verification Steps

### ✅ Step 1: Code Review
- [ ] `create-checkout/index.ts` has custom line items
- [ ] No `resolveVariationId` function
- [ ] No `catalog_object_id` in code (except in log comment)
- [ ] `CheckoutPage.tsx` doesn't send `catalogObjectId`

### ✅ Step 2: Build Check
- [ ] `npm run build` succeeds
- [ ] No TypeScript errors
- [ ] No warnings

### ✅ Step 3: Runtime Test
- [ ] Checkout form fills and submits
- [ ] Edge function logs show custom line items
- [ ] Redirects to Square
- [ ] No JavaScript errors

### ✅ Step 4: Database Check
- [ ] Order created in `pickup_orders`
- [ ] All data saved correctly
- [ ] Status is "pending"

### ✅ Step 5: No Regressions
- [ ] Shop pages still work
- [ ] Product pages still work
- [ ] Cart still works
- [ ] All features functional

---

## If Something's Wrong

### Issue: Build fails

**Solution:**
```bash
npm run build
# Check output for errors
# Fix TypeScript errors
# Rebuild
```

### Issue: Checkout shows error

**Check:**
1. Browser console (F12) for JavaScript errors
2. Edge function logs for `[CHECKOUT]` output
3. Network tab for failed requests
4. Square API status (status.square.com)

### Issue: Redirects to Square but payment fails

**Check:**
1. Test card is valid: `4242 4242 4242 4242`
2. Expiry is future date
3. Location ID in logs matches: `LB683YNQ6E7Y3`
4. Total amount is positive

### Issue: Order not in database

**Check:**
1. Database connection working
2. `pickup_orders` table exists
3. Edge function logs show "Order saved"
4. Check if error occurred before save

---

## Success Criteria

All of these must be true:

- ✅ Build passes with no errors
- ✅ No `catalog_object_id` in payment link payload
- ✅ Custom line items sent to Square
- ✅ Checkout works end-to-end
- ✅ Order saved to database
- ✅ Edge function logs show custom line items
- ✅ No "resolve-variations" calls
- ✅ Faster checkout (< 2s)
- ✅ No regressions in other features
- ✅ Production ready

---

## Sign-Off

When all verification steps pass, implementation is ready for production deployment.

**Verified by:** _______________
**Date:** _______________
**Status:** ☐ READY ☐ NEEDS WORK

---

## Support

See documentation:
- `PAYMENT_LINK_FIX_SUMMARY.md` - Overview
- `SQUARE_PAYMENT_LINK_FIX_IMPLEMENTATION.md` - Technical details
- `SQUARE_PAYMENT_LINK_TESTING_GUIDE.md` - Full testing procedures
- `SQUARE_PAYMENT_LINK_QUICK_START.md` - Quick reference
