# Square Payment Debugging - Quick Start

## 🎯 Fastest Way to Fix Payment Issues

### Step 1: Open Browser Console
Press **F12** on your keyboard (or Cmd+Option+I on Mac)

### Step 2: Go to Checkout Page
Navigate to `/checkout` and fill out the form

### Step 3: Watch the Logs
When you click "Pay", you'll see messages like:
```
[CHECKOUT] Starting payment process...
[CHECKOUT] Customer: {name, email}
[CHECKOUT] Items count: 3
```

If you see an error, continue to Step 4.

### Step 4: Diagnose the Problem

**In development mode** (localhost):
1. Look for "Payment Diagnostics (Dev)" panel on checkout page
2. Click to expand it
3. Click "Run Diagnostics" button
4. It will show ✅ for OK or ❌ for problems

**Or use the console**:
```javascript
// One command to check everything
paymentDebugger.checkEnvironment()
```

---

## ❌ Common Errors & Quick Fixes

### "Failed to create checkout"
**Check**: Is the edge function responding?
```javascript
await paymentDebugger.testEdgeFunction()
```

If fails → Check Supabase edge function environment variables:
- `SQUARE_ACCESS_TOKEN`
- `SQUARE_LOCATION_ID`
- `SQUARE_ENVIRONMENT`

### "Missing customer information"
**Check**: Fill in ALL form fields:
- ✅ Full Name
- ✅ Email (must have @)
- ✅ Phone Number
- ✅ Pickup Time

### "Missing required environment variables" (503 error)
**Check**: Edge function environment is not set up

In Supabase Dashboard:
1. Go to Edge Functions
2. Click `create-square-payment-link`
3. Click Settings ⚙️
4. Add these variables:
   - `SQUARE_ACCESS_TOKEN`
   - `SQUARE_LOCATION_ID`
   - `SQUARE_ENVIRONMENT` (sandbox or production)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SITE_URL`

### "Update cart to continue"
**Check**: Stock availability

Click the Refresh button next to "Order Summary" to check current stock levels.

### "Payment system temporarily unavailable"
**Check**: Square API is responding

In Supabase Dashboard → Edge Functions → `create-square-payment-link` → Logs

Look for red error messages showing what Square returned.

---

## 🔧 Developer Console Commands

Copy and paste these in the browser console (F12 → Console tab):

### Check Configuration
```javascript
paymentDebugger.checkEnvironment()
```
Shows: `{supabaseUrl: true, supabaseKey: true, taxRate: true}`

### Test Backend Connection
```javascript
await paymentDebugger.testEdgeFunction()
```
Shows: `{success: true, statusCode: 200}` or error details

### Validate Cart Data
```javascript
paymentDebugger.validateCartData(items)
```
Shows: `{valid: true, errors: []}` or list of problems

### Validate Customer Info
```javascript
paymentDebugger.validateCustomerData({
  name: "John Doe",
  email: "john@example.com",
  phone: "(555) 123-4567"
})
```
Shows: `{valid: true, errors: []}` or list of problems

### Get All Logs
```javascript
paymentDebugger.getLogs()
```
Returns: Array of all payment events

### Download Debug File
```javascript
paymentDebugger.downloadLogs()
```
Downloads: `payment-debug-[timestamp].json` with full details

---

## 📋 Verification Checklist

Before clicking Pay:

- [ ] Form completely filled out
- [ ] Email looks valid (has @)
- [ ] Cart has items
- [ ] Items show green "In Stock" badges
- [ ] Open console to see logs

After clicking Pay:

- [ ] Console shows `[CHECKOUT]` messages
- [ ] No red errors in console
- [ ] Response status is 200 (not 400/500)
- [ ] Redirected to Square checkout page
- [ ] Square page loads successfully

---

## 🚨 If It Still Fails

1. **Take a screenshot** of the error message
2. **Download debug logs**:
   ```javascript
   paymentDebugger.downloadLogs()
   ```
3. **Open the downloaded file** to see full details
4. **Share with developer** along with:
   - Screenshot of error
   - Debug log file
   - Browser (Chrome, Firefox, Safari, etc.)
   - What form data you entered

---

## 🔍 View Edge Function Logs

1. Go to Supabase Dashboard
2. Click "Edge Functions" in left sidebar
3. Click `create-square-payment-link`
4. Click "Logs" tab
5. Click "Live" button to see real-time logs
6. Try payment again
7. Watch for logs starting with `[PAYMENT]`

Example successful log:
```
[PAYMENT] Customer: John Doe (john@example.com)
[PAYMENT] Items: 2
[PAYMENT] Total: 6494c ($64.94)
[PAYMENT] Payment Link URL: https://connect.squareup.com/...
```

Example error log:
```
[PAYMENT] Failed to create pickup order: database error details
```

---

## 🎓 Understanding Payment Flow

```
1. You fill form and click "Pay"
        ↓
