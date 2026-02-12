# Square Payment Link Fix - Integration Test Guide

## Quick Start Test (5 minutes)

### Step 1: Verify Deployment
```bash
# Check both edge functions are deployed
curl https://your-supabase-url/functions/v1/resolve-variations \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"itemName": "Test Item", "locationId": "TEST_LOC"}'

# Should get response (error OK at this step, means function deployed)
```

### Step 2: Basic Checkout Test
1. Open browser console (F12)
2. Add any item to cart
3. Go to checkout
4. Fill in customer info
5. Click "Pay with Square"
6. **Expected:** Redirect to Square checkout (no errors in console)

### Step 3: Check Backend Logs
```bash
# View Supabase edge function logs
supabase functions list
supabase functions logs resolve-variations
supabase functions logs create-checkout
```

**Expected logs:**
- `resolve-variations`: Search executed, variation found
- `create-checkout`: Resolution successful, Payment Link created

---

## Comprehensive Test Suite

### Test A: Valid Item Checkout

**Setup:**
- Item exists in Square catalog
- Item has at least one variation
- Variation available at checkout location

**Steps:**
1. Add item to cart
2. Proceed to checkout
3. Fill customer info
4. Click "Pay with Square"

**Expected Result:**
- ✅ No console errors
- ✅ Redirected to Square Payment Link
- ✅ Can complete payment
- ✅ Order created in Supabase

**Log Check:**
```
resolve-variations: Searching for "Item Name"
resolve-variations: Found variation BPMQ...
resolve-variations: Verified location present
create-checkout: Resolved 1 item
create-checkout: Payment link created
```

---

### Test B: Item Not Found

**Setup:**
- Item name doesn't match Square catalog
- Or item deleted from Square

**Steps:**
1. Manually edit cart JSON in localStorage to use wrong name
2. Try checkout

**Expected Result:**
- ✅ Error message: "This item is temporarily unavailable"
- ✅ No payment attempt made
- ✅ Order NOT created
- ✅ User can go back and edit cart

**Log Check:**
```
resolve-variations: No matching variation found
resolve-variations: Returned 404
create-checkout: Item not available, skipped
```

---

### Test C: Location Not Available

**Setup:**
- Item exists
- Item has variations
- But variations NOT available at this location

**Steps:**
1. Add item to cart
2. Change Square location ID in environment
3. Try checkout

**Expected Result:**
- ✅ Error message: "This item is temporarily unavailable"
- ✅ Location validation failed
- ✅ No payment attempt

**Log Check:**
```
resolve-variations: Location LOC123 not in present_at_location_ids
resolve-variations: Returned 404
```

---

### Test D: Multiple Items, One Unavailable

**Setup:**
- Cart has 3 items
- Item 2 not available

**Steps:**
1. Add 3 items to cart
2. Remove item 2 from Square
3. Checkout

**Expected Result:**
- ⚠️ May succeed or fail depending on config:
  - **Option A:** Skip unavailable item, checkout with 2 items
  - **Option B:** Fail checkout entirely
- ✅ No 404 errors
- ✅ Clear error message if fail

**Log Check:**
```
create-checkout: Resolved item 1 -> BPMQ...
create-checkout: Item 2 not available, skipped (OR error shown)
create-checkout: Resolved item 3 -> BPMQ...
create-checkout: Creating link with 2 items
```

---

### Test E: Catalog Change During Checkout

**Setup:**
- Start checkout with item
- While on checkout page, modify item in Square

