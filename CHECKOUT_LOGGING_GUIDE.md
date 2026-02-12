# Square Payment Link Checkout - Comprehensive Logging Guide

## Overview

Both edge functions now include detailed logging to track every step of the checkout process and catalog variation resolution. This helps debug "item variation not found" errors.

## Logging Locations

### Supabase Edge Function Logs

View logs for both functions:

```bash
# View resolve-variations logs
supabase functions logs resolve-variations

# View create-checkout logs
supabase functions logs create-checkout

# View both together
supabase functions logs resolve-variations
supabase functions logs create-checkout
```

### Through Supabase Dashboard

1. Go to: Dashboard → Functions → [function-name]
2. Click "Logs" tab
3. Filter by timestamp
4. Search for `===` markers to find full trace

## Log Format

Both functions use structured logging with prefixes for easy parsing:

```
[SEARCH]    - resolve-variations catalog search
[CHECKOUT]  - create-checkout main flow
✓           - Success indicator
✗           - Failure indicator
```

---

## Resolve-Variations Function Logs

### Full Log Trace Example

```
=== RESOLVE_VARIATIONS DEBUG ===
[SEARCH] Searching for item: "Ceramic Coating"
[SEARCH] Location ID: LQ3YBKN10JNDJ
[SEARCH] Request body:
{
  "object_types": ["ITEM_VARIATION"],
  "query": {
    "sorted_attribute_query": {
      "attribute_name": "name",
      "initial_attribute_value": "Ceramic Coating",
      "sort_order": "ASC"
    }
  },
  "limit": 100
}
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
```

### What Each Log Section Means

#### 1. Search Initiation
```
[SEARCH] Searching for item: "Ceramic Coating"
[SEARCH] Location ID: LQ3YBKN10JNDJ
```
- Item name being searched
- Location ID required for this checkout

#### 2. Square API Request
```
[SEARCH] Request body: {...}
[SEARCH] Response status: 200
```
- Full request payload sent to Square
- HTTP status code returned

#### 3. Results Processing
```
[SEARCH] Found 3 results
```
- Number of catalog objects matching search

#### 4. Individual Result Analysis
```
[SEARCH] Result #1: BPMQ63FVQQ7JR2QOOFP7...
[SEARCH]   Type: ITEM_VARIATION
[SEARCH]   Name: Ceramic Coating 10ml
[SEARCH]   Deleted: false
```
- Each matching result evaluated
- ID and metadata displayed
- Deletion status checked

#### 5. Location Validation
```
[SEARCH]   Present at locations: ["LQ3YBKN10JNDJ", "LOC_ABC"]
[SEARCH]   Required location: LQ3YBKN10JNDJ
[SEARCH]   Location match: true
```
- **CRITICAL:** Variation availability by location
- Whether variation available at checkout location
- If `false`: item won't be used

#### 6. Result Selection
```
[SEARCH] ✓ SELECTED variation ID: BPMQ63FVQQ7JR2QOOFP7...
```
- Variation ID selected for Payment Link
- This is sent to Square

### Error Cases in resolve-variations

**No Results Found:**
```
[SEARCH] Found 0 results
[SEARCH] No valid variations found
[SEARCH]   Total checked: 0
[SEARCH]   Valid for location: 0
=== END RESOLVE_VARIATIONS ===
```
→ Item name doesn't match Square catalog

**Location Not Available:**
```
[SEARCH] Result #1: BPMQ63FVQQ...
[SEARCH]   Present at locations: ["LOC_OTHER"]
[SEARCH]   Required location: LQ3YBKN10JNDJ
[SEARCH]   Location match: false
[SEARCH]   SKIPPED - Location not in present_at_location_ids
[SEARCH] No valid variations found
```
→ Item not available at this location

**Variation Deleted:**
```
[SEARCH] Result #1: BPMQ63FVQQ...
[SEARCH]   Deleted: true
[SEARCH]   SKIPPED - Item is deleted
```
→ Item removed from Square

---

## Create-Checkout Function Logs

### Full Log Trace Example

