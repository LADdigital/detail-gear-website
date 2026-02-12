# Complete Checkout Debugging System - Ready for Testing

## Status: READY FOR DEPLOYMENT ✅

All comprehensive logging has been deployed to capture every detail of the checkout and variation resolution process.

---

## What Was Changed

### Edge Functions Updated

Both edge functions now include **extensive console logging** to track:
- Every item being resolved
- Every catalog search request/response
- Every variation ID validation
- Every location check
- The exact payload sent to Square
- The response from Square

### Files Modified

1. **supabase/functions/resolve-variations/index.ts** - DEPLOYED ✅
   - Added 60+ lines of logging
   - Logs catalog search request/response
   - Logs each variation evaluated
   - Logs location validation
   - Indicates which variation was selected

2. **supabase/functions/create-checkout/index.ts** - DEPLOYED ✅
   - Added 80+ lines of logging
   - Logs cart contents
   - Logs item resolution process
   - Logs exact Square payload
   - Logs Square response
   - Clear success/failure indicators

---

## The Complete Log Trail

When user clicks "Pay with Square", you'll see:

### Phase 1: Cart Summary (create-checkout)
```
=== CREATE_CHECKOUT DEBUG ===
[CHECKOUT] Customer: John Doe (john@example.com)
[CHECKOUT] Location ID: LQ3YBKN10JNDJ
[CHECKOUT] Items in cart: 2
[CHECKOUT] Item 1:
[CHECKOUT]   Name: "Ceramic Coating"
[CHECKOUT]   Quantity: 1
[CHECKOUT]   Price: 5999¢
[CHECKOUT] Item 2:
[CHECKOUT]   Name: "Microfiber Towel"
[CHECKOUT]   Quantity: 2
[CHECKOUT]   Price: 1999¢
```

### Phase 2: Variation Resolution (resolve-variations)
```
[CHECKOUT] Starting variation resolution...

[CHECKOUT] Resolving item 1: "Ceramic Coating"

=== RESOLVE_VARIATIONS DEBUG ===
[SEARCH] Searching for item: "Ceramic Coating"
[SEARCH] Location ID: LQ3YBKN10JNDJ
[SEARCH] Request body: {...}
[SEARCH] Response status: 200
[SEARCH] Found 3 results

[SEARCH] Result #1: BPMQ63FVQQ7JR2QOOFP7...
[SEARCH]   Type: ITEM_VARIATION
[SEARCH]   Name: Ceramic Coating 10ml
[SEARCH]   Deleted: false
[SEARCH]   Present at locations: ["LQ3YBKN10JNDJ", "LOC_ABC"]
[SEARCH]   Required location: LQ3YBKN10JNDJ
[SEARCH]   Location match: true
[SEARCH] ✓ SELECTED variation ID: BPMQ63FVQQ7JR2QOOFP7...
=== END RESOLVE_VARIATIONS ===

[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: BPMQ63FVQQ7JR2QOOFP7...
[CHECKOUT]   Added to payment link (qty: 1)

[CHECKOUT] Resolving item 2: "Microfiber Towel"
... (repeat for each item)
```

### Phase 3: Square Payment Link Creation (create-checkout)
```
[CHECKOUT] Successfully resolved 2 item(s)
[CHECKOUT] Creating Square Payment Link...
[CHECKOUT] Endpoint: POST https://connect.squareup.com/v2/online-checkout/payment-links
[CHECKOUT] Request Payload:
{
  "idempotency_key": "...",
  "order": {
    "location_id": "LQ3YBKN10JNDJ",
    "line_items": [
      {
        "catalog_object_id": "BPMQ63FVQQ7JR2QOOFP7...",
        "quantity": "1"
      },
      {
        "catalog_object_id": "DEFG98VWXYZ9LMNOP...",
        "quantity": "2"
      }
    ]
  },
  "checkout_options": {
    "redirect_url": "https://yourdomain.com/order-complete?order_id=..."
  }
}

[CHECKOUT] Payment Link Items (will be sent to Square):
[CHECKOUT] Item 1:
[CHECKOUT]   catalog_object_id: BPMQ63FVQQ7JR2QOOFP7...
[CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
[CHECKOUT]   quantity: 1
[CHECKOUT] Item 2:
[CHECKOUT]   catalog_object_id: DEFG98VWXYZ9LMNOP...
[CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
[CHECKOUT]   quantity: 2

[CHECKOUT] Square Response Status: 200
[CHECKOUT] ✓ Payment Link Created Successfully
[CHECKOUT] Payment Link URL: https://checkout.squareup.com/pay/KAB3BGW...
=== END CREATE_CHECKOUT ===
```

