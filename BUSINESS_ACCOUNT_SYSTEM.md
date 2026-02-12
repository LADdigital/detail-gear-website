# Business Account System Documentation

## Overview

This document describes the complete Business Customer Account system implemented for Detail Gear. The system allows businesses to apply for accounts, receive approval from admins with custom discount tiers, set their passwords, and enjoy business pricing when logged in.

## System Architecture

### Database Schema

#### 1. **users** Table
Stores user profiles with role-based access control.

```sql
- id: uuid (references auth.users)
- email: text (unique)
- role: 'admin' | 'business' | 'customer' (default: 'customer')
- is_active: boolean (default: true)
- created_at: timestamp
- updated_at: timestamp
```

**RLS Policies:**
- Users can view their own profile
- Admins can view and update all users

#### 2. **business_applications** Table
Stores business account applications from the form submission.

```sql
- id: uuid (primary key)
- business_legal_name: text
- dba_name: text (optional)
- business_type: text (mobile-detailing, detail-shop, dealership, fleet-commercial, other)
- primary_contact_name: text
- email: text
- phone: text
- years_in_business: integer
- estimated_monthly_volume: text
- short_business_description: text
- reseller_permit_url: text (optional, file URL)
- status: 'pending' | 'approved' | 'rejected' (default: pending)
- submitted_at: timestamp
- reviewed_at: timestamp (nullable)
- reviewed_by: uuid (foreign key to users.id)
```

**RLS Policies:**
- Anyone can view applications (no auth required)
- Admins can update applications (approve/reject)

#### 3. **business_accounts** Table
Stores approved business accounts with custom discount tiers.

```sql
- id: uuid (primary key)
- user_id: uuid (foreign key to users.id, unique)
- application_id: uuid (foreign key to business_applications.id)
- business_name: text
- discount_chemicals: integer (0-100, percentage)
- discount_tools: integer (0-100, percentage)
- discount_polishers: integer (0-100, percentage)
- approved_at: timestamp
- notes: text (admin-only internal notes)
- is_active: boolean (default: true)
- created_at: timestamp
- updated_at: timestamp
```

**RLS Policies:**
- Users can view their own business account
- Admins can view and update all accounts

## Authentication Flow

### 1. Application Submission
- User fills out Business Application form at `/account/business`
- Form submits to Make.com webhook with multipart/form-data
- Application stored in `business_applications` table with status='pending'
- User is redirected to confirmation page

### 2. Admin Review
- Admin navigates to `/admin/dashboard`
- Admin views pending applications and reviews details
- Admin sets custom discount rates:
  - Chemical discount (0-100%)
  - Tools discount (0-100%)
  - Polishers discount (0-100%)
- Admin can add internal notes
- Admin clicks "Approve"

### 3. Account Creation (Admin Approval)
When admin approves an application:
1. Create auth user with temporary password
2. Create user profile with role='business'
3. Create business_accounts record with discount tiers
4. Update application status='approved'
5. Send password setup email (manual process)

### 4. Password Setup
- User receives email invite to set password
- User navigates to `/account/set-password`
- User sets new password (minimum 8 characters)
- User can now log in with email and password

### 5. Business Login & Shopping
- User logs in at `/account/login` with email and password
- User redirected to `/account/business-account`
- Business account dashboard shows:
  - Business name and contact info
  - Current discount rates (chemicals, tools, polishers)
  - Account status (active/inactive)
  - Member since date
- User can navigate to shop with discounts applied
- Discounts are shown on product cards and checkout

## Authentication System

### Auth Context (`src/contexts/AuthContext.tsx`)

Provides global authentication state:

```typescript
{
  user: UserProfile | null,
  loading: boolean,
  isAdmin: boolean,
  isBusiness: boolean,
  signUp: (email: string, password: string) => Promise<void>,
  signIn: (email: string, password: string) => Promise<void>,
  signOut: () => Promise<void>,
  resetPassword: (email: string) => Promise<void>,
}
```

### Usage

```typescript
import { useAuth } from './contexts/AuthContext';

function MyComponent() {
  const { user, isAdmin, isBusiness, signOut } = useAuth();

  if (isAdmin) {
    // Show admin controls
  }

  if (isBusiness) {
    // Show business features
  }
}
```

## Pages & Routes

### User Pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/account/business` | BusinessPage | Business application form |
| `/account/login` | LoginPage | Email/password login |
| `/account/register` | RegisterPage | New customer registration |
| `/account/set-password` | SetPasswordPage | Password setup for approved business users |
| `/account/business-account` | BusinessAccountPage | Business account dashboard |
| `/business-application-submitted` | BusinessApplicationSubmittedPage | Confirmation after application |

### Admin Pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/admin/dashboard` | AdminDashboard | Application review & account management |

## Admin Dashboard Features

### Tab 1: Pending Applications
- Lists all pending applications
- Click to view full details
- Review application information
- Set discount rates:
  - Chemical discount (default: 20%)
  - Tools discount (default: 15%)
  - Polishers discount (default: 5%)
- Add internal notes
- Approve or reject button

### Tab 2: Approved Applications
- Shows list of applications with status='approved'
- Basic details displayed

### Tab 3: Manage Accounts
- Lists all active business accounts
- Edit discount percentages in real-time
- View account status
- Toggle active/inactive
- View admin notes

## Discount System

### Discount Categories

Products are categorized for different discount rates:

1. **Chemicals** - Professional detailing chemicals (discount_chemicals %)
2. **Tools** - Tools and accessories (discount_tools %)
3. **Polishers** - High-end polishing equipment (discount_polishers %)
4. **Other** - Miscellaneous products (no discount)

### Discount Application

When a logged-in business user shops:

1. Cart fetches user's business account
2. For each item, determine category
3. Apply applicable discount percentage
4. Display discounted price to user
5. Store discount in cart state

