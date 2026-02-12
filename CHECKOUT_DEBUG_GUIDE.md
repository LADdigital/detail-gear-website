# Checkout Debugging Guide

Quick reference for troubleshooting checkout and payment link issues.

## Immediate Checks

### 1. Is the error from resolve-variations or create-checkout?

**Check Supabase logs:**
- Go to Supabase Dashboard → Functions
- Click "resolve-variations" → Logs
- Look for `[SEARCH]` prefix in recent logs

**Common patterns:**

```
[SEARCH] SKIPPED - Item is deleted
→ Problem: Item deleted in Square
→ Fix: Delete from Bolt catalog or restore in Square

[SEARCH] SKIPPED - Item is archived
→ Problem: Item archived in Square
→ Fix: Unarchive in Square Dashboard

[SEARCH] SKIPPED - Not available at this location
→ Problem: Variation not assigned to this location
→ Fix: Assign variation to location in Square

[SEARCH] SKIPPED - Not enabled for online checkout
→ Problem: Sellable flag is OFF
→ Fix: Toggle ON in Square Dashboard
```

### 2. Check Square Catalog Directly

**For each item variant:**

1. Log into Square Dashboard
2. Go to **Catalog**
3. Find the item
4. Click to edit
5. For each variant, verify:
   - [ ] "Online availability" is enabled for your location
   - [ ] "Sellable" toggle is ON
   - [ ] Status is "Active" (not archived/deleted)
   - [ ] Item is assigned to your location

### 3. Verify Item Names Match

The checkout searches by **item name**, not ID.

```
Square Catalog Name → Bolt Display Name
Should match exactly (or at least initial characters)
```

To debug:
1. In Supabase logs, note the item name being searched
2. Go to Square and search for that exact name
3. If not found → rename in Bolt catalog
4. If found but skipped → check the validation reason above

## Common Issues & Solutions

### Issue: "Item not found in catalog"

**Root cause:** Item name doesn't match Square

**Debug:**
1. Check Supabase logs for: `[SEARCH] Found 0 results`
2. Search Square catalog manually for exact name
3. If item exists but not found → name mismatch

**Solutions:**
- Rename item in Bolt to match Square exactly
- Or update Square item name to match Bolt
- Use item name that both systems agree on

### Issue: "Item not enabled for online checkout"

**Root cause:** Variation's "Sellable" toggle is OFF in Square

**Debug:**
1. Check Supabase logs for: `[SEARCH] Sellable: false`
2. Go to Square Dashboard → Catalog
3. Find the item variant
4. Edit and check the "Sellable" toggle

**Solution:**
1. In Square Dashboard, open the item
2. For the variant, toggle "Sellable" to ON
3. Wait ~30 seconds for sync
4. Retry checkout

### Issue: "Item not available at this location"

**Root cause:** Variation not assigned to the checkout location

**Debug:**
1. Check Supabase logs for: `[SEARCH] Location match: false`
2. Check what location ID is being used: `[SEARCH] Required location: LOC_ABC123`
3. In Square, check item's location assignment

**Solution:**
1. In Square Dashboard → Catalog → Item
2. Edit the variant
3. Under "Available at", ensure your location is selected
4. Save
5. Retry checkout

### Issue: "Item is archived" or "Item is deleted"

**Root cause:** Item archived/deleted in Square

**Debug:**
1. Check Supabase logs for: `[SEARCH] Archived: true` or `[SEARCH] Deleted: true`

**Solutions:**

**For archived items:**
- Go to Square Dashboard → Catalog → Item
- Click the menu and "Unarchive"
- Retry checkout

**For deleted items:**
- Either restore from Square backup
- Or remove from Bolt catalog sync
- Deleted items cannot be recovered directly

### Issue: Partial success (some items work, some don't)

**Root cause:** Some items are valid, some have issues

**Debug:**
1. Check Supabase logs - look for ✓ and ✗ markers
2. Items with ✗ → check reason above
3. Items with ✓ → will proceed to Square

**Solution:**
- Fix the problematic items individually
- Retry checkout

## Edge Cases

### Multiple items, one fails → Checkout proceeds with valid items

**Expected behavior:**
- Cart with Item A (valid) + Item B (archived)
- Checkout proceeds with Item A only
- Item B silently skipped
- User doesn't know Item B was removed

**Future improvement:** Show which items were removed

### Quantity is zero

**Current behavior:**
- Allowed through checkout
- Square handles (may error on payment)

**No change to this in current fix**

### Item price mismatch