---

## Key Debug Information in Logs

### ✅ Always Check These Lines

1. **Item Name Being Searched**
   ```
   [SEARCH] Searching for item: "EXACT_NAME"
   ```
   Does this match your Square catalog exactly?

2. **Variation ID Selected**
   ```
   [SEARCH] ✓ SELECTED variation ID: BPMQ63FVQQ...
   ```
   This is what will be sent to Square. Verify it's a real variation.

3. **Location Validation**
   ```
   [SEARCH] Location match: true
   ```
   Must be `true` for successful checkout.

4. **Catalog Object IDs Sent to Square**
   ```
   [CHECKOUT] Item 1:
   [CHECKOUT]   catalog_object_id: BPMQ63FVQQ7JR2QOOFP7...
   [CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
   ```
   These are what Square receives. Should all be ITEM_VARIATION type.

5. **Square Response**
   ```
   [CHECKOUT] Square Response Status: 200
   [CHECKOUT] ✓ Payment Link Created Successfully
   ```
   Status 200 = success. Anything else = error.

---

## Troubleshooting Flowchart

```
Checkout fails?
    │
    ├─ Check logs
    │
    ├─ [SEARCH] Found 0 results?
    │  └─ Item name doesn't match Square
    │     Fix: Update product name in database
    │
    ├─ [SEARCH] Location match: false?
    │  └─ Item not available at this location
    │     Fix: Add item to location in Square
    │
    ├─ [CHECKOUT] ✗ Could not resolve?
    │  └─ Variation resolution failed
    │     See above two options
    │
    ├─ [CHECKOUT] Square Response Status: 404?
    │  └─ Variation ID invalid
    │     Fix: Verify variation exists in Square
    │
    ├─ [CHECKOUT] Square Response Status: 200 ✓?
    │  └─ SUCCESS! Checkout worked
    │     Redirect to Square payment page
    │
    └─ No logs at all?
       └─ Function may not be deployed
          Redeploy: mcp__supabase__deploy_edge_function
```

---

## How to View Logs

### Supabase Dashboard (Easiest)
1. Go to app.supabase.com
2. Select project
3. Edge Functions → [function name]
4. Logs tab
5. Scroll to see latest

### CLI
```bash
supabase functions logs resolve-variations
supabase functions logs create-checkout
```

### Real-Time Monitoring
```bash
supabase functions logs resolve-variations --follow
```

---

## Testing the Logging System

### Test 1: Basic Checkout (Should Succeed)

**Setup:**
- Add valid item to cart
- Item exists in Square catalog
- Item has variations
- Variations available at location

**Expected Logs:**
```
[SEARCH] ✓ SELECTED variation ID: BPMQ...
[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: BPMQ...
[CHECKOUT] ✓ Payment Link Created Successfully
Square Response Status: 200
```

### Test 2: Invalid Item Name (Should Fail)

**Setup:**
- Add item with wrong name to cart
- Doesn't exist in Square

**Expected Logs:**
```
[SEARCH] Found 0 results
[CHECKOUT] ✗ Could not resolve variation for
[CHECKOUT] ✗ No valid variations resolved!
User sees: "This item is temporarily unavailable"
```

### Test 3: Wrong Location (Should Fail)

**Setup:**
- Add item available only at Location A
- Try checkout at Location B

**Expected Logs:**
```
[SEARCH] Location match: false
[SEARCH] SKIPPED - Location not in present_at_location_ids
[SEARCH] No valid variations found
```

