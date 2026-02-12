# Square Payment Link Fix - Dynamic Variation ID Resolution

## Problem Statement

**Error:** "Item variation with catalog object ID not found"

**Root Cause:**
- The checkout was using ITEM IDs instead of ITEM_VARIATION IDs
- Square's Payment Links API requires ITEM_VARIATION IDs (variation-level objects)
- Hardcoded/cached variation IDs became stale after catalog changes
- No dynamic lookup mechanism to fetch current valid variations

## Solution Overview

**Dynamic Variation Resolution Flow:**

```
Checkout Initiated
    ↓
For each item in cart:
    ↓
Call resolve-variations edge function
    ↓
Search Square catalog by item name
    ↓
Find first active ITEM_VARIATION
    ↓
Verify location_id present_at
    ↓
Return valid variation ID
    ↓
Use variation ID for Payment Link
```

## Architecture Changes

### 1. New Edge Function: `resolve-variations`

**File:** `supabase/functions/resolve-variations/index.ts`

**Purpose:** Search Square catalog and find valid ITEM_VARIATION IDs

**Request:**
```typescript
{
  itemName: string;      // Item display name
  locationId: string;    // Square location ID
}
```

**Response:**
```typescript
{
  variationId: string;   // Valid ITEM_VARIATION ID for Payment Link
}
```

**Process:**
1. Call Square Catalog Search API with:
   - `object_types: ["ITEM_VARIATION"]`
   - Query by item name
   - Sort by name ascending
   - Limit: 100 results

2. For each result:
   - Check if variation is not deleted
   - Check if location is in `present_at_location_ids`
   - Return first valid variation ID
   - Return null if none found

**Error Handling:**
- Returns 404 if no valid variation found
- Returns 500 if Square API error
- Logs all errors for debugging

### 2. Updated Edge Function: `create-checkout`

**File:** `supabase/functions/create-checkout/index.ts`

**Key Changes:**
- Removed `catalogObjectId` from interface
- Added `resolveVariationId()` helper function
- Dynamically resolves each item before creating Payment Link
- Skips items that cannot be resolved (continues with valid items)
- Returns "This item is temporarily unavailable" if no valid items

**New Flow:**
```typescript
for (const item of body.items) {
  const variationId = await resolveVariationId(
    supabaseUrl,
    supabaseServiceRoleKey,
    item.name,           // Use display name, not ID
    locationId
  );

  if (!variationId) {
    console.warn(`Item not available: ${item.name}`);
    continue;  // Skip this item
  }

  paymentLinkItems.push({
    catalog_object_id: variationId,
    quantity: String(item.quantity),
  });
}
```

**Error Handling:**
- User-facing: "This item is temporarily unavailable"
- Backend logging: All resolution failures logged
- Square failures: Logged with full error details

### 3. Updated Helper: `checkoutHelper.ts`

**Changes:**
- `formatLineItemsForCheckout()` no longer includes `catalogObjectId`
- Removed hardcoded ID dependency
- Focus on item name and pricing only

**Before:**
```typescript
{
  name: string;
  quantity: number;
  priceCents: number;
  catalogObjectId: item.itemId;  // ❌ REMOVED
}
```

**After:**
```typescript
{
  name: string;
  quantity: number;
  priceCents: number;
  // ✓ No catalog ID here - resolved dynamically at checkout
}
```

## Data Flow Diagram

```
Customer Cart
    ├─ Item: "Ceramic Coating"
    │  Variation ID: (NOT STORED)
    │
    └─ Item: "Microfiber Towel"
       Variation ID: (NOT STORED)
           │
           ├─ formatLineItemsForCheckout()
           │  (names, quantities, prices only)
           │
           ├─ POST /functions/v1/create-checkout
           │  │
           │  ├─ For each item, call resolveVariationId()
           │  │  │
           │  │  └─ POST /functions/v1/resolve-variations
           │  │     ├─ Search Square catalog
           │  │     ├─ Find ITEM_VARIATION by name
           │  │     ├─ Verify location
           │  │     └─ Return variation ID
           │  │
           │  ├─ Build Payment Link with variation IDs
           │  └─ Return checkout URL
           │
           └─ Redirect to Square Payment Link
```

## Key Implementation Details

### 1. Never Cache Variation IDs

**Why:** Variations can be added/removed/modified in Square Dashboard

**How:** Always fetch fresh on each checkout

```typescript
// ❌ WRONG - caches stale IDs
const VARIATION_MAP = {
  'Ceramic Coating': 'BPMQ63FVQQ7JR2...'
};

// ✓ RIGHT - fetches fresh each time
const variationId = await resolveVariationId(name, locationId);
```

### 2. Use Item Name, Not ID

**Why:** Item names are human-readable and stable across Square syncs

**How:** Pass `item.name` to resolution function

```typescript
// ❌ WRONG - using product ID
const variationId = await resolveVariationId(item.itemId, locationId);

// ✓ RIGHT - using display name
const variationId = await resolveVariationId(item.name, locationId);
```

### 3. Graceful Degradation

