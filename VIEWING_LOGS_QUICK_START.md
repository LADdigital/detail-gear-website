# Quick Start - Viewing Checkout Logs

## Fastest Way to See Logs

### Via Supabase Dashboard (Recommended)

1. Go to: https://app.supabase.com
2. Select your project
3. Go to: **Edge Functions** (left sidebar)
4. Click **resolve-variations** or **create-checkout**
5. Click the **Logs** tab
6. Scroll down to see latest logs

### Via CLI

```bash
# Install Supabase CLI (if needed)
npm install -g supabase

# Login
supabase login

# View logs
supabase functions logs resolve-variations
supabase functions logs create-checkout

# Follow in real-time
supabase functions logs resolve-variations --follow
```

---

## What to Look For

### ✓ Successful Checkout Log Pattern

```
=== CREATE_CHECKOUT DEBUG ===
[CHECKOUT] Item 1: "Product Name"
[CHECKOUT] ✓ Resolved to ITEM_VARIATION ID: BPMQ...
[CHECKOUT] ✓ Payment Link Created Successfully
=== END CREATE_CHECKOUT ===
```

### ✗ Failed Checkout Log Pattern

```
=== CREATE_CHECKOUT DEBUG ===
[CHECKOUT] Item 1: "Product Name"
[CHECKOUT] ✗ Could not resolve variation
[CHECKOUT] ✗ No valid variations resolved!
=== END CREATE_CHECKOUT ===
```

---

## Critical Lines to Check

| What | Where to Find |
|------|---------------|
| **Item Name** | `[SEARCH] Searching for item: "..."` |
| **Variation ID** | `[SEARCH] ✓ SELECTED variation ID: BPMQ...` |
| **Location Match** | `[SEARCH] Location match: true/false` |
| **Sent to Square** | `[CHECKOUT] catalog_object_id: BPMQ...` |
| **Square Response** | `[CHECKOUT] Square Response Status: 200` |

---

## Common Issues

### "Found 0 results"
```
[SEARCH] Found 0 results
```
**Fix:** Item name doesn't match Square. Check exact spelling in Square Dashboard.

### "Location match: false"
```
[SEARCH] Location match: false
```
**Fix:** Item not available at this location. Add item to location in Square.

### "Square Response Status: 404"
```
[CHECKOUT] Square Response Status: 404
```
**Fix:** Variation ID is invalid. Check that ID exists in Square.

---

## Collect Full Debug Info

When reporting issues, include:

1. **Full resolve-variations log**
2. **Full create-checkout log**
3. **Timestamp**
4. **Product name**
5. **Location ID**

Copy-paste the entire block from `===` to `===`.

---

## Next Steps

- Read **CHECKOUT_LOGGING_GUIDE.md** for full debugging guide
- Check **SQUARE_VARIATION_FIX.md** for technical details
- Review **INTEGRATION_TEST_GUIDE.md** for testing procedures
