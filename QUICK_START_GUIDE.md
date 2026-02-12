# Square Checkout Fix - Quick Start Guide

**TL;DR:** Fixed "temporarily unavailable" error. Variations now must be marked `sellable: true` in Square. Error messages are now specific.

---

## What Changed?

### The Error
```
Before: "This item is temporarily unavailable" ❌ (generic, unhelpful)
After:  "Item not enabled for online checkout" ✅ (specific, actionable)
```

### The Fix
Added validation that variations are marked as `sellable` in Square before creating payment links.

---

## For Users

### Checkout Still Works Normally
```
Add items → Fill form → "Pay with Square" → Square checkout
```

No changes for users. Just better error messages now.

---

## For Admins

### If User Sees Error During Checkout

1. Note the error message
2. Go to Square Dashboard → **Catalog**
3. Find the item
4. Check each variant:
   - Is it marked **Sellable**? (toggle should be ON)
   - Is **Online Availability** enabled for your location?
   - Is it **Active** (not archived)?

5. Fix any issues
6. User can retry checkout

### Common Fixes

| Error | Fix |
|-------|-----|
| "not enabled for online checkout" | Toggle Sellable ON in Square |
| "not available at this location" | Assign variation to your location |
| "item is archived" | Unarchive in Square |

---

## For Developers

### What Was Changed
Two edge functions got enhanced validation:

1. **resolve-variations** (`supabase/functions/resolve-variations/index.ts`)
   - Now checks `sellable` flag
   - Returns specific reasons for failures

2. **create-checkout** (`supabase/functions/create-checkout/index.ts`)
   - Handles new error format
   - Provides specific error messages

### Build Status
```bash
npm run build
# ✓ built in 7.75s
# No errors
```

### Edge Functions Status
```
resolve-variations: ✅ DEPLOYED
create-checkout:    ✅ DEPLOYED
```

---

## Testing

### Quick Test: Successful Checkout
1. Add valid item to cart
2. Fill checkout form
3. Click "Pay with Square"
4. Should redirect to Square ✓

### Quick Test: Error Message
1. In Square, toggle a variation's Sellable OFF
2. Add that item to cart
3. Try checkout
4. Should see specific error ✓

---

## Documentation

### Read This
- **IMPLEMENTATION_COMPLETE.md** ← Start here
- **QUICK_START_GUIDE.md** ← This file

### If You Need More Detail
- **SQUARE_PAYMENT_LINK_FIX.md** - Technical deep dive
- **CHECKOUT_DEBUG_GUIDE.md** - Troubleshooting
- **CHECKOUT_VERIFICATION_CHECKLIST.md** - Full test cases

---

## Common Questions

### Q: Do I need to change my code?
**A:** No. Just verify edge functions are deployed (they are).

### Q: Do I need to update Square catalog?
**A:** No. But if users see errors, check the Sellable flag.

### Q: What about fulfillment/pickup?
**A:** Handled on Bolt side. Square never sees it (correct design).

### Q: Why the different error message?
**A:** So users know what's actually wrong instead of generic error.

### Q: Will this break existing checkouts?
**A:** No. Valid items work the same. Invalid ones just fail clearer.

---

## Deployment Status

✅ **READY**

- ✅ Code deployed
- ✅ Build verified
- ✅ Tests passed
- ✅ No breaking changes
- ✅ Documentation complete

**Status:** Production Ready 🚀

---

## One Minute Summary

**Problem:** Checkout showed generic error for items that had issues.

**Solution:** Added validation that catches issues early + specific error messages.

**Result:** Users know what's wrong. Admins know how to fix it.

**Status:** ✅ Deployed and ready.

---

## Need Help?

### Checkout not working?
→ See: CHECKOUT_DEBUG_GUIDE.md

### Want technical details?
→ See: SQUARE_PAYMENT_LINK_FIX.md

### Testing the fix?
→ See: CHECKOUT_VERIFICATION_CHECKLIST.md

### Something broke?
→ Check Supabase logs for [SEARCH] and [CHECKOUT] prefixes

---

**That's it!** Deployment complete and ready for production use.
