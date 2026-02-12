# Customer Spend Tracking System Documentation

## Overview

This system tracks customer lifetime spend, total orders, and integrates with Square for payment processing—similar to Costco's membership tracking model. All analytics and customer intelligence are stored in Supabase, while Square handles payment processing only.

## System Architecture

### Primary Components

1. **Supabase Database** - Customer analytics and order tracking
2. **Square API** - Payment processing and customer record creation
3. **Process Order Edge Function** - Post-payment order processing
4. **Admin Dashboard** - Customer analytics and insights
5. **Customer Account Pages** - Personal spend tracking

## Database Schema

### customer_stats Table

Tracks lifetime spending and order history for each customer.

```sql
CREATE TABLE customer_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  lifetime_spend numeric(10, 2) DEFAULT 0.00 NOT NULL,
  total_orders integer DEFAULT 0 NOT NULL,
  last_order_at timestamptz,
  square_customer_id text UNIQUE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

**Fields:**
- `id` - Primary key
- `user_id` - Foreign key to users table (unique, one-to-one)
- `lifetime_spend` - Total dollar amount spent (cumulative)
- `total_orders` - Count of completed orders
- `last_order_at` - Timestamp of most recent order
- `square_customer_id` - Square customer ID for payment linking
- `created_at` - Account creation date
- `updated_at` - Last update timestamp

**Indexes:**
- `idx_customer_stats_user_id` - User lookup
- `idx_customer_stats_square_customer_id` - Square customer lookup
- `idx_customer_stats_lifetime_spend` - Sorting by spend (DESC)
- `idx_customer_stats_total_orders` - Sorting by order count (DESC)

**Row-Level Security (RLS):**
- Users can view their own stats
- Admins can view all stats
- System can insert/update stats after orders
- Protected by Supabase auth

## Post-Payment Processing Flow

### 1. Checkout Initiation
User completes checkout → redirected to Square payment page

### 2. Payment Completion
After successful payment → user redirected to `/order/complete`

### 3. Order Processing (OrderCompletePage.tsx)
```typescript
// On page load:
1. Check if user is authenticated
2. Retrieve cart items (before clearing)
3. Calculate order total
4. Call process-order edge function
5. Clear cart
6. Display order confirmation
```

### 4. Process Order Edge Function

**Endpoint:** `/functions/v1/process-order`

**Authentication:** Required (JWT token)

**Request Payload:**
```json
{
  "orderTotal": 123.45,
  "orderId": "square_order_id",
  "lineItems": [
    {
      "name": "Product Name",
      "quantity": 2,
      "price": 61.73
    }
  ],
  "customerEmail": "user@example.com",
  "customerName": "John Doe",
  "customerPhone": "555-1234"
}
```

**Processing Steps:**

1. **Authenticate User**
   - Verify JWT token
   - Extract user ID from session

2. **Fetch/Create Customer Stats**
   - Query `customer_stats` table by user_id
   - If not exists, create new record with defaults

3. **Square Customer Creation** (Conditional)
   - If `square_customer_id` is NULL:
     - Call Square API: `POST /v2/customers`
     - Payload: given_name, family_name, email_address, phone_number
     - Store returned customer ID in `square_customer_id` field
   - If `square_customer_id` exists: Skip (prevent duplicates)

4. **Update Customer Stats**
   ```typescript
   lifetime_spend = current_lifetime_spend + orderTotal
   total_orders = current_total_orders + 1
   last_order_at = current timestamp
   updated_at = current timestamp
   ```

5. **Create Order Record**
   - Insert into `orders` table with:
     - Customer details
     - Line items (JSON)
     - Total amount
     - Square order ID
     - Status: 'paid'
     - Fulfillment type: 'pickup'

6. **Return Success Response**
   ```json
   {
     "success": true,
     "lifetime_spend": 246.90,
     "total_orders": 2,
     "square_customer_id": "ABC123XYZ"
   }
   ```

## Square Customer Integration

### Square API Endpoint
`POST /v2/customers`

### Request Format
```json
{
  "idempotency_key": "uuid-v4",
  "given_name": "John",
  "family_name": "Doe",
  "email_address": "john@example.com",
  "phone_number": "555-1234"
}
```

### Response Format
```json
{
  "customer": {
    "id": "ABC123XYZ",
    "given_name": "John",
    "family_name": "Doe",
    "email_address": "john@example.com",
    ...
  }
}
```

### Key Points
- Square customer ID stored in Supabase for linking
- Creation is idempotent (unique per user_id)
- Only created once per customer
- Used for future payment associations

## Admin Dashboard Analytics

### Customer Analytics Tab

**Location:** `/admin/dashboard` → Customer Analytics tab

**Features:**

1. **Summary Statistics**
   - Total Customers: Count of all customer_stats records
   - Total Revenue: Sum of all lifetime_spend values
   - Total Orders: Sum of all total_orders values

2. **Customer Table**
   - Sortable by lifetime spend (highest to lowest by default)
   - Columns:
     - Customer Email
     - Role (admin, business, customer)
     - Lifetime Spend
     - Total Orders
     - Last Order Date
     - Square Customer ID

3. **Data Display**
   - Role badges (color-coded by type)
   - Currency formatting ($XXX.XX)
   - Date formatting (MM/DD/YYYY)
   - Square ID truncation (first 12 chars + "...")
   - "Not linked" indicator for missing Square ID

## Customer Account Dashboard

### Business Account Page

**Location:** `/account/business-account`

**Requirements:** User must have business role

**Display:**

1. **Purchase History Section**
   - Lifetime Spend: $X,XXX.XX
   - Total Orders: X
   - Member Since: YYYY

2. **Discount Rates Section**
   - Chemical discount %
   - Tools discount %
   - Polishers discount %

3. **Account Status**
   - Active/Inactive status
   - Business name
   - Email

### Regular Account Page

**Location:** `/account`

**For Authenticated Users:**

1. **User Profile Card**
   - Email display
   - Account active indicator
   - Sign out button

2. **Purchase History Card** (if stats exist)
   - Lifetime Spend: $X,XXX.XX
   - Total Orders: X
   - Member Since: YYYY

3. **Quick Actions**
   - Order history (coming soon)
   - Business account link (if not logged in)

## Data Flow Diagram

```
┌─────────────┐
│   User      │
│  Checkout   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Square    │
│   Payment   │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│ Order Complete  │
│      Page       │
└──────┬──────────┘
       │
       ▼