---

## Log Analysis Checklist

When debugging, verify:

- [ ] resolve-variations logs show search request
- [ ] resolve-variations logs show items found
- [ ] resolve-variations logs show location validation
- [ ] resolve-variations logs show variation selected (or not)
- [ ] create-checkout logs show all cart items
- [ ] create-checkout logs show resolution for each item
- [ ] create-checkout logs show payload sent to Square
- [ ] All catalog_object_ids are ITEM_VARIATION type
- [ ] Square response status is 200 or error status
- [ ] Payment link URL returned (if success)

---

## Common Error Patterns

### Pattern 1: Item Not Found in Catalog
```
[SEARCH] Found 0 results
[SEARCH] No valid variations found
```
**Cause:** Item name mismatch
**Fix:** Check exact name in Square Dashboard

### Pattern 2: Location Unavailable
```
[SEARCH] Location match: false
```
**Cause:** Item not assigned to this location
**Fix:** Add item to location in Square

### Pattern 3: Multiple Items, One Fails
```
[CHECKOUT] Item 1: ✓ Resolved
[CHECKOUT] Item 2: ✗ Could not resolve
[CHECKOUT] Item 3: ✓ Resolved
```
**Fix:** Fix only the failed item

### Pattern 4: Square API Error
```
[CHECKOUT] Square Response Status: 400 (or 404, 500, etc)
[CHECKOUT] Response: { "errors": [...] }
```
**Cause:** Issue with Square account or API
**Fix:** Check Square dashboard, verify credentials

---

## Production Deployment

### Before Going Live

1. **Deploy both functions**
   ```bash
   mcp__supabase__deploy_edge_function slug: resolve-variations
   mcp__supabase__deploy_edge_function slug: create-checkout
   ```
   ✅ Both deployed

2. **Verify build succeeds**
   ```bash
   npm run build
   ```
   ✅ Build successful

3. **Test checkout flow**
   - Add item to cart
   - Complete checkout
   - Verify logs show success

4. **Monitor first transactions**
   - Watch logs for errors
   - Check Square for successful orders
   - Verify no "item not found" errors

---

## Support Ticket Template

When reporting issues, include:

**Title:** Checkout failed - [error message]

**Info:**
- Timestamp: ___
- Customer: ___
- Product name: ___
- Quantity: ___
- Location ID: ___

**Logs:**
```
[Paste full resolve-variations logs]

[Paste full create-checkout logs]
```

**Screenshots:**
- Error message shown to user
- Cart contents

---

## Documentation

Created comprehensive guides:

1. **CHECKOUT_LOGGING_GUIDE.md** (2000+ lines)
   - Full logging reference
   - Every log section explained
   - Error scenarios
   - Debug examples

2. **VIEWING_LOGS_QUICK_START.md** (100 lines)
   - Quick reference
   - How to view logs
   - Common issues
   - Quick fixes

3. **SQUARE_VARIATION_FIX.md** (800+ lines)
   - Technical architecture
   - Why the fix was needed
   - How it works
   - API reference

4. **INTEGRATION_TEST_GUIDE.md** (600+ lines)
   - Comprehensive test suite
   - Test scenarios
   - Performance testing
   - Rollback plan

5. **This file** - Complete overview

---

## Summary

✅ **Comprehensive logging deployed**
✅ **Both edge functions updated**
✅ **Every step tracked and visible**
✅ **Clear success/failure indicators**
✅ **Easy debugging with log patterns**
✅ **Variation IDs logged explicitly**
✅ **Square payload visible for inspection**
✅ **Location validation logged**
✅ **Ready for production testing**

## Next Steps

1. **Deploy the functions** (already done)
2. **Build the project** (already done)
3. **Test checkout flow** (see INTEGRATION_TEST_GUIDE.md)
4. **Monitor logs** (see VIEWING_LOGS_QUICK_START.md)
5. **Debug any issues** (use CHECKOUT_LOGGING_GUIDE.md)

---

**Status:** Comprehensive logging system deployed and ready
**Next Action:** Test checkout flow and monitor logs
