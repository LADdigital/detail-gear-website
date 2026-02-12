# Square Payment Integration - Debugging Guide

## Overview
The application uses a multi-layer Square integration:
1. **Frontend**: CheckoutPage (React) collects customer info and cart items
2. **Edge Function**: create-square-payment-link processes the order and creates a Square payment link
3. **Square**: Handles secure payment processing
4. **Redirect**: Returns to `/order/complete` after payment completion

---

## Diagnostic Steps

### Step 1: Verify Browser Console for Errors

1. **Open Developer Tools** (F12 or right-click → Inspect)
2. **Go to Console tab**
3. **Click the Pay button**
4. **Look for errors** such as:
   - `Failed to fetch` - Network connectivity issue
   - `401 Unauthorized` - Auth token issue
   - `500 Server Error` - Backend/Edge Function issue
   - `TypeError: Cannot read property 'checkoutUrl'` - Response format issue

### Step 2: Check Network Requests

1. **Open Network tab** in Developer Tools
2. **Click Pay button**
3. **Look for POST request** to `https://[supabase-url]/functions/v1/create-square-payment-link`
4. **Click on that request** and check:
   - **Status**: Should be `200 OK`
   - **Request Headers**: Should include `Authorization: Bearer [anon_key]`
   - **Request Body**: Should contain customer info, items, and cart data
   - **Response**: Should contain `checkoutUrl` field

### Step 3: Verify Square Payment Link Format

The response should look like:
```json
{
  "checkoutUrl": "https://connect.squareup.com/[payment-link-id]"
}
```

Not:
```json
{
  "error": "Missing customer information"
}
```

### Step 4: Check Browser Security Console

Look for CORS errors or security warnings:
- `Access to XMLHttpRequest from '<origin>' has been blocked by CORS policy`
- Check that request headers include proper CORS headers

---

## Common Causes & Solutions

### Issue 1: Payment Link Not Opening (No Redirect)

**Symptom**: Click Pay → Loading spinner appears → Nothing happens

**Diagnosis**:
```javascript
// This should redirect the user to Square checkout
if (data.checkoutUrl) {
  window.location.href = data.checkoutUrl;  // This line is key
} else {
  setError('Failed to create checkout link.');
}
```

**Common Causes**:
1. **Response doesn't contain `checkoutUrl`**
   - Check edge function response in Network tab
   - Look for `error` field instead

2. **Edge function returning error**
   - Missing environment variables
   - Invalid customer data
   - Stock validation failed

3. **JavaScript error preventing redirect**
   - Browser console shows an exception
   - `window.location.href` assignment fails

**Solution** - Check edge function logs:

```bash
# View Supabase Edge Function logs
# In Supabase Dashboard → Edge Functions → create-square-payment-link → Logs
```

---

### Issue 2: "Missing Customer Information" Error

**Symptom**: Error message appears: "Missing customer information"

**Cause**: Required fields not filled in form

**Solution**:
- Full Name: Must be non-empty text
- Email: Must be valid email format (`user@example.com`)
- Phone: Must be non-empty number
- All fields must be filled before clicking Pay

**Code Check** (CheckoutPage.tsx line 119-134):
```typescript
const nameTrimmed = customerName.trim();
const emailTrimmed = customerEmail.trim();
const phoneTrimmed = customerPhone.trim();

if (!nameTrimmed) { setError('Please enter your name'); return; }
if (!emailTrimmed) { setError('Please enter your email'); return; }
if (!validateEmail(emailTrimmed)) { setError('Please enter a valid email address'); return; }
if (!phoneTrimmed) { setError('Please enter your phone number'); return; }
```

---

### Issue 3: CORS or Security Errors

**Symptom**: Console shows CORS error or `401 Unauthorized`

**Causes**:
1. Invalid Supabase URL
2. Invalid anon key
3. Missing authorization header

**Solution** - Verify environment variables:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**Code Check** (CheckoutPage.tsx line 147-151):
```typescript
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/create-square-payment-link`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    // ...
  }
);
```

---

### Issue 4: Square API Credentials Not Configured

**Symptom**: Error: "Square API credentials not configured" (503 Service Unavailable)

**Cause**: Edge function missing environment variables

**Required Env Variables** (Server-side):
```
SQUARE_ACCESS_TOKEN=sq_live_...or sq_sandbox_...
SQUARE_LOCATION_ID=L...
SQUARE_ENVIRONMENT=sandbox or production
SUPABASE_SERVICE_ROLE_KEY=...
SITE_URL=https://detailgearofyakima.com
```

**Solution**:
1. Go to Supabase Dashboard
2. Navigate to Edge Functions
3. Click on `create-square-payment-link`
4. Click "Settings" button
5. Verify all environment variables are set correctly

---

### Issue 5: Invalid Order Total

**Symptom**: Error: "Invalid order total"

**Cause**: Total calculation error (NaN or negative value)

**Common Reasons**:
- Empty cart
- Invalid item prices
- Tax rate calculation error

**Code Check** (create-square-payment-link/index.ts line 143-155):
```typescript
const subtotalCents = body.items.reduce(
  (sum, item) => sum + item.priceCents * item.quantity,
  0
);