### Discount Service (`src/lib/discounts.ts`)

```typescript
// Get business account discounts
const account = await getBusinessAccountDiscounts(userId);

// Calculate discounted price
const discount = calculateDiscountedPrice(price, category, account);
// Returns: { discountedPrice, discountPercentage, discountAmount, originalPrice }

// Apply discounts to all cart items
const discountedItems = applyDiscountsToLineItems(cartItems, account);
```

## Integration Points

### 1. Business Form to Webhook
- Form at `/account/business` submits multipart/form-data to Make.com webhook
- All required fields must be filled
- Terms checkbox must be checked
- Optional PDF upload
- Redirect to confirmation page on success

### 2. Cart Integration
- CartContext now tracks businessDiscounts
- Use `useBusinessDiscounts()` hook to get discount tiers
- Call `cart.setBusinessDiscounts(discounts)` to apply
- Display discount badge: "Business Pricing Applied"

### 3. Checkout Integration
- Before checkout, fetch business account discounts
- Apply discounts to line items if user is logged-in business
- Show original vs. discounted prices
- Note: Square charges final price (discounts are UI-only)

## Security Features

### Row-Level Security (RLS)
- All tables have RLS enabled
- Users can only view/edit their own data
- Admins can view/edit all data
- Unauthenticated users limited to viewing applications

### Authentication
- Passwords hashed by Supabase Auth
- Email/password authentication only
- No magic links or social auth
- One-time password setup after approval

### Admin Protection
- Admin dashboard requires isAdmin=true
- Admin operations checked server-side
- Database policies enforce authorization
- No public access to sensitive endpoints

## Implementation Checklist

### Database Setup
- [x] Create users table with RLS
- [x] Create business_applications table with RLS
- [x] Create business_accounts table with RLS
- [x] Set up foreign key relationships
- [x] Create indexes on frequently queried columns

### Authentication
- [x] Set up Supabase Auth client
- [x] Create AuthContext for global state
- [x] Implement useAuth hook
- [x] Handle auth state changes

### User Flows
- [x] Application form with webhook integration
- [x] Password setup page for approved users
- [x] Login page for business users
- [x] Business account dashboard
- [x] Sign out functionality

### Admin Features
- [x] Admin dashboard with role protection
- [x] Application review interface
- [x] Approval flow with discount configuration
- [x] Business account management
- [x] Real-time discount editing

### Discount System
- [x] Discount service with category-based rates
- [x] Cart integration for discount display
- [x] Business user hook for discount access
- [x] Price calculation with discounts

## Testing the System

### 1. Submit Application
1. Navigate to `/account/business`
2. Fill all required fields
3. Check terms checkbox
4. Submit form
5. Should redirect to confirmation page

### 2. Admin Approval
1. Navigate to `/admin/dashboard`
2. Go to "Pending Applications" tab
3. Click on an application
4. Set discount percentages
5. Click "Approve Application"
6. Should return to pending list (now approved)

### 3. Business Login
1. Navigate to `/account/login`
2. Use approved account email
3. Click "Set Password" link (or directly go to `/account/set-password`)
4. Set password
5. Log in with email and password
6. Should see business account dashboard

### 4. View Discounts
1. After logging in as business user
2. Navigate to `/account/business-account`
3. Should see:
   - Business name
   - Active status
   - Discount rates (chemicals, tools, polishers)
   - Member since date

### 5. Shop with Discounts
1. While logged in as business user
2. Navigate to `/shop`
3. Products in applicable categories should show:
   - Original price (strikethrough)
   - Discounted price
   - "Business Pricing" badge

## Future Enhancements

- Email integration for password setup invites
- Batch approval of multiple applications
- Discount tier templates (bronze, silver, gold)
- Application history and status tracking
- Discount usage analytics
- Export applications to CSV
- Custom discount end dates
- Team member management (multiple users per account)

## Troubleshooting

### Issue: Can't log in as business user
- Verify email is in users table with role='business'
- Check business_accounts record exists and is_active=true
- Verify password was set in Supabase Auth

### Issue: Discounts not showing
- Verify user is logged in (check useAuth())
- Verify business_accounts record exists for user
- Check product category matches discount category
- Verify discount percentage > 0

### Issue: Admin dashboard access denied
- Check users table for admin role
- Verify RLS policies allow admin user
- Check browser console for errors

## File Structure

```
src/
├── contexts/
│   └── AuthContext.tsx          # Global auth state
├── lib/
│   ├── supabase.ts              # Supabase client & types
│   └── discounts.ts             # Discount calculation logic
├── hooks/
│   └── useBusinessDiscounts.ts  # Hook for discount access
├── pages/
│   ├── account/
│   │   ├── BusinessPage.tsx              # Application form
│   │   ├── SetPasswordPage.tsx           # Password setup
│   │   ├── BusinessAccountPage.tsx       # Account dashboard
│   │   ├── LoginPage.tsx                 # Email/password login
│   │   └── RegisterPage.tsx              # Customer registration
│   ├── admin/
│   │   └── AdminDashboard.tsx            # Admin controls
│   └── BusinessApplicationSubmittedPage.tsx
└── cart/
    └── CartContext.tsx          # Cart with discount support
```

## API Endpoints Used

### Supabase Tables
- `users` - User profiles with roles
- `business_applications` - Application submissions
- `business_accounts` - Approved accounts with discounts

### Webhooks
- Make.com webhook - Receives application submissions

## Notes

- All timestamps use UTC (Supabase default)
- Discount percentages are integers (0-100)
- No automatic approval - all manual admin review
- Passwords must be 8+ characters
- Business users cannot shop without setting password
- Discounts are UI-only - Square charges full price
- Applications cannot be re-submitted with same email