**Why:** Some items may become unavailable during checkout

**How:** Skip unavailable items, continue with available ones

```typescript
if (!variationId) {
  console.warn(`Item not available: ${item.name}`);
  continue;  // Skip, don't fail entire checkout
}

if (paymentLinkItems.length === 0) {
  // All items unavailable - show error
  return jsonResponse({ error: "Items temporarily unavailable" }, 400);
}
```

### 4. Location Validation

**Why:** Variations must be available at the checkout location

**How:** Check `present_at_location_ids` before using

```typescript
const presentAtLocations = variationData.present_at_location_ids || [];
if (!presentAtLocations.includes(locationId)) {
  continue;  // Not available at this location
}
```

## API Endpoints

### resolve-variations (NEW)

**Method:** POST
**URL:** `/functions/v1/resolve-variations`
**Auth:** Bearer token (service role)

**Request:**
```json
{
  "itemName": "Ceramic Coating",
  "locationId": "LQ3YBKN10JNDJ"
}
```

**Success Response (200):**
```json
{
  "variationId": "BPMQ63FVQQ7JR2QOOFP7..."
}
```

**Not Found (404):**
```json
{
  "error": "Item variation not found or unavailable at location"
}
```

### create-checkout (UPDATED)

**Method:** POST
**URL:** `/functions/v1/create-checkout`
**Auth:** Bearer token (service role)

**Request:**
```json
{
  "items": [
    {
      "name": "Ceramic Coating",
      "quantity": 1,
      "priceCents": 5999
    }
  ],
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+1234567890",
  "pickupTime": "2024-02-07T14:00:00Z",
  "notes": ""
}
```

**Success Response (200):**
```json
{
  "checkoutUrl": "https://checkout.squareup.com/pay/..."
}
```

**Unavailable (400):**
```json
{
  "error": "This item is temporarily unavailable"
}
```

## Testing

### Test 1: Valid Checkout
1. Add item to cart
2. Checkout
3. Verify:
   - resolve-variations called
   - Variation ID found
   - Payment link generated
   - No 404 errors

### Test 2: Item Removed from Catalog
1. Add item to cart
2. Delete item from Square Dashboard
3. Attempt checkout
4. Verify:
   - resolve-variations returns 404
   - User sees "temporarily unavailable"
   - Checkout fails gracefully

### Test 3: Item Not at Location
1. Add item to cart (available at Location A)
2. Change location to Location B (where item not available)
3. Attempt checkout
4. Verify:
   - resolve-variations checks location
   - Item skipped if not available
   - Error shown if no items available

### Test 4: Multiple Items
1. Add 3 items to cart
2. Make one unavailable in Square
3. Checkout
4. Verify:
   - 2 items resolved
   - 1 item skipped
   - Payment link uses valid items only

### Test 5: Catalog Changes
1. Checkout with item (passes)
2. Modify item in Square (rename, move, etc.)
3. Checkout again
4. Verify:
   - Finds item by new name/location
   - No stale ID issues
   - Always uses current catalog state

## Benefits

✓ **No Stale IDs** - Fresh lookup every checkout
✓ **Automatic Sync** - Handles Square catalog changes
✓ **Location-Aware** - Respects location availability
✓ **Graceful Degradation** - Skip unavailable items
✓ **User-Friendly** - Clear error messages
✓ **Reliable** - No "item not found" errors
✓ **Maintainable** - Item names, not IDs

## Logging

**Edge Function Logs:**
- `resolve-variations`:
  - Search requests
  - Variations found/not found
  - Location validation results
  - API errors

- `create-checkout`:
  - Resolution for each item
  - Skipped items with reasons
  - Final variation count
  - Payment link creation result

**Frontend Console:**
- No catalog ID dependencies logged
- Checkout initiated/completed

## Troubleshooting

**"Item variation not found"**
- Check item name matches exactly in Square
- Verify item is active (not deleted)
- Ensure item available at location
- Check Square API token has permissions

**"Failed to create payment link"**
- Check Square API response in logs
- Verify location ID is correct
- Ensure all resolved variation IDs are valid
- Check for account/subscription limits

**Multiple resolution attempts**
- Expected: One call per cart item
- Monitor for unusual patterns
- Check for retry logic

## Migration Notes

**For Existing Carts:**
- No data migration needed
- New flow uses item names from cart
- Old cartItems with variation IDs still work
- variationId field in CartItem unused but harmless

**For Custom Integrations:**
- If calling create-checkout directly:
  - Remove `catalogObjectId` from items
  - Pass item name instead
  - Resolution handled internally

## Future Enhancements

1. **Caching** (if needed):
   - Add 5-minute cache for frequently checked items
   - Invalidate on cart change
   - Monitor cache hit rate

2. **Batch Resolution:**
   - Resolve all items in parallel
   - Reduce checkout latency
   - Better error grouping

3. **SKU-Based Lookup:**
   - Use SKU if available
   - More reliable than name
   - Fallback to name if no SKU

4. **Admin Dashboard:**
   - Show item availability by location
   - Alert on broken items
   - Sync status indicator