const afterCouponCents = Math.max(0, subtotalCents - couponDiscountCents);
const taxRate = parseFloat(Deno.env.get("CHECKOUT_TAX_RATE") || "0");
const taxCents = Math.round(afterCouponCents * taxRate);
const totalAmount = afterCouponCents + taxCents;

if (isNaN(totalAmount) || totalAmount < 0) {
  return jsonResponse({ error: "Invalid order total" }, 400);
}
```

---

### Issue 6: Stock Validation Failed

**Symptom**: "Update cart to continue" button message

**Cause**: Product out of stock or quantity exceeds available stock

**Solution**:
1. Click the Refresh button next to "Order Summary"
2. Update quantities to match available stock
3. Remove out-of-stock items

**Code Check** (CheckoutPage.tsx line 84):
```typescript
const stockIssueExists = !inventoryLoading && hasAnyStockIssue(items);
```

When `stockIssueExists = true`, the Pay button is disabled.

---

### Issue 7: Payment Link Creation Fails (500 Error)

**Symptom**: Error: "Payment system temporarily unavailable"

**Diagnosis**:
1. Open browser console
2. Find the POST request to create-square-payment-link
3. Check Response tab for details
4. Look for Square API error

**Possible Causes**:
1. **Invalid location_id**: Doesn't exist in Square account
2. **Invalid access token**: Expired or revoked
3. **Square API down**: Temporary service issue
4. **Database error**: Pickup order creation failed

**Solution**:
1. Verify SQUARE_ACCESS_TOKEN is current (not expired)
2. Verify SQUARE_LOCATION_ID matches a location in Square Dashboard
3. Check Supabase database for `pickup_orders` table existence
4. Retry after 30 seconds if it's a temporary issue

---

## Production-Ready Code Solutions

### Solution 1: Enhanced Error Handling in CheckoutPage

```typescript
// CheckoutPage.tsx - Improved error handling

const handleCheckout = async (e: React.FormEvent) => {
  e.preventDefault();

  // ... validation code ...

  setError(null);
  setProcessing(true);

  try {
    // Refresh inventory first
    await refreshInventory();
    if (hasAnyStockIssue(items)) {
      setError('Stock has changed. Please review your cart.');
      setProcessing(false);
      return;
    }

    // Call edge function with proper error handling
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/create-square-payment-link`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerName: nameTrimmed,
          customerEmail: emailTrimmed,
          customerPhone: phoneTrimmed,
          pickupTime,
          notes,
          couponCode: appliedCoupon?.code || null,
          couponDiscountCents: appliedCoupon ? Math.round(couponDiscount * 100) : 0,
          items: items.map((item) => {
            const category = getProductCategory(item.itemId, item);
            const discountInfo = calculateDiscountedPrice(
              item.unitPrice,
              category,
              businessAccount
            );
            return {
              name: item.variantName
                ? `${item.name} - ${item.variantName}`
                : item.name,
              quantity: item.quantity,
              priceCents: Math.round(discountInfo.discountedPrice * 100),
            };
          }),
        }),
      }
    );

    // Parse response
    const data = await response.json();

    // Check for HTTP errors
    if (!response.ok) {
      const errorMsg = data.error || 'Failed to create checkout';
      const detail = data.detail ? ` (${data.detail})` : '';
      setError(`${errorMsg}${detail}`);
      return;
    }

    // Verify checkoutUrl exists
    if (!data.checkoutUrl) {
      setError('Failed to create checkout link. No payment URL returned.');
      return;
    }

    // Redirect to Square (this is the critical line!)
    window.location.href = data.checkoutUrl;

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    setError(`Connection error: ${message}`);
  } finally {
    setProcessing(false);
  }
};
```

### Solution 2: Debugging the Pay Button Event

```typescript
// Add this temporary debugging code to CheckoutPage

const handleCheckout = async (e: React.FormEvent) => {
  e.preventDefault();

  console.log('🔍 PAY BUTTON CLICKED');
  console.log('👤 Customer:', { customerName, customerEmail, customerPhone });
  console.log('🛒 Items:', items);
  console.log('📍 Cart Items:', items.map(i => ({
    name: i.name,
    qty: i.quantity,
    price: i.unitPrice
  })));

  // ... rest of validation ...

  console.log('✅ All validations passed, calling edge function...');

  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/create-square-payment-link`,
      // ... request config ...
    );

    console.log('📡 Response Status:', response.status);
    const data = await response.json();
    console.log('📦 Response Data:', data);

    if (data.checkoutUrl) {
      console.log('🔄 Redirecting to:', data.checkoutUrl);
      window.location.href = data.checkoutUrl;
    } else {
      console.error('❌ No checkoutUrl in response');
      setError('Failed to create checkout link. Please try again.');
    }
  } catch (err) {
    console.error('💥 Error:', err);
    setError('Connection error. Please check your internet and try again.');
  } finally {
    setProcessing(false);
  }
};
```

### Solution 3: Verify Edge Function Works (Postman/cURL)

```bash
# Test edge function directly
curl -X POST \
  "https://your-project.supabase.co/functions/v1/create-square-payment-link" \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "John Doe",
    "customerEmail": "john@example.com",
    "customerPhone": "(509) 123-4567",
    "pickupTime": "ASAP",
    "notes": "",
    "couponCode": null,
    "couponDiscountCents": 0,
    "items": [
      {
        "name": "Product Name",
        "quantity": 1,
        "priceCents": 1999
      }
    ]
  }'
