# Test Login Flow - Token Storage Verification

## ⚠️ BEFORE TESTING
1. Open browser DevTools (F12)
2. Go to Application tab → Local Storage
3. **Clear All** localStorage items
4. Refresh the page (Ctrl+Shift+R)

---

## 🧪 TEST 1: Complete Login Flow

### Step 1: Initial Login
1. Navigate to: `http://192.168.1.35/`
2. Enter credentials:
   - Username: `Attendbox`
   - Password: `password123`
3. Click "Sign In"

**Expected:**
- ✅ reCAPTCHA passes (or skips with warning)
- ✅ OTP screen appears
- ✅ Email received at `raecabalit40@gmail.com`
- ✅ Console shows: "✅ OTP sent successfully"

### Step 2: OTP Verification
1. Check email for 6-digit OTP
2. Enter OTP in the input fields
3. Click "Verify OTP"

**Expected:**
- ✅ Console shows: "🔐 Verifying OTP: [your_otp]"
- ✅ Console shows: "✅ OTP verified successfully"
- ✅ Console shows: "📦 Response data: { hasToken: true, hasSessionToken: true, user: {...} }"
- ✅ Console shows: "✅ Tokens stored - authToken and sessionToken"

### Step 3: Verify Tokens in localStorage
**Open DevTools → Application → Local Storage → http://192.168.1.35**

You should see:
```
authToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MzgxLCJ1c2Vybm..."
sessionToken: "b8f9d7e6-5a4c-3b2d-1e0f-9a8b7c6d5e4f" (or similar UUID)
attUser: {"id":381,"username":"Attendbox","role":"admin",...}
```

### Step 4: Verify API Request Headers
**Open DevTools → Network tab**

1. Look for the first request after OTP verification (e.g., `/api/admin/dashboard`)
2. Click on the request → Headers tab → Request Headers

You should see:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
X-Session-Token: b8f9d7e6-5a4c-3b2d-1e0f-9a8b7c6d5e4f
```

### Step 5: Verify Dashboard Loads
**Expected:**
- ✅ Dashboard page loads successfully
- ✅ No 401 errors in Network tab
- ✅ No redirect back to login
- ✅ User data displays correctly
- ✅ All dashboard widgets load

---

## 🧪 TEST 2: Session Persistence (Refresh Page)

1. While on dashboard, refresh the page (F5)

**Expected:**
- ✅ Tokens still in localStorage
- ✅ Dashboard loads without login prompt
- ✅ All API calls include both tokens

---

## 🧪 TEST 3: Logout

1. Click logout button

**Expected:**
- ✅ Redirected to login page
- ✅ localStorage cleared (authToken, sessionToken, attUser all removed)
- ✅ Subsequent API calls fail with 401 (as expected)

---

## 🧪 TEST 4: Invalid OTP

1. Login with valid credentials
2. Enter WRONG OTP: `000000`
3. Click "Verify OTP"

**Expected:**
- ❌ Error message: "Invalid or expired OTP code"
- ❌ Stays on OTP screen (doesn't redirect)
- ❌ No tokens stored
- ✅ Can try again or click "Resend OTP"

---

## 🧪 TEST 5: Resend OTP

1. Login with valid credentials
2. Click "Resend OTP" button
3. Check email for new OTP

**Expected:**
- ✅ New email received with different OTP
- ✅ Message: "OTP resent successfully"
- ✅ New OTP works for verification

---

## 🧪 TEST 6: Session Timeout (30 minutes)

1. Login successfully
2. Wait 30 minutes (or temporarily change `VITE_SESSION_TIMEOUT_MINUTES=1` in .env)
3. Try to interact with dashboard

**Expected:**
- ⏱️ After 30 minutes of inactivity
- ✅ Session expires
- ✅ Redirected to login
- ✅ Tokens cleared

---

## 🐛 TROUBLESHOOTING

### Issue: Still getting 401 errors
**Check:**
1. Clear browser cache (Ctrl+Shift+Delete)
2. Verify `.env` files have correct values
3. Restart backend server
4. Check Network tab for which token is missing
5. Verify backend logs show session creation

### Issue: OTP not received
**Check:**
1. Backend logs show "✅ OTP sent successfully"
2. Gmail credentials in backend `.env` are correct
3. Check spam folder
4. Verify user email in database: `SELECT email FROM users WHERE username = 'Attendbox'`

### Issue: reCAPTCHA errors
**Check:**
1. Domain `192.168.1.35` added to Google reCAPTCHA console
2. VITE_RECAPTCHA_SITE_KEY matches console site key
3. Backend temporarily skips reCAPTCHA (look for skip message in logs)

### Issue: "Session expired" immediately
**Check:**
1. Backend and frontend on same machine (timezone sync)
2. Session timeout value in `.env`: `VITE_SESSION_TIMEOUT_MINUTES=30`
3. Database `sessions` table has active session: `SELECT * FROM sessions WHERE user_id = 381`

---

## ✅ SUCCESS CRITERIA

All tests pass with:
- ✅ Both tokens (authToken, sessionToken) stored after OTP verification
- ✅ Dashboard loads without 401 errors
- ✅ API requests include both Authorization and X-Session-Token headers
- ✅ No unexpected redirects to login
- ✅ Logout clears both tokens
- ✅ Session persists across page refreshes

---

## 📋 NEXT STEPS AFTER SUCCESSFUL TESTING

1. ✅ Apply same pattern to Teacher login portal
2. ✅ Apply same pattern to Parent login portal
3. ✅ Test all three portals (Admin, Teacher, Parent)
4. ✅ Test with different users:
   - Admin: `Attendbox` (raecabalit40@gmail.com)
   - Teacher: `teacher4` (vatixinno@gmail.com)
   - Parent: `Barnny` (defensefinal183@gmail.com)
5. ✅ Document IoT Security implementation for submission
6. ✅ Re-enable reCAPTCHA for production (remove skip logic)

---

**Status:** Ready for testing
**Date:** 2026-12-08
**Priority:** HIGH (Due Thursday Dec 10, 2026)