```
=== CREATE_CHECKOUT DEBUG ===
[CHECKOUT] Customer: John Doe (john@example.com)
[CHECKOUT] Location ID: LQ3YBKN10JNDJ
[CHECKOUT] Items in cart: 1
[CHECKOUT] Item 1:
[CHECKOUT]   Name: "Ceramic Coating"
[CHECKOUT]   Quantity: 1
[CHECKOUT]   Price: 5999¢

[CHECKOUT] Starting variation resolution...

[CHECKOUT] Resolving item 1: "Ceramic Coating"

=== RESOLVE_VARIATIONS DEBUG ===
[SEARCH] Searching for item: "Ceramic Coating"
...
[SEARCH] ✓ SELECTED variation ID: BPMQ63FVQQ7JR2QOOFP7...
=== END RESOLVE_VARIATIONS ===

[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: BPMQ63FVQQ7JR2QOOFP7...
[CHECKOUT]   This is a VARIATION-level object (correct for Payment Links)
[CHECKOUT]   Added to payment link (qty: 1)

[CHECKOUT] Successfully resolved 1 item(s)
[CHECKOUT] Ready to create Square Payment Link

[CHECKOUT] Creating Square Payment Link...
[CHECKOUT] Endpoint: POST https://connect.squareup.com/v2/online-checkout/payment-links
[CHECKOUT] Request Payload:
{
  "idempotency_key": "12345678-1234-1234-1234-123456789012",
  "order": {
    "location_id": "LQ3YBKN10JNDJ",
    "line_items": [
      {
        "catalog_object_id": "BPMQ63FVQQ7JR2QOOFP7...",
        "quantity": "1"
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

[CHECKOUT] Square Response Status: 200
[CHECKOUT] ✓ Payment Link Created Successfully
[CHECKOUT] Payment Link URL: https://checkout.squareup.com/pay/KAB3BGW...
=== END CREATE_CHECKOUT ===
```

### What Each Section Means

#### 1. Cart Summary
```
[CHECKOUT] Customer: John Doe (john@example.com)
[CHECKOUT] Location ID: LQ3YBKN10JNDJ
[CHECKOUT] Items in cart: 1
[CHECKOUT] Item 1:
[CHECKOUT]   Name: "Ceramic Coating"
[CHECKOUT]   Quantity: 1
[CHECKOUT]   Price: 5999¢
```
- Customer details from checkout form
- Location where order will be fulfilled
- Each item in cart with quantity and price

#### 2. Resolution Phase
```
[CHECKOUT] Resolving item 1: "Ceramic Coating"
[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: BPMQ63FVQQ7JR2QOOFP7...
[CHECKOUT]   This is a VARIATION-level object (correct for Payment Links)
```
- Item name being resolved
- **CRITICAL:** The ITEM_VARIATION ID resolved from Square
- Confirmation this is correct object type

#### 3. Square Payment Link Request
```
[CHECKOUT] Request Payload: {...}
```
- **CRITICAL:** Full payload sent to Square
- Shows all `catalog_object_id` values being used
- All IDs should be ITEM_VARIATION types

#### 4. Items Being Sent
```
[CHECKOUT] Payment Link Items (will be sent to Square):
[CHECKOUT] Item 1:
[CHECKOUT]   catalog_object_id: BPMQ63FVQQ7JR2QOOFP7...
[CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
[CHECKOUT]   quantity: 1
```
- **CRITICAL:** Exact items sent to Square
- All `catalog_object_id` values listed
- Type confirmation (should always be ITEM_VARIATION)

#### 5. Square Response
```
[CHECKOUT] Square Response Status: 200
[CHECKOUT] ✓ Payment Link Created Successfully
[CHECKOUT] Payment Link URL: https://checkout.squareup.com/pay/KAB3BGW...
```
- HTTP status from Square
- Success or failure indicator
- Payment link URL if successful

### Error Cases in create-checkout

**Item Cannot Be Resolved:**
```
[CHECKOUT] Resolving item 1: "Unknown Item"
[CHECKOUT] ✗ Could not resolve variation for: "Unknown Item"
[CHECKOUT]   Skipping this item
```
→ Item name doesn't match Square catalog

**All Items Failed:**
```
[CHECKOUT] ✗ No valid variations resolved!
[CHECKOUT]   All items unavailable or failed to resolve
=== END CREATE_CHECKOUT ===
```
→ Return error to user: "This item is temporarily unavailable"

**Square API Error:**
```
[CHECKOUT] Square Response Status: 404
[CHECKOUT] ✗ Payment Link Creation FAILED
[CHECKOUT] Response: {
  "errors": [
    {
      "code": "ITEM_VARIATION_DOES_NOT_EXIST",
      "detail": "Item variation with catalog object ID not found"
    }
  ]
}
```
→ This should NOT happen with new code (indicates wrong variation ID)

---

## How to Read Logs for Debugging

### Scenario 1: "Item variation not found" Error

1. **Check resolve-variations logs first**
   - Was variation ID found?
   - What ID was selected?
   - Did location validation pass?

