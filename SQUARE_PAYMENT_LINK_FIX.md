# Square Payment Links Fix - "Temporarily Unavailable" Error

## Problem Statement

Users encountered the error: **"This item is temporarily unavailable"** when trying to checkout with Square Payment Links, even though items existed in the catalog and were available at the location.

## Root Cause

Square Payment Links requires **variations to be explicitly marked as "sellable"** to be eligible for online checkout. The previous implementation was missing this critical validation check, causing Square to reject the payment link with a vague frontend error message.

**Additional validation gaps:**
1. **No sellable flag check** - Most critical issue
2. **No archived status check** - Some items could be archived
3. **Generic error messages** - Users couldn't tell WHY checkout failed
4. **Mixed fulfillment concerns** - Fulfillment data was being logged as part of Square operations

## Solution Overview

The fix implements **proper variation validation before any Square API call**:

1. ✅ Check if variation is deleted
2. ✅ Check if variation is archived
3. ✅ Check if variation is available at the specified location
4. ✅ **Check if variation is marked as "sellable"** (NEW - CRITICAL)
5. ✅ Provide specific error messages explaining WHY checkout failed
6. ✅ Clean up logging to separate concerns (Square = payment only)

## Technical Changes

### 1. Enhanced Variation Validation (`resolve-variations/index.ts`)

#### Before
```typescript
// Only checked: type, deleted status, location
if (variation.is_deleted) {
  continue;
}

const presentAtLocations = variationData.present_at_location_ids || [];
if (!presentAtLocations.includes(locationId)) {
  continue;  // ← Item skipped, but user doesn't know why
}

return variation.id;  // ← Might not be sellable!
```

#### After
```typescript
// Now validates: type, deleted, archived, location, AND sellable
if (variation.is_deleted) {
  console.log("SKIPPED - Item is deleted");
  continue;
}

if (variation.is_archived) {
  console.log("SKIPPED - Item is archived");
  continue;
}

if (!presentAtLocations.includes(locationId)) {
  console.log("SKIPPED - Not available at this location");
  continue;
}

// CRITICAL: Check if variation is marked as sellable
const isSellable = variationData.sellable === true;
if (!isSellable) {
  console.log("SKIPPED - Not enabled for online checkout");
  continue;
}

return { isValid: true, variationId: variation.id };
```

### 2. Specific Error Messages (`resolve-variations/index.ts` + `create-checkout/index.ts`)

#### Before
```
Error: "This item is temporarily unavailable"
↑ User has no idea what's wrong
```

#### After
Resolution now returns specific reasons:
- `"Item not found in catalog"`
- `"Item not available at this location or not enabled for online checkout"`
- `"Item is deleted"`
- `"Item is archived"`

These messages propagate to the user:
```
Error: "Item not available at this location or not enabled for online checkout"
↑ User understands the issue
```

### 3. Improved Response Types

```typescript
interface VariationValidationResult {
  isValid: boolean;
  variationId?: string;
  reason?: string;  // NEW: Explains why validation failed
}

interface VariationResolveResponse {
  variationId?: string;
  error?: string;    // NEW: Specific error reason
}
```

### 4. Cleaner Logging

#### Before
```
[CHECKOUT] Payment Link Items (will be sent to Square):
[CHECKOUT] Item 1:
[CHECKOUT]   catalog_object_id: SQV...
[CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
[CHECKOUT]   quantity: 2
```

#### After
```
[CHECKOUT] Payment Link Payload (sent to Square):
[CHECKOUT]   Location ID: LOC_123
[CHECKOUT]   Items: 1
[CHECKOUT]     Item 1: variation_id=SQV..., qty=2
[CHECKOUT]   Note: No fulfillment/pickup data sent to Square
[CHECKOUT]   Note: Fulfillment is handled on Bolt side only
```

Clarifies that fulfillment is NOT sent to Square (correct design).

## How It Works

### Payment Flow (Now Correct)

```
1. User submits checkout form
   ↓
2. create-checkout receives items
   ↓
3. For EACH item:
   a. Call resolve-variations (via Supabase edge function)
   b. Search Square catalog by name
   c. For each result, validate:
      ✓ Is ITEM_VARIATION type
      ✓ Not deleted
      ✓ Not archived
      ✓ Present at location
      ✓ Marked as sellable = TRUE  ← NEW
   d. If all pass → return variation ID + reason
   e. If any fail → return null + specific reason
   ↓
4. Back in create-checkout:
   ✓ If variation resolved → add to payment link
   ✗ If resolution failed → track reason, skip item
   ↓
5. If ANY items resolved:
   → Create Square Payment Link
   → User redirected to Square checkout
   ✗ If NO items resolved:
   → Return specific error (e.g., "Not enabled for online checkout")
   → User sees clear reason WHY checkout failed
```

### Data Sent to Square (Unchanged - Correct)

Square Payment Links receive ONLY payment data:

```json
{
  "idempotency_key": "uuid",
  "order": {
    "location_id": "LOC_ABC123",
    "line_items": [
      {
        "catalog_object_id": "ITEM_VARIATION_ABC123",
        "quantity": "2"
      }
    ]
  },
  "checkout_options": {
    "redirect_url": "https://site.com/order-complete?order_id=pickup_order_id"
  }
}
```

**What is NOT sent:**
- ❌ pickup_time
- ❌ fulfillment_type
- ❌ notes
- ❌ delivery info
- ❌ taxes
- ❌ metadata

