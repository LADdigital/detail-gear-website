# Square Payment - Quick Fix Reference

## The Problem: Pay Button Doesn't Work

You click the Pay button and one of these happens:
- Nothing happens (spinner stops, no error)
- Error message appears
- Button is disabled
- You don't reach Square checkout

---

## Solution Flowchart

```
Pay Button Click
    ↓
1. Check Browser Console (F12)
    ├─ Network Error? → Fix Internet/CORS
    ├─ 401 Error? → Check API keys in .env
    ├─ 400 Error? → Missing/Invalid Form Data
    ├─ 500 Error? → Check Edge Function Logs
    └─ No Error? → Redirect Issue
    ↓
2. Verify Environment Variables
    ├─ VITE_SUPABASE_URL = https://...supabase.co
    ├─ VITE_SUPABASE_ANON_KEY = eyJ...
    └─ VITE_CHECKOUT_TAX_RATE = 0.0825
    ↓
3. Check Form Data
    ├─ Name: Not empty
    ├─ Email: Valid format (user@example.com)
    ├─ Phone: Not empty
    ├─ Cart: Has items
    └─ Stock: All items in stock
    ↓
4. Test Edge Function
    └─ Go to Supabase Dashboard → Edge Functions → Logs
    ↓
5. Retry Payment
```

---

## Quick Fixes by Error

### No Error But Nothing Happens

**Likely Cause**: Edge function returns success but redirect fails

**Fix**:
```javascript
// Open browser console (F12 → Console tab)
// Look for: "[CHECKOUT] Redirecting to Square checkout..."
// If not there, run this in console:
paymentDebugger.getLogs()  // See all logs
```

Check if `checkoutUrl` is valid:
- Should start with: `https://connect.squareup.com/...`
- Should NOT start with: `https://connect.squareupsandbox.com/...` (unless in sandbox)

### "Failed to create checkout" Error

**Check Step 1**: Are all form fields filled?
- Name ✓
- Email ✓ (must have @ and domain)
- Phone ✓
- Cart has items ✓

**Check Step 2**: Are environment variables set?
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
```

**Check Step 3**: Is edge function responding?

Open terminal:
```bash
curl -X POST \
  "https://your-project.supabase.co/functions/v1/create-square-payment-link" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Test",
    "customerEmail": "test@example.com",
    "customerPhone": "(555) 123-4567",
    "pickupTime": "ASAP",
    "notes": "",
    "couponCode": null,
    "couponDiscountCents": 0,
    "items": [{"name": "Test", "quantity": 1, "priceCents": 1000}]
  }'
```

If this works, you get back:
```json
{"checkoutUrl": "https://connect.squareup.com/..."}
```

If error, you get:
```json
{"error": "Description of problem"}
```

### "Missing customer information" Error

**Solution**: Fill in all form fields
- Full Name: Enter your name
- Email: Must be valid (example@domain.com)
- Phone: Enter phone number
- All fields are required

### "Missing required environment variables" Error (503)

**Cause**: Edge function server environment not configured

**Solution**:
1. Go to Supabase Dashboard
2. Navigate to Edge Functions
3. Find `create-square-payment-link`
4. Click Settings ⚙️
5. Add these environment variables:

```
SQUARE_ACCESS_TOKEN=sq_live_... (or sq_sandbox_... for testing)
SQUARE_LOCATION_ID=L...
SQUARE_ENVIRONMENT=production (or sandbox for testing)
SUPABASE_SERVICE_ROLE_KEY=...
SITE_URL=https://detailgearofyakima.com (or your domain)
CHECKOUT_TAX_RATE=0.0825
```

### Button is Disabled ("Update cart to continue")

**Cause**: Stock issue detected

**Solution**:
1. Click the Refresh button next to "Order Summary"
2. Check quantities match available stock
3. Remove items marked as out of stock

---

## Development Tools

### In-Browser Debug Console

Open DevTools (F12) and run:

```javascript
// Check environment variables
paymentDebugger.checkEnvironment()
// Returns: {supabaseUrl: true, supabaseKey: true, taxRate: true}

// Download all logs
paymentDebugger.downloadLogs()

// Validate your cart data
paymentDebugger.validateCartData([
  {name: "Product", quantity: 1, unitPrice: 19.99}
])

// Validate customer data
paymentDebugger.validateCustomerData({
  name: "John Doe",
  email: "john@example.com",
  phone: "(509) 123-4567"
})