```

Expected response:
```json
{
  "checkoutUrl": "https://connect.squareup.com/merchant/..."
}
```

---

## Testing Checklist

- [ ] Browser console is clean (no errors)
- [ ] Pay button click triggers network request
- [ ] Edge function returns 200 OK with `checkoutUrl`
- [ ] `window.location.href` redirects to Square URL
- [ ] User is taken to Square checkout page
- [ ] Can complete payment in Square
- [ ] Redirected back to `/order/complete`
- [ ] Order appears in database

---

## Environment Variable Verification

### Frontend (.env)
```env
# Required for checkout
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
VITE_CHECKOUT_TAX_RATE=0.0825

# For order management
VITE_SQUARE_LOCATION_ID=L...
```

### Edge Function Server Environment (Supabase Dashboard)

1. Navigate to Edge Functions → create-square-payment-link → Settings
2. Set these variables:

```
SQUARE_ACCESS_TOKEN=sq_live_xxx or sq_sandbox_xxx
SQUARE_LOCATION_ID=L...
SQUARE_ENVIRONMENT=sandbox (for testing) or production
SQUARE_APPLICATION_ID=sq_xxx (optional)
SUPABASE_SERVICE_ROLE_KEY=...
SITE_URL=https://detailgearofyakima.com
CHECKOUT_TAX_RATE=0.0825
```

---

## Monitoring Payment Flow

### Browser Console - Payment Debug Log

Add this code temporarily to monitor the full payment flow:

```typescript
// Add to CheckoutPage.tsx for monitoring
useEffect(() => {
  console.log('🎯 Checkout Page State:');
  console.log('   Items:', items.length);
  console.log('   Subtotal:', subtotal);
  console.log('   Processing:', processing);
  console.log('   Processing: ', processing);
}, [items, subtotal, processing]);
```

### Edge Function Logs

1. Go to Supabase Dashboard
2. Navigate to Edge Functions
3. Click on `create-square-payment-link`
4. Click "Logs" tab
5. Click the "Live" button to see real-time logs
6. Trigger payment to see output

Expected log sequence:
```
[PAYMENT] Customer: John Doe (john@example.com)
[PAYMENT] Items: 3
[PAYMENT] Subtotal: 5999c ($59.99)
[PAYMENT] Tax: 495c ($4.95)
[PAYMENT] Total: 6494c ($64.94)
[PAYMENT] Creating Square Payment Link...
[PAYMENT] Square Response: 200
[PAYMENT] Payment Link URL: https://connect.squareup.com/merchant/...
```

---

## Fallback & Recovery

If payment fails and user doesn't reach Square:

1. **Redirect user to home**: Clear cart, show error
2. **Show support contact**: Provide customer service number
3. **Preserve cart**: Option to retry checkout
4. **Email confirmation**: Send order summary to customer email

```typescript
// Fallback handling
const handleCheckoutError = (error: string) => {
  setError(error);

  // Optional: Send error report to backend
  console.error('Payment Error:', {
    timestamp: new Date().toISOString(),
    customer: customerEmail,
    error: error,
    items: items.length,
  });
};
```

---

## Quick Reference: Common HTTP Status Codes

| Status | Meaning | Solution |
|--------|---------|----------|
| 200 | Success | Should redirect to Square |
| 400 | Bad Request | Invalid customer data or cart empty |
| 401 | Unauthorized | Check API keys |
| 403 | Forbidden | Insufficient permissions |
| 405 | Method Not Allowed | Wrong HTTP method used |
| 500 | Server Error | Check edge function logs |
| 503 | Service Unavailable | Missing environment variables |
| CORS Error | Cross-Origin Issue | Check authorization header |

---

## Support & Resources

- **Square Docs**: https://developer.squareup.com/docs/online-checkout
- **Supabase Docs**: https://supabase.com/docs/guides/functions
- **Payment Debugging**: Check browser console → Network → Response tab
- **Edge Function Logs**: Supabase Dashboard → Edge Functions → Logs