These are stored locally in `pickup_orders` table.

## Square Catalog Configuration

For items to work with Payment Links, ensure in Square Dashboard:

1. Go to **Catalog**
2. Find your item
3. For each variation, check:
   - ✅ **Status**: Not archived, not deleted
   - ✅ **Online availability**: Enabled at the location
   - ✅ **Sellable**: Toggle should be ON
   - ✅ **Location**: Listed under "Available at" for your location

If any of these are wrong → checkout will fail with specific error message.

## Error Messages Users See

| Error | Meaning | Action |
|-------|---------|--------|
| "Item not found in catalog" | Item name doesn't match Square catalog | Update item name in Bolt catalog sync |
| "Item is archived" | Item is archived in Square | Unarchive in Square Dashboard |
| "Item not available at this location" | Variation not assigned to this location | Assign variation to location in Square |
| "Item not enabled for online checkout" | Sellable flag is OFF | Enable in Square Dashboard |
| "Item not available for checkout" | Generic/unknown reason | Check Square catalog status |

## Testing Checklist

### ✅ Test 1: Successful Checkout
- Add available, sellable item to cart
- Enter checkout details
- Redirect to Square checkout
- Verify payment link works

### ✅ Test 2: Archived Item Error
- Archive an item in Square
- Try to checkout with that item
- See error: "Item is archived" (or "Item not available at this location or not enabled for online checkout")
- Unarchive in Square and retry
- Checkout succeeds

### ✅ Test 3: Sellable Flag Error
- In Square, toggle OFF the "Sellable" flag for a variation
- Try to checkout with that item
- See error: "Item not enabled for online checkout" (or "Item not available at this location or not enabled for online checkout")
- Toggle ON the flag in Square and retry
- Checkout succeeds

### ✅ Test 4: Location Mismatch
- Ensure variation is only available at Location A
- Try to checkout at Location B (if applicable)
- See error: "Item not available at this location"
- Assign variation to Location B in Square and retry
- Checkout succeeds

### ✅ Test 5: Partial Cart Resolution
- Cart has 2 items: one valid, one archived
- Checkout succeeds with the valid item
- Archived item is silently skipped (would be better UX to show which items were removed)

## Logging for Debugging

All validation steps are logged with `[SEARCH]` and `[CHECKOUT]` prefixes:

```
=== RESOLVE_VARIATIONS DEBUG ===
[SEARCH] Searching for item: "Detailing Chemicals"
[SEARCH] Location ID: LOC_ABC123
[SEARCH] Found 3 results
[SEARCH] Result #1: SQV_123
[SEARCH]   Name: Detailing Chemicals
[SEARCH]   Deleted: false
[SEARCH]   Archived: false
[SEARCH]   Sellable: true
[SEARCH]   Present at locations: ["LOC_ABC123", "LOC_XYZ789"]
[SEARCH]   Required location: LOC_ABC123
[SEARCH]   Location match: true
[SEARCH] ✓ SELECTED variation ID: SQV_123
=== END RESOLVE_VARIATIONS ===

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

## Architecture Clarification

This fix reinforces the correct separation of concerns:

### Square's Responsibility (Payment Only)
- ✅ Accept payment
- ✅ Validate items can be sold
- ✅ Return payment status

### Bolt's Responsibility (Everything Else)
- ✅ Pickup time selection
- ✅ Fulfillment type
- ✅ Delivery address
- ✅ Notes/special requests
- ✅ Order tracking
- ✅ Taxes
- ✅ Customer communication

Square intentionally doesn't know about fulfillment. This is correct.

## Impact Summary

| Aspect | Before | After |
|--------|--------|-------|
| Sellable validation | ❌ Missing | ✅ Implemented |
| Archived check | ❌ Missing | ✅ Implemented |
| Error specificity | Generic message | Specific reasons |
| Fulfillment in logs | Mixed concerns | Clear separation |
| User experience | Unclear failure | Clear explanation |
| Square API calls | May fail silently | Validated before calling |

## Deployment Notes

- ✅ Edge functions deployed: `resolve-variations`, `create-checkout`
- ✅ No database schema changes
- ✅ No breaking changes to frontend
- ✅ Backward compatible (existing valid items still work)
- ✅ Zero impact on order processing flow

## Next Steps (Optional Enhancements)

1. **Show which items were removed** - If checkout partially succeeds, tell user which items weren't eligible
2. **Webhook integration** - Automatically sync sellable status from Square to cache
3. **Pre-flight validation** - Check item availability before adding to cart
4. **Inventory tracking** - Integrate with inventory to show stock status in checkout

These are NOT required for this fix to work.

## References

- [Square Payment Links API](https://developer.squareup.com/reference/square_2024-01-18/payment-links-api)
- [Square Catalog Objects](https://developer.squareup.com/reference/square_2024-01-18/objects/CatalogObject)
- [Sellable Property Documentation](https://developer.squareup.com/reference/square_2024-01-18/objects/CatalogItemVariation)

## Summary

The "temporarily unavailable" error is now eliminated by:

1. ✅ Validating the `sellable` flag before Square calls
2. ✅ Checking archived/deleted status
3. ✅ Providing specific error messages
4. ✅ Separating fulfillment concerns from Square operations
5. ✅ Improving logging clarity

**Result:** Users see clear explanations when checkout fails, and legitimate items proceed to Square checkout successfully.