// Test edge function connection
await paymentDebugger.testEdgeFunction()
```

### Checkout Page Diagnostics (Dev Only)

In development mode, the checkout page shows a "Payment Diagnostics" section:
1. Expand it
2. Click "Run Diagnostics"
3. It checks all required configuration
4. Shows green ✓ for OK, yellow ⚠️ for warnings, red ✗ for errors

### Browser Network Tab

1. Open DevTools (F12)
2. Go to Network tab
3. Click Pay button
4. Look for POST request to: `/functions/v1/create-square-payment-link`
5. Click on it and check:
   - **Status**: 200 = Good, 400-500 = Problem
   - **Response**: Should have `checkoutUrl` field
   - **Headers**: Authorization header present?

---

## Common Status Codes & Meanings

| Code | Meaning | Solution |
|------|---------|----------|
| 200 | Success | Should redirect to Square |
| 400 | Bad Request | Missing/invalid data |
| 401 | Unauthorized | Wrong API key |
| 403 | Forbidden | Missing permissions |
| 405 | Method Not Allowed | Wrong HTTP method |
| 500 | Server Error | Check edge function logs |
| 503 | Unavailable | Missing env variables |

---

## Most Common Fix

**Problem**: "Payment system temporarily unavailable"

**99% Solution**: Add these to Supabase Edge Function environment:

```
SQUARE_ACCESS_TOKEN
SQUARE_LOCATION_ID
SQUARE_ENVIRONMENT
SUPABASE_SERVICE_ROLE_KEY
SITE_URL
```

After adding, restart the function or redeploy.

---

## Verification Checklist

Before going live:

- [ ] Fill out checkout form completely
- [ ] Open DevTools console (F12)
- [ ] Click Pay button
- [ ] Check for console logs starting with `[CHECKOUT]`
- [ ] No red errors in console
- [ ] Redirected to Square checkout page
- [ ] Can complete payment in Square
- [ ] Redirected back to `/order/complete`
- [ ] Order appears in database

---

## When All Else Fails

1. **Clear Browser Cache**
   - Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
   - Check "Cached images and files"
   - Click Delete

2. **Hard Refresh**
   - Ctrl+F5 (or Cmd+Shift+R on Mac)

3. **Download Debug Logs**
   - Run in console: `paymentDebugger.downloadLogs()`
   - Share with developer

4. **Test in Private/Incognito Mode**
   - Eliminates browser cache issues

5. **Check Supabase Logs**
   - Supabase Dashboard → Edge Functions → Logs
   - Look for errors in real-time

---

## Emergency Contact Info

If payment fails:
- Show error message to customer
- Provide phone number or email to contact support
- Preserve cart for retry
- Log the error for debugging

```typescript
// Add to error handling
const handlePaymentError = (error: string) => {
  console.error('Payment Error:', {
    timestamp: new Date().toISOString(),
    error,
    customerEmail: customerEmail,
    itemCount: items.length,
  });

  // Show user message
  setError(`${error}. Please contact support: (509) XXX-XXXX`);
};
```

---

## Edge Function Test Endpoint

To manually test if the edge function works:

```bash
# Replace these values:
# YOUR_PROJECT_URL: from Supabase dashboard
# YOUR_ANON_KEY: from Supabase dashboard

curl -X POST \
  "https://YOUR_PROJECT_URL/functions/v1/create-square-payment-link" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Test Customer",
    "customerEmail": "test@example.com",
    "customerPhone": "(555) 000-0000",
    "pickupTime": "ASAP",
    "notes": "Test order",
    "couponCode": null,
    "couponDiscountCents": 0,
    "items": [
      {
        "name": "Test Product",
        "quantity": 2,
        "priceCents": 5000
      }
    ]
  }'
```

Success response:
```json
{
  "checkoutUrl": "https://connect.squareup.com/merchant/payment-link?id=..."
}
```

---

## Reference: Full Payment Flow

1. User fills checkout form
2. User clicks "Pay $X.XX" button
3. Frontend validates form
4. Frontend calls `/functions/v1/create-square-payment-link`
5. Edge function creates pickup order in database
6. Edge function creates Square payment link
7. Edge function returns `checkoutUrl`
8. Frontend redirects to Square (window.location.href)
9. User completes payment on Square
10. Square redirects back to `/order/complete`
11. Order completion page processes order
12. Order status updates to "paid"

If any step fails → user sees error message
