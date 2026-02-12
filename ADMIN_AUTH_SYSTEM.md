# Admin Authentication & Access Control System

## Overview

Secure admin authentication system that protects all admin pages behind role-based access control. Admins are created manually in the database and cannot sign up publicly.

## Security Architecture

### Authentication Flow
```
Admin Visit /admin
    ↓
Check Authentication
    ↓
Is logged in? → No → Redirect to /admin/login
    ↓ Yes
Check Role
    ↓
Role = 'admin'? → No → Redirect to /
    ↓ Yes
Allow Access to Admin Panel
```

### Key Principles
- **Role-based access control** - Only `admin` role can access /admin routes
- **No public signup** - Admins created manually in database only
- **Session-based auth** - Uses Supabase authentication sessions
- **Protected routes** - All admin pages guarded by AuthLayout
- **Clean redirects** - Non-admins redirected to home, logged-out redirected to login

## Database Schema

### Users Table (Existing)
```sql
CREATE TABLE users (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  email text UNIQUE NOT NULL,
  role text DEFAULT 'customer' CHECK (role IN ('admin', 'business', 'customer')),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

### Creating an Admin User

**Option 1: Direct SQL**
```sql
INSERT INTO auth.users (email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES (
  'admin@example.com',
  crypt('secure_password_here', gen_salt('bf')),
  now(),
  now(),
  now()
);

-- Get the user ID from auth.users
SELECT id FROM auth.users WHERE email = 'admin@example.com';

-- Create matching user profile with admin role
INSERT INTO users (id, email, role)
VALUES ('<user_id>', 'admin@example.com', 'admin');
```

**Option 2: Supabase Dashboard**
1. Go to Authentication → Users
2. Create new user with email and password
3. In SQL Editor, update users table:
```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

## Component Architecture

### AuthContext (Existing, Enhanced)
**File:** `src/contexts/AuthContext.tsx`

**Key Functions:**
- `signIn(email, password)` - Login with email/password
- `signOut()` - Logout and clear session
- `isAdmin` - Boolean check for admin role

**Key Data:**
- `user` - Current user profile including role
- `loading` - Auth initialization state

### AdminLayout (Protected Routes)
**File:** `src/components/admin/AdminLayout.tsx`

**Features:**
- Checks if user is authenticated
- Checks if user role is 'admin'
- Redirects to /admin/login if not authenticated
- Redirects to / if authenticated but not admin
- Shows loading spinner while checking auth
- Wraps all admin routes

```typescript
useEffect(() => {
  if (loading) return;

  if (!user) {
    navigate('/admin/login');  // Not logged in
    return;
  }

  if (!isAdmin) {
    navigate('/');  // Logged in but not admin
    return;
  }
}, [user, isAdmin, loading, navigate]);
```

### AdminNavigation (Admin Sidebar)
**File:** `src/components/admin/AdminNavigation.tsx`

**Features:**
- Shows current admin email
- Navigation links to all admin pages
- Sign out button
- Active page indicator

**Admin Routes:**
- Dashboard (`/admin`)
- Applications (`/admin/applications`)
- Customers (`/admin/customers`)
- Orders (`/admin/orders`)
- Settings (`/admin/settings`)

### AdminLoginPage
**File:** `src/pages/admin/AdminLoginPage.tsx`

**Features:**
- Clean, professional login interface
- Email and password inputs
- Error handling for invalid credentials
- Redirect to dashboard on success
- "Authorized personnel only" message
- Loading state during sign-in

## Admin Routes

### Protected Routes (All inside AdminLayout)
```
/admin/login           ← NOT protected (login page)
/admin                 ← Protected (dashboard)
/admin/applications    ← Protected (view/manage applications)
/admin/customers       ← Protected (view customers)
/admin/orders          ← Protected (view/manage orders)
/admin/settings        ← Protected (admin settings)
```

## Admin Dashboard

### Dashboard Metrics
- **Pending Applications** - Applications awaiting review
- **Approved Applications** - Approved business accounts
- **Active Customers** - Active business customers
- **Total Orders** - All orders placed
- **Total Revenue** - Sum of all order values
- **Average Order Value** - Revenue / order count
- **Approval Rate** - Approved / total applications
- **Average Lifetime Spend** - Revenue / active customers

### Recent Activity
- Shows recent applications and their status
- Timestamp of each activity
- Useful for quick overview

## Admin Pages

### Applications Management
- View all business applications
- Filter by status (pending, approved, rejected)
- Click to view full application details
- Approve/reject applications
- Add internal notes
- See contact information
- View business details

### Customers Page
- View all business customers
- See lifetime spend per customer
- Total orders per customer
- Discount profiles assigned
- Account status (active/suspended)
- Search and filter capabilities

### Orders Page
- View all orders
- Filter by status (pending, paid, fulfilled)
- See customer information and business flag
- View order items and totals
- Show discount amounts per order
- Update order status inline
- Search and filter

### Settings Page
- Admin preferences
- System configuration
- Security settings

## Access Control Implementation

### Route Protection
**In App.tsx:**
```typescript
<Route path="/admin/login" element={<AdminLoginPage />} />
<Route element={<AdminLayout />}>
  <Route path="/admin" element={<AdminDashboard />} />
  {/* All other admin routes */}
</Route>
```

**AdminLayout Check:**
```typescript
const { user, isAdmin, loading } = useAuth();

if (loading) return <LoadingScreen />;
if (!user) navigate('/admin/login');
if (!isAdmin) navigate('/');
```

### Page-Level Protection
Individual admin pages can also check:
```typescript
const { user } = useAuth();

if (user?.role !== 'admin') {
  return <AccessDenied />;
}
```

## Security Best Practices

### 1. No Admin Data in Page Source
- Admin content only renders after auth check
- Loading state shown while verifying
- Null returned if auth fails

### 2. Session Management
- Sessions managed by Supabase auth
- Auto-refresh on page load
- Sign out clears all auth data

### 3. Role-Based Access
- Role checked in AuthContext
- Double-checked in AdminLayout
- Individual pages can add extra checks

### 4. No Public Endpoints
- Admin pages have 404 redirects if not authenticated
- Login page is only admin URL without protection
- All other URLs require auth + admin role

### 5. Password Security
- Passwords hashed by Supabase
- No plaintext storage
- Salt-based encryption (bcrypt)

## Admin Workflow

### 1. Admin Login
```
Navigate to /admin
→ Redirected to /admin/login
→ Enter credentials
→ Click "Sign In"
→ Redirected to /admin dashboard
```

### 2. Review Applications
```
Click "Applications" in sidebar
→ See pending applications
→ Click application to view details
→ Approve or reject
→ Add notes
→ Status updates immediately
```

### 3. Manage Discounts
```
Click "Customers" in sidebar
→ See all business customers
→ View discount profiles
→ Edit discounts
→ See impact on lifetime spend
```

### 4. Track Orders
```
Click "Orders" in sidebar
→ View all orders
→ Filter by status
→ Update order fulfillment status
→ See business orders flagged
→ View discount totals
```

### 5. Sign Out
```
Click "Sign Out" in sidebar
→ Session cleared
→ Redirected to /admin/login
→ All admin data removed
```

## Authentication State Diagram

```
┌─────────────────────┐
│  Not Authenticated  │
│                     │
│  user = null        │
│  isAdmin = false    │
└──────────┬──────────┘
           │ Sign In
           ↓
┌─────────────────────┐
│  Authenticated      │
│  Non-Admin          │
│                     │
│  user ≠ null        │
│  isAdmin = false    │
└──────────┬──────────┘
           │ Not allowed
           ↓ to /admin
┌─────────────────────┐
│  Authenticated      │
│  Admin              │
│                     │
│  user ≠ null        │
│  isAdmin = true     │
└──────────┬──────────┘
           │ Full access
           ↓ to /admin/*
┌─────────────────────┐
│  Admin Dashboard    │
│  & All Admin Pages  │
└─────────────────────┘
```

## Error Handling

### Authentication Errors
- **Invalid credentials** - "Login failed" message displayed
- **Network errors** - "Login failed" message displayed
- **Session expired** - Redirects to login on next /admin access

### Authorization Errors
- **Not logged in** - Redirected to /admin/login
- **Wrong role** - Redirected to home page /
- **Account inactive** - Can be handled with custom logic

## Testing Admin Access

### Test 1: Non-Admin Blocked
1. Create regular user (customer role)
2. Login as that user
3. Try to access /admin
4. Should be redirected to /

### Test 2: Admin Access Allowed
1. Create admin user (admin role)
2. Login as that user
3. Access /admin
4. Should load dashboard

### Test 3: Login Page Public
1. Not logged in
2. Access /admin/login
3. Should load login page

### Test 4: Not Logged In Blocked
1. Ensure logged out
2. Try to access /admin
3. Should redirect to /admin/login

## Deployment Considerations

### Environment Setup
- Supabase project must be configured
- Auth enabled in Supabase settings
- At least one admin user created

### Admin User Creation
- Done manually via Supabase dashboard or SQL
- No public signup form for admins
- Email must be unique
- Password must be secure

### Session Duration
- Default Supabase session: 1 hour
- Auto-refresh on tab activity
- Expired sessions redirect to login

## Future Enhancements

- Two-factor authentication for admins
- Admin activity logging
- IP whitelisting for admins
- Session timeout customization
- Admin role granularity (super-admin, reviewer, etc.)
- Email alerts for critical admin actions
