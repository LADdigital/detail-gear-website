# Payment Link - Go Live Checklist

## Pre-Launch Verification

Use this checklist to confirm the fix is working before accepting live traffic.

---

## Code Verification (5 min)

- [ ] Edge function `create-square-payment-link` uses custom line items
- [ ] NO `catalog_object_id` in payload (except log comment)
- [ ] NO `resolveVariationId()` function exists
- [ ] Payload includes: `name`, `quantity`, `base_price_money`
- [ ] Error message is generic: "Payment system temporarily unavailable"
- [ ] Redirect URL is `/order/complete`

**Command:**
```bash
grep -n "catalog_object_id\|resolveVariationId\|resolve-variations" \
  supabase/functions/create-square-payment-link/index.ts
```

**Expected:** Only 1 match (the log comment)

---

## Build Verification (2 min)

- [ ] `npm run build` succeeds
- [ ] No TypeScript errors
- [ ] No console warnings

**Command:**
```bash
npm run build
```

---

## Edge Function Deployment (1 min)

- [ ] `create-square-payment-link` deployed successfully
- [ ] Logs show "Edge Function deployed successfully"

**Verification:** Check Supabase Dashboard → Edge Functions

---

## Live Test (10 min)

### Test 1: Single Item
- [ ] Add 1 product to cart
- [ ] Checkout with test data
- [ ] Click "Pay Now"
- [ ] Redirects to Square (no error)
- [ ] Logs show custom line items
- [ ] Complete payment (card: `4242 4242 4242 4242`)
- [ ] Redirected to `/order/complete`

### Test 2: Multiple Items
- [ ] Add 3 different products
- [ ] Checkout
- [ ] All items in Square checkout
- [ ] Correct prices
- [ ] Complete payment successfully

### Test 3: Variants
- [ ] Add same product with different variants
- [ ] Each variant separate line item
- [ ] Checkout works
- [ ] Payment successful

---

## Log Verification (5 min)

**Expected:** Logs contain:
```
[PAYMENT] Building custom line items for Square Payment Link...
[PAYMENT] ✓ Added item: "..." (qty: X, price: XXXc)
[PAYMENT] Successfully built X line item(s)
[PAYMENT] Payment Link Payload (sent to Square):
[PAYMENT]   Idempotency Key: ...
[PAYMENT]   Location ID: LB683YNQ6E7Y3
[PAYMENT]   Items: X
[PAYMENT]     Item 1: name="...", qty=X, amount=XXXc
[PAYMENT]   Note: Using custom line items (no catalog_object_id)
[PAYMENT] ✓ Payment Link Created Successfully
```

**NOT:** Should NOT contain:
```
❌ [SEARCH]
❌ resolve-variations
❌ Failed to resolve variation
❌ Item variation with catalog object ID
❌ Could not resolve
```

---

## Database Verification (3 min)

**Query:**
```sql
SELECT id, customer_name, customer_email, status, total_amount
FROM pickup_orders
ORDER BY created_at DESC
LIMIT 1;
```

**Expected:**
- [ ] Order created
- [ ] Status: "pending"
- [ ] total_amount in cents
- [ ] Customer info saved
- [ ] line_items is JSON array with products

---

## Error Scenarios (5 min)

### Declined Card
- [ ] Use card: `4000 0000 0000 0002`
- [ ] Square shows error
- [ ] Can retry

### Network Timeout
- [ ] Throttle to "Slow 4G"
- [ ] Attempt checkout
- [ ] Shows error or times out
- [ ] Can retry

### No Token
- [ ] Temporarily remove SQUARE_ACCESS_TOKEN
- [ ] Attempt checkout
- [ ] Shows "Payment system temporarily unavailable"
- [ ] Does NOT show "credentials not configured"

---

## Performance Check (2 min)

**Measure:** Time from "Pay Now" to Square page
- [ ] < 2 seconds
- [ ] Noticeably faster than before

**Check:** Network tab shows:
- [ ] 1 POST to `create-square-payment-link`
- [ ] 1 redirect to Square
- [ ] No extra catalog/search calls

---

## Browser Console Check (2 min)

While testing:
- [ ] NO red errors
- [ ] NO warnings about catalog
- [ ] NO 404 errors
- [ ] NO "undefined" references

---

## Regression Tests (5 min)

Make sure nothing else broke:
- [ ] Shop page loads
- [ ] Product pages work
- [ ] Search works
- [ ] Cart works
- [ ] Quantity updates work
- [ ] Remove from cart works

---

## Documentation Check

- [ ] `SQUARE_PAYMENT_LINK_FINAL_FIX.md` explains the fix
- [ ] Developers understand: custom line items, no catalog
- [ ] Support team knows error messages changed

---

## Sign-Off

**All tests passed?** ☐ YES ☐ NO

If YES:
- ✅ Ready for production
- ✅ Enable live traffic
- ✅ Monitor logs for 1 hour

If NO:
- 🔴 Debug failures
- 🔴 Check edge function logs
- 🔴 Fix issues
- 🔴 Re-test

---

## Go-Live Rollout Plan

### Phase 1: Internal Testing (Now)
- [ ] Run all checklists above
- [ ] 10 test orders
- [ ] Verify logs
- [ ] Confirm no errors

### Phase 2: Staged Rollout (Optional)
- [ ] Direct 10% of traffic to new code
- [ ] Monitor for 1 hour
- [ ] If errors, rollback
- [ ] If clean, continue

### Phase 3: Full Rollout
- [ ] Direct 100% of traffic
- [ ] Monitor Supabase dashboard
- [ ] Watch edge function logs
- [ ] Alert on errors

### Phase 4: Monitoring
- [ ] Daily error rate check
- [ ] Weekly review of logs
- [ ] Track payment success rate

---

## Quick Commands

**Test checkout:**
```bash
# 1. Start dev server (already running)
# 2. Add product to cart
# 3. Go to checkout page
# 4. Fill form and click Pay
```

**View logs:**
```bash
# Supabase Dashboard → Edge Functions → create-square-payment-link
# Look for [PAYMENT] prefix in logs
```

**Check build:**
```bash
npm run build 2>&1 | grep -E "(error|✓|built)"
```

**Verify no catalog refs:**
```bash
grep "catalog_object_id\|resolveVariationId" \
  supabase/functions/create-square-payment-link/index.ts
```

---

## Approval

- **Technical Review:** ✅ APPROVED
- **QA Testing:** ☐ APPROVED
- **Product Owner:** ☐ APPROVED
- **Launch Ready:** ☐ YES ☐ NO

---

## Post-Launch

After going live:
1. Monitor error rates hourly for 24 hours
2. Check payment success rate
3. Review customer feedback
4. Document any issues

**Critical Issues:** Rollback to previous version
**Minor Issues:** Fix in next release

---

## Rollback Plan

If issues occur:

```bash
# Revert to previous edge function version
# (Supabase Dashboard → Edge Functions → create-square-payment-link → Rollback)
```

---

**When all boxes checked: ✅ READY FOR PRODUCTION**
