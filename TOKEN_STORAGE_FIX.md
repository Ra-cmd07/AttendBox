# Token Storage Fix - Session Token Issue Resolved

## Problem
After successful OTP verification (200 response), the dashboard API calls were getting 401 errors and user was redirected back to login.

**Root Cause:** Backend returns TWO separate tokens:
1. `token` (JWT token for authentication)
2. `sessionToken` (session token for session management)

But LoginPage was only storing `sessionToken` as `authToken`, leaving no `sessionToken` in localStorage.

The `api/client.ts` interceptor requires BOTH:
- `authToken` → sent as `Authorization: Bearer ${authToken}`
- `sessionToken` → sent as `X-Session-Token: ${sessionToken}`

## Backend Response Structure
```typescript
// POST /api/auth/verify-otp returns:
{
  message: 'Login successful',
  token: 'jwt_token_here',              // JWT for authentication
  sessionToken: 'session_token_here',   // Session token for tracking
  user: { id, username, role, ... }
}
```

## Fix Applied

### 1. LoginPage.tsx - Store Both Tokens
**Before:**
```typescript
login(data.sessionToken, data.user);  // WRONG: stores sessionToken as authToken
```

**After:**
```typescript
login(data.token, data.user);  // Store JWT as authToken
localStorage.setItem('sessionToken', data.sessionToken);  // Store session token separately
```

### 2. AuthContext.tsx - Clear Session Token on Logout
**Before:**
```typescript
localStorage.removeItem('authToken');
localStorage.removeItem('attUser');
```

**After:**
```typescript
localStorage.removeItem('authToken');
localStorage.removeItem('sessionToken');  // Clear session token
localStorage.removeItem('attUser');
```

## Testing Steps

1. **Clear localStorage** (Ctrl+Shift+I → Application → Local Storage → Clear All)

2. **Login Flow:**
   - Enter credentials: `Attendbox` / `password123`
   - Click "Sign In"
   - Receive OTP email
   - Enter OTP: e.g., `890721`
   - Click "Verify OTP"

3. **Verify Tokens Stored:**
   Open DevTools → Application → Local Storage → check for:
   - ✅ `authToken`: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (JWT)
   - ✅ `sessionToken`: `unique_session_token_here`
   - ✅ `attUser`: `{"id":381,"username":"Attendbox",...}`

4. **Verify API Requests:**
   Open DevTools → Network → Check `/api/admin/dashboard` request headers:
   - ✅ `Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
   - ✅ `X-Session-Token: unique_session_token_here`

5. **Expected Result:**
   - ✅ OTP verification succeeds (200)
   - ✅ Dashboard loads successfully (200)
   - ✅ No 401 errors
   - ✅ User stays on dashboard (no redirect to login)

## Files Modified
- `src/pages/LoginPage.tsx` - Store both tokens separately
- `src/context/AuthContext.tsx` - Clear sessionToken on logout

## Commit
```
aa62623 - Fix: Store both JWT token and session token separately
```

## Next Steps
1. Test the complete login flow end-to-end
2. Verify dashboard loads without 401 errors
3. Test session timeout after 30 minutes
4. Test logout clears both tokens
5. Apply same pattern to Teacher/Parent portals

---
**Status:** ✅ FIXED - Ready for testing
**Date:** 2026-12-08
**Priority:** HIGH (Capstone due Thursday Dec 10, 2026)
