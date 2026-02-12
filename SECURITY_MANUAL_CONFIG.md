# Manual Supabase Configuration Steps

Two security features require manual configuration in the Supabase dashboard. Follow these steps to complete the security fixes.

---

## Step 1: Enable Leaked Password Protection

**Why:** Prevents users from using passwords that have appeared in known data breaches.

**Steps:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to: **Settings** (gear icon in left sidebar)
4. Click: **Authentication**
5. Scroll to: **Password Settings**
6. Toggle: **Prevent use of compromised passwords** → ON
7. Click: **Save**

**What it does:**
- Checks new passwords against HaveIBeenPwned.org database
- Rejects passwords that have been compromised in data breaches
- Applies to all new registrations and password changes

**Security Impact:** HIGH - Blocks a significant attack vector

---

## Step 2: Update Auth Connection Strategy

**Why:** Improves Auth server scalability and performance under high load.

**Steps:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to: **Settings** → **Database**
4. Scroll to: **Connection Pooling**
5. Find: **Auth Server** section
6. Current setting: `Max connections: 10`
7. Change to: **Percentage-based allocation**
   - Click the dropdown or "Configure"
   - Set percentage to: `30%` (or higher if needed)
8. Click: **Save** or **Apply**

**What it does:**
- Changes from fixed 10 connections to dynamic percentage
- As database grows, Auth automatically gets more connections
- Prevents Auth bottlenecks under high load

**Recommended Percentages:**
- Small projects: 20-30%
- Medium projects: 30-40%
- Large projects: 40-50%

**Security Impact:** MEDIUM - Prevents denial of service from connection exhaustion

---

## Verification Checklist

After applying both settings, verify they're active:

### Verify Leaked Password Protection
1. Go to: **Authentication** → **Password Settings**
2. Confirm: "Prevent use of compromised passwords" is **enabled**

### Verify Auth Connection Strategy
1. Go to: **Database** → **Connection Pooling**
2. Confirm: Auth server uses **percentage-based allocation**
3. Note: The percentage you configured

---

## If You Need to Revert

### Disable Leaked Password Protection
1. Settings → Authentication → Password Settings
2. Toggle off: "Prevent use of compromised passwords"
3. Note: Existing compromised passwords won't be removed from active sessions

### Revert to Fixed Connection Allocation
1. Settings → Database → Connection Pooling
2. Change Auth server back to: "10 connections"
3. Note: This is not recommended for production

---

## Troubleshooting

### Users seeing "weak password" errors
- This is expected after enabling compromised password checking
- Users should choose a different password
- This is working correctly

### Auth performance issues
- If increasing Auth connection percentage, start with 30%
- Monitor for a few days
- Adjust up if needed (max ~50% recommended)
- Go back to dashboard to check connection usage stats

### Settings not saving
- Try refreshing the page
- Check that you have admin access to the project
- Verify the project is not being accessed by others simultaneously

---

## Timeline

These settings are:
- **Optional but Recommended**: Neither is strictly required for the app to function
- **Security Best Practices**: Both significantly improve security posture
- **Zero Breaking Changes**: Implementing them won't break any existing functionality
- **Immediate Effect**: Changes take effect immediately after saving

---

## Recommended Implementation

**Timing**: Implement during maintenance window or off-peak hours

**Order**:
1. First: Enable Leaked Password Protection (no side effects)
2. Second: Update Auth Connection Strategy (minimal impact)

**Monitoring**: Check Supabase logs 5 minutes after each change

---

## Support

If you encounter issues:
1. Check [Supabase Docs](https://supabase.com/docs)
2. Visit [Supabase Status Page](https://status.supabase.com)
3. Contact Supabase Support

---

## Security Checklist

After completing all fixes:

- [x] Database migration applied
- [x] RLS policies optimized and secured
- [x] Unused indexes removed
- [ ] Leaked password protection enabled
- [ ] Auth connection strategy updated to percentage-based

**Next Review:** 30 days from deployment