2. Frontend validates your data
        ↓
3. Frontend calls edge function (backend)
        ↓
4. Edge function validates and calculates totals
        ↓
5. Edge function creates order record in database
        ↓
6. Edge function calls Square API
        ↓
7. Square returns payment link URL
        ↓
8. Frontend redirects you to Square
        ↓
9. You complete payment on Square
        ↓
10. Square redirects back to our site
        ↓
11. Order completion page shows success
```

If it stops at any step, console logs will show which step failed.

---

## ⚡ Most Common Fix

If you see: **"Missing required environment variables" (503 error)**

The fix is almost always: **Add `SQUARE_ACCESS_TOKEN` to edge function**

1. Go to Supabase Dashboard
2. Edge Functions → create-square-payment-link
3. Click Settings ⚙️
4. Add: `SQUARE_ACCESS_TOKEN=sq_...` (get from Square Dashboard)
5. Click Save
6. Try payment again

---

## 📞 When to Contact Support

Share these details when reporting an issue:

**Required**:
- [ ] Error message shown to user
- [ ] Browser console screenshot (F12)
- [ ] Network tab response (F12 → Network tab)
- [ ] Debug log file (`paymentDebugger.downloadLogs()`)

**Helpful**:
- [ ] Browser name and version
- [ ] Device type (mobile/desktop)
- [ ] Country/timezone
- [ ] Time issue occurred

---

## 🛠️ Tools You Have Available

### In Checkout Form
- **Payment Diagnostics panel** (bottom, dev mode only)
- Click to expand and run diagnostics
- Shows ✅ or ❌ for each check

### In Browser Console (F12)
```javascript
paymentDebugger.checkEnvironment()          // Check config
paymentDebugger.testEdgeFunction()          // Test connection
paymentDebugger.validateCartData()          // Validate cart
paymentDebugger.validateCustomerData()      // Validate info
paymentDebugger.getLogs()                   // View all logs
paymentDebugger.downloadLogs()              // Export logs
```

### In Supabase Dashboard
- Edge Functions → Logs
- See real-time logs from backend
- Errors with full stack traces

### In Browser Network Tab (F12)
- Watch requests as they happen
- See response from edge function
- Check HTTP status codes

---

## ✅ Success Indicators

When payment works correctly, you'll see:

1. **Console**:
   ```
   [CHECKOUT] Redirecting to Square checkout...
   ```

2. **Browser**:
   - Page changes to Square checkout
   - Shows order total and items
   - Payment form appears

3. **After Payment**:
   - Square confirms payment
   - Redirected back to site
   - Order completion page shows

4. **Database**:
   - Order saved with "paid" status
   - Customer stats updated
   - Cart cleared

---

## 🚀 Next: Production Deployment

Once everything works:

1. **Set environment to production**:
   - `SQUARE_ENVIRONMENT=production`
   - `SQUARE_ACCESS_TOKEN=sq_live_...` (production token)

2. **Update site URL**:
   - `SITE_URL=https://detailgearofyakima.com`

3. **Remove dev tools** (optional):
   - PaymentDiagnostics only shows in dev mode
   - All console logs remain

4. **Test with real customer**:
   - Have someone try the full flow
   - Verify email received
   - Confirm order appears

5. **Monitor ongoing**:
   - Check Supabase logs daily
   - Watch for error patterns
   - Keep support procedures ready

---

## 📚 Full Documentation

For more details, see:
- **SQUARE_PAYMENT_QUICK_FIX.md** - Specific error fixes
- **SQUARE_PAYMENT_DEBUGGING_GUIDE.md** - Detailed diagnostic steps
- **SQUARE_PAYMENT_ARCHITECTURE.md** - System design
- **SQUARE_DEBUGGING_IMPLEMENTATION_SUMMARY.md** - What was implemented

---

## 💡 Pro Tips

✅ Always start with the console - it tells you everything
✅ Download logs BEFORE closing the browser
✅ Check edge function logs in Supabase for backend issues
✅ Network tab shows exact request/response details
✅ Diagnostics panel instantly identifies configuration problems
✅ Environment variables are the #1 cause of "unavailable" errors
✅ Form validation happens first - fill all fields completely

---

## 🎯 30-Second Troubleshooting

1. **Open console (F12)**
2. **Click Pay**
3. **Look for errors in console**
4. **If none found, run**: `await paymentDebugger.testEdgeFunction()`
5. **Check Supabase edge function logs**
6. **Reference SQUARE_PAYMENT_QUICK_FIX.md for your error**

Done! Either issue is fixed or you have enough info to report it.