**Steps:**
1. Add item to cart
2. Go to checkout page (but don't pay yet)
3. Modify item name/variations in Square
4. Complete checkout

**Expected Result:**
- ✅ Uses CURRENT catalog state, not old state
- ✅ Either works with new config or shows unavailable error
- ✅ No stale ID errors

**Log Check:**
- Should show current item properties in logs

---

### Test F: Backend Direct API Test

**Testing create-checkout directly:**

```bash
curl -X POST https://your-supabase-url/functions/v1/create-checkout \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "name": "Ceramic Coating",
        "quantity": 1,
        "priceCents": 5999
      }
    ],
    "customerName": "Test User",
    "customerEmail": "test@example.com",
    "customerPhone": "+1234567890",
    "pickupTime": "2024-02-07T14:00:00Z",
    "notes": "Test order"
  }'
```

**Expected Response:**
```json
{
  "checkoutUrl": "https://checkout.squareup.com/pay/KAB3BGW..."
}
```

**If error:**
```json
{
  "error": "This item is temporarily unavailable"
}
```

---

### Test G: Testing resolve-variations Directly

```bash
curl -X POST https://your-supabase-url/functions/v1/resolve-variations \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "itemName": "Ceramic Coating",
    "locationId": "LQ3YBKN10JNDJ"
  }'
```

**Expected Response (Success):**
```json
{
  "variationId": "BPMQ63FVQQ7JR2QOOFP7ZFNP7..."
}
```

**Expected Response (Not Found):**
```json
{
  "error": "Item variation not found or unavailable at location"
}
```

---

## Performance Testing

### Checkout Speed

**Measure:**
1. Open Network tab (F12)
2. Add item and checkout
3. Measure time from checkout button click to redirect

**Expected:**
- ✅ < 5 seconds total
- ✅ resolve-variations: 200-500ms per item
- ✅ create-checkout: 300-800ms total

**Acceptable:**
- Slower if on slow connection
- Acceptable if consistent

---

## Error Scenario Testing

### Scenario 1: Square API Down

**Setup:**
- Temporarily disable Square API access

**Expected:**
- ✅ Error message to user
- ✅ Backend logs error details
- ✅ No infinite retry loop
- ✅ User can retry

---

### Scenario 2: Missing Environment Variables

**Setup:**
- Remove SQUARE_ACCESS_TOKEN temporarily

**Expected:**
- ✅ Error: "Square API credentials not configured"
- ✅ Status 503 (Service Unavailable)
- ✅ User sees clear error

---

### Scenario 3: Invalid Location ID

**Setup:**
- Use invalid SQUARE_LOCATION_ID

**Expected:**
- ✅ resolve-variations fails
- ✅ User sees "item unavailable"
- ✅ Admin sees error in logs

---

## Monitoring Checklist

After going live:

### Day 1
- [ ] Monitor checkout success rate
- [ ] Check error logs hourly
- [ ] Verify no "item not found" 404s
- [ ] Test with real items

### Week 1
- [ ] Aggregate checkout stats
- [ ] Review failure patterns
- [ ] Check latency metrics
- [ ] Verify inventory sync

### Ongoing
- [ ] Monitor error rates
- [ ] Track average checkout time
- [ ] Watch for Square API changes
- [ ] Update documentation as needed

---

## Rollback Plan

If issues occur:

### Quick Rollback (5 minutes)
1. Revert create-checkout function to previous version
2. Restart functions
3. Test checkout
4. Announce status

### Files to keep for rollback:
- Previous create-checkout code
- Previous checkoutHelper.ts
- Deployment history

---

## Success Criteria

✅ All tests passing
✅ No "item variation not found" errors
✅ Checkout succeeds for valid items
✅ Clear errors for unavailable items
✅ Logs show proper flow
✅ Performance acceptable (< 5 sec)
✅ No breaking changes to frontend
✅ No data integrity issues

---

## Support Scenarios

### User reports: "Can't checkout"

1. Check browser console for errors
2. Check network tab - which request failed?
3. Check backend logs for that request
4. Look for:
   - resolve-variations error?
   - create-checkout error?
   - Square API error?

### User reports: "Payment failed"

1. Confirm order wasn't created
2. Check if item is still available
3. Try checkout again
4. If persists, check Square account limits

### User reports: "Stuck on loading"

1. Check network tab - any pending requests?
2. Look for 504/timeout errors
3. May be Square Payment Link timeout
4. User can retry

---

## Testing Checklist

- [ ] Basic checkout test passes
- [ ] Item not found handled gracefully
- [ ] Location validation works
- [ ] Multiple items test passed
- [ ] Catalog changes handled
- [ ] Direct API tests work
- [ ] Error scenarios tested
- [ ] Logs reviewed
- [ ] Performance acceptable
- [ ] No console errors
- [ ] Backend logs clean
- [ ] Ready for production

---

**Status:** Test plan created and ready for execution
**Estimated time:** 30-60 minutes for full test suite