**Not checked by this fix:**
- Price must match between Bolt and Square
- If mismatch, Square may show different price
- User sees mismatched pricing (user's problem to report)

## Testing the Fix

### ✅ Happy path

```
1. Add valid, sellable item to cart
2. Fill checkout form
3. Click "Pay with Square"
4. See Square checkout page
5. Payment succeeds
```

**Logs should show:**
```
[SEARCH] ✓ SELECTED variation ID: SQV_...
[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: SQV_...
[CHECKOUT] ✓ Payment Link Created Successfully
```

### ✅ Error case: Archived item

```
1. Add archived item to cart
2. Fill checkout form
3. Click "Pay with Square"
4. See error: "Item not available at this location or not enabled for online checkout"
```

**Logs should show:**
```
[SEARCH] SKIPPED - Item is archived
[CHECKOUT] ✗ No valid variations resolved!
```

### ✅ Error case: Not sellable

```
1. Add non-sellable item to cart
2. Fill checkout form
3. Click "Pay with Square"
4. See error: "Item not available at this location or not enabled for online checkout"
```

**Logs should show:**
```
[SEARCH] SKIPPED - Not enabled for online checkout
[CHECKOUT] ✗ No valid variations resolved!
```

## Reading the Logs

### Log Format

```
=== RESOLVE_VARIATIONS DEBUG ===                 ← Function started
[SEARCH] Searching for item: "Item Name"        ← Search details
[SEARCH] Location ID: LOC_ABC123
[SEARCH] Found 3 results                        ← Results count
[SEARCH] Result #1: SQV_123                     ← Checking variant
[SEARCH]   Name: Item Name
[SEARCH]   Deleted: false
[SEARCH]   Archived: false
[SEARCH]   Sellable: true
[SEARCH]   Present at locations: [...]
[SEARCH]   Required location: LOC_ABC123
[SEARCH]   Location match: true
[SEARCH]   Sellable for checkout: true
[SEARCH] ✓ SELECTED variation ID: SQV_123      ← SUCCESS (FIRST MATCH)
=== END RESOLVE_VARIATIONS ===                   ← Function ended

[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: SQV_123
[CHECKOUT]   Added to payment link (qty: 2)

[CHECKOUT] Payment Link Payload (sent to Square):
[CHECKOUT]   Location ID: LOC_ABC123
[CHECKOUT]   Items: 1
[CHECKOUT]     Item 1: variation_id=SQV_123, qty=2
[CHECKOUT]   Note: No fulfillment/pickup data sent to Square
[CHECKOUT]   Note: Fulfillment is handled on Bolt side only

[CHECKOUT] ✓ Payment Link Created Successfully
[CHECKOUT] Payment Link URL: https://checkout.square.site/pay/...
```

### Key Indicators

| Log | Meaning |
|-----|---------|
| `✓ SELECTED` | Item found and valid |
| `✗ SKIPPED` | Item skipped, see reason |
| `Found 0 results` | Item not in Square catalog |
| `Result #N` | Checking Nth variation result |
| `Location match: false` | Not available at this location |
| `Sellable: false` | Not enabled for online checkout |
| `No valid variations resolved` | All items failed validation |
| `Payment Link Created Successfully` | Checkout succeeded |

## Performance Notes

### What's checked before Square call?

1. Item exists in catalog ✓
2. Is ITEM_VARIATION type ✓
3. Not deleted ✓
4. Not archived ✓
5. Available at location ✓
6. Marked as sellable ✓

All 6 must pass → Square call proceeds

### Why this is important?

If any fails, we return error BEFORE calling Square, so:
- User sees clear error message
- No wasted Square API call
- Faster error response

## Related Files

- `supabase/functions/resolve-variations/index.ts` - Variation validation
- `supabase/functions/create-checkout/index.ts` - Checkout orchestration
- `SQUARE_PAYMENT_LINK_FIX.md` - Complete technical documentation
- `src/components/layout/CartDrawer.tsx` - Client checkout form

## When to Escalate

If you see:
- `Square API credentials not configured` → Check Supabase env variables
- `Failed to create payment link` → Check Square API response in logs
- `Checkout failed` → Generic error, check stack trace in logs

These suggest issues beyond the validation fix.

## Quick Fixes Checklist

- [ ] Check item exists in Square
- [ ] Check item is not archived in Square
- [ ] Check "Sellable" toggle is ON for variant
- [ ] Check variant is assigned to your location
- [ ] Check item name matches between systems
- [ ] Check item quantity > 0
- [ ] Check location ID is correct
- [ ] Review logs for specific error reason