┌──────────────────┐
│ Process Order    │
│ Edge Function    │
└──────┬───────────┘
       │
       ├──────────────────┐
       │                  │
       ▼                  ▼
┌──────────────┐   ┌──────────────┐
│  Supabase    │   │    Square    │
│ Update Stats │   │Create Customer│
└──────────────┘   └──────────────┘
```

## Security Considerations

### Authentication
- All order processing requires valid JWT token
- User can only process their own orders
- Admin-only access to analytics dashboard

### Row-Level Security
- Users see only their own stats
- Admins see all stats
- No public access to customer_stats table

### API Security
- Square API keys stored in environment variables
- Service role key used for edge function
- No client-side exposure of sensitive data

### Data Integrity
- Unique constraint on user_id (one stats record per user)
- Unique constraint on square_customer_id (no duplicates)
- Foreign key cascade deletes (cleanup on user deletion)
- Numeric precision for currency (10 digits, 2 decimals)

## Business Rules

### Spending Tracking
1. **Website Orders Only**
   - Only tracks orders placed through the website
   - Does NOT backfill historical Square transactions
   - Does NOT sync external Square sales

2. **Order Counting**
   - Increments by 1 per successful payment
   - Does not count failed/cancelled orders
   - No retroactive adjustments

3. **Square Customer Creation**
   - Created automatically on first order
   - One Square customer per website user
   - Never creates duplicates (checked by user_id)

4. **Data Ownership**
   - Square: Payment data (authoritative source)
   - Supabase: Analytics and loyalty metrics
   - No webhook dependencies

## Error Handling

### Edge Function Errors

1. **Authentication Failure**
   - Return 401 Unauthorized
   - Log error details
   - Do not process order

2. **Database Errors**
   - Log error to console
   - Return 500 with error message
   - Order record may fail (logged)
   - Stats update failure is critical error

3. **Square API Failure**
   - Log error to console
   - Continue processing (non-blocking)
   - square_customer_id remains NULL
   - Retry on next order

4. **Invalid Order Data**
   - Validate orderTotal > 0
   - Check required fields
   - Return 400 Bad Request
   - Do not create stats records

## Testing Scenarios

### Acceptance Criteria

✅ **Test 1: New Customer First Order**
- User completes checkout
- Edge function creates customer_stats record
- lifetime_spend = order total
- total_orders = 1
- Square customer created
- square_customer_id populated

✅ **Test 2: Existing Customer Repeat Order**
- User completes second checkout
- lifetime_spend += order total (cumulative)
- total_orders increments by 1
- square_customer_id unchanged (not recreated)
- last_order_at updated

✅ **Test 3: Square Customer Creation**
- New user completes checkout
- square_customer_id is NULL
- Edge function calls Square API
- Square customer record created
- ID stored in customer_stats

✅ **Test 4: Square Customer Exists**
- Existing user has square_customer_id
- Edge function skips Square API call
- No duplicate customer created
- ID remains unchanged

✅ **Test 5: Admin Dashboard View**
- Admin logs in
- Navigates to Customer Analytics tab
- Sees all customer stats
- Can sort by lifetime spend
- Sees Square customer IDs

✅ **Test 6: Customer Dashboard View**
- Customer logs in
- Navigates to /account
- Sees personal lifetime spend
- Sees total orders
- Sees member since year

## Monitoring & Observability

### Logging

1. **Edge Function Logs**
   - Order processing start/end
   - Square customer creation attempts
   - Database update results
   - Error details with stack traces

2. **Database Logs**
   - Customer stats creation
   - Lifetime spend updates
   - Order count increments
   - Failed transactions

### Metrics to Monitor

- Average order value
- Customer lifetime value distribution
- Order frequency per customer
- Square customer creation success rate
- Edge function execution time
- Database query performance

## Maintenance

### Regular Tasks

1. **Data Validation**
   - Verify lifetime_spend accuracy
   - Check for orphaned customer_stats
   - Validate Square customer ID linkage

2. **Performance Optimization**
   - Monitor index usage
   - Optimize slow queries
   - Review edge function latency

3. **Data Cleanup**
   - Remove test data
   - Archive old orders
   - Maintain data retention policies

## Troubleshooting

### Issue: Customer stats not updating

**Possible Causes:**
- User not authenticated during checkout
- Edge function error
- Database connection failure
- RLS policy blocking update

**Resolution:**
1. Check edge function logs
2. Verify user authentication
3. Test database connection
4. Review RLS policies

### Issue: Square customer not created

**Possible Causes:**
- Square API credentials invalid
- Network connectivity issue
- Invalid customer data
- API rate limit exceeded

**Resolution:**
1. Verify Square API key
2. Check edge function logs
3. Test Square API directly
4. Retry on next order

### Issue: Lifetime spend incorrect

**Possible Causes:**
- Order processed twice
- Cart total calculation error
- Currency conversion issue
- Manual database edit

**Resolution:**
1. Query orders table for duplicates
2. Verify cart total calculation
3. Check edge function logic
4. Audit customer_stats updates

## Future Enhancements

1. **Order History**
   - Display individual orders in customer dashboard
   - Filter by date range
   - Export to CSV

2. **Rewards Program**
   - Points based on lifetime spend
   - Discount tiers
   - Referral bonuses

3. **Analytics Dashboard**
   - Customer segmentation
   - Cohort analysis
   - Revenue trends
   - Retention metrics

4. **Webhooks**
   - Square webhook for payment confirmation
   - Real-time order updates
   - Refund handling

5. **Data Export**
   - Admin export customer data
   - CSV/Excel format
   - Date range filtering

## File Structure

```
project/
├── supabase/
│   ├── functions/
│   │   └── process-order/
│   │       └── index.ts                # Order processing edge function
│   └── migrations/
│       └── 20260207_create_customer_stats.sql  # Database schema
├── src/
│   ├── lib/
│   │   └── supabase.ts                 # Types and client
│   ├── pages/
│   │   ├── OrderCompletePage.tsx       # Post-payment processing
│   │   ├── account/
│   │   │   ├── AccountPage.tsx         # Customer dashboard
│   │   │   └── BusinessAccountPage.tsx # Business dashboard
│   │   └── admin/
│   │       └── AdminDashboard.tsx      # Analytics tab
│   └── contexts/
│       └── AuthContext.tsx             # Authentication state
└── CUSTOMER_SPEND_TRACKING.md          # This file
```

## API Reference

### Process Order Edge Function

**Endpoint:** `POST /functions/v1/process-order`

**Headers:**
```
Authorization: Bearer {jwt_token}
Content-Type: application/json
```

**Request Body:**
```typescript
interface OrderPayload {
  orderTotal: number;          // Total order amount in dollars
  orderId: string;             // Square order ID
  lineItems: Array<{
    name: string;              // Product name
    quantity: number;          // Quantity ordered
    price: number;             // Unit price in dollars
  }>;
  customerEmail?: string;      // Customer email
  customerName?: string;       // Customer full name
  customerPhone?: string;      // Customer phone
}
```

**Response (Success):**
```json
{
  "success": true,
  "lifetime_spend": 246.90,
  "total_orders": 2,
  "square_customer_id": "ABC123XYZ"
}
```

**Response (Error):**
```json
{
  "error": "Error message",
  "detail": "Additional details"
}
```

**Status Codes:**
- `200` - Success
- `400` - Invalid request data
- `401` - Unauthorized (missing/invalid JWT)
- `500` - Server error

## Configuration

### Environment Variables

**Required:**
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SQUARE_ACCESS_TOKEN=your_square_token
SQUARE_ENVIRONMENT=production|sandbox
```

### Supabase Setup

1. Enable authentication
2. Create users table with roles
3. Apply customer_stats migration
4. Configure RLS policies
5. Deploy process-order edge function

### Square Setup

1. Create Square account
2. Get API access token
3. Set environment (production/sandbox)
4. Configure webhook URL (future)

## Support

For issues or questions:
1. Check edge function logs in Supabase dashboard
2. Review database query logs
3. Test Square API connectivity
4. Verify user authentication state
5. Check RLS policy enforcement

## Changelog

### v1.0.0 (2026-02-07)
- Initial implementation
- Customer stats tracking
- Square customer creation
- Admin analytics dashboard
- Customer account displays
- Post-payment processing flow