2. **Check create-checkout logs**
   - What variation ID was sent to Square?
   - Is it the same ID from resolve-variations?

3. **Comparison**
   ```
   resolve-variations: Selected BPMQ63FVQ...
   create-checkout:    Sent BPMQ63FVQ...
   If different → problem in create-checkout
   If same → problem with Square or variation doesn't exist
   ```

### Scenario 2: Item Not Resolving

1. **Check resolve-variations logs**
   - How many results returned?
   - Was location match true or false?
   - Any deleted flags?

2. **If no results:**
   - Item name in cart doesn't match Square catalog
   - Check exact spelling

3. **If location mismatch:**
   - Item not available at this location
   - Add item to location in Square

### Scenario 3: Multiple Items, One Fails

1. **Check each item in logs**
   ```
   [CHECKOUT] Resolving item 1: "Ceramic Coating" → ✓ Success
   [CHECKOUT] Resolving item 2: "Microfiber" → ✗ Failed
   [CHECKOUT] Resolving item 3: "Towel" → ✓ Success
   ```

2. **Check which items sent to Square**
   ```
   [CHECKOUT] Successfully resolved 2 item(s)
   [CHECKOUT] Payment Link Items (will be sent to Square):
   [CHECKOUT] Item 1: catalog_object_id: BPMQ...
   [CHECKOUT] Item 3: catalog_object_id: DEFG...
   ```

---

## Key Information to Look For

When debugging, focus on these exact lines:

### 1. Item Name Search
```
[SEARCH] Searching for item: "EXACT_ITEM_NAME"
```
✓ Does this match what you see in Square catalog?

### 2. Variation ID Selected
```
[SEARCH] ✓ SELECTED variation ID: BPMQ63FVQQ7JR2QOOFP7ZFNP7...
```
✓ Copy this ID and verify in Square Dashboard

### 3. Location Validation
```
[SEARCH]   Location match: true
```
✓ Should always be `true` for successful checkout

### 4. IDs Sent to Square
```
[CHECKOUT]   catalog_object_id: BPMQ63FVQQ7JR2QOOFP7ZFNP7...
[CHECKOUT]   TYPE: ITEM_VARIATION (correct for Payment Links)
```
✓ Confirm this is ITEM_VARIATION, not ITEM

### 5. Square Response
```
[CHECKOUT] Square Response Status: 200
```
✓ Status 200 means success. Anything else is error.

---

## Log Collection for Support

To report an issue, collect these logs:

1. **Full resolve-variations output**
   ```
   === RESOLVE_VARIATIONS DEBUG ===
   ... all content until ...
   === END RESOLVE_VARIATIONS ===
   ```

2. **Full create-checkout output**
   ```
   === CREATE_CHECKOUT DEBUG ===
   ... all content until ...
   === END CREATE_CHECKOUT ===
   ```

3. **Square error response** (if applicable)
   ```
   [CHECKOUT] Response: { ... }
   ```

4. **Metadata**
   - Timestamp
   - Customer email
   - Items in cart
   - Location ID

---

## Example Debug Session

### Problem: "Item variation not found" error

**Step 1: User clicks checkout**
- Product: "Ceramic Coating"
- Quantity: 1

**Step 2: Check logs**

resolve-variations logs show:
```
[SEARCH] Searching for item: "Ceramic Coating"
[SEARCH] Found 0 results
[SEARCH] No valid variations found
```

create-checkout logs show:
```
[CHECKOUT] ✗ Could not resolve variation for: "Ceramic Coating"
[CHECKOUT] ✗ No valid variations resolved!
```

**Step 3: Diagnosis**
- Item name "Ceramic Coating" not found in Square
- Check Square Dashboard for exact item name
- Possible causes:
  - Typo in product name in database
  - Item deleted from Square
  - Different language/encoding

**Step 4: Fix**
- Update product name in database to match Square
- Or add item back to Square
- Retry checkout

---

## Performance Notes

**Expected log times:**
- resolve-variations: 100-500ms
- create-checkout (with resolution): 500-1000ms
- Total checkout time: 1-2 seconds

If significantly slower:
- Check Square API latency
- Check network connectivity
- Check Supabase function performance

---

## Log Retention

Supabase function logs retained for:
- 7 days on free tier
- Longer on paid plans

For permanent record:
- Screenshot logs for investigation
- Store in support tickets
- Reference in issue tracking

---

**Status:** Comprehensive logging deployed and active
**Ready:** For immediate debugging on all checkout errors
