import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, TextField, Button, Typography,
  Alert, CircularProgress, InputAdornment, IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff, School } from '@mui/icons-material';
import ReCAPTCHA from 'react-google-recaptcha';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { sessionManager } from '../utils/sessionManager';
import OTPInput from '../components/OTPInput';
import type { UserRole } from '../types';
import theme from '../theme/professionalTheme';

const ROLE_REDIRECT: Record<UserRole, string> = {
  admin:   '/admin',
  teacher: '/teacher',
  parent:  '/parent',
  student: '/student-portal',
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  
  // 2-step flow state
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [userId, setUserId] = useState<number | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [sessionMessage, setSessionMessage] = useState('');

  const handleRecaptchaChange = (token: string | null) => {
    setRecaptchaToken(token);
    if (token) {
      console.log('✅ reCAPTCHA verified');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Check if reCAPTCHA is completed
      if (!recaptchaToken) {
        setError('Please complete the reCAPTCHA verification');
        setLoading(false);
        return;
      }

      // Step 1: Login with credentials + reCAPTCHA
      const { data } = await api.post('/auth/login', { 
        username, 
        password,
        recaptchaToken 
      });

      if (data.requiresOTP) {
        // OTP required - show OTP input
        setUserId(data.userId);
        setUserEmail(data.email);
        setStep('otp');
        if (data.message) setSessionMessage(data.message);
      } else {
        // Direct login (shouldn't happen with current backend, but handle it)
        login(data.token, data.user);
        sessionManager.init(() => {
          // Session expired - redirect to login
          window.location.href = '/login';
        });
        const dest = ROLE_REDIRECT[data.user.role as UserRole] || '/dashboard';
        navigate(dest, { replace: true });
      }
    } catch (err: any) {
      console.error('Login error:', err);
      console.error('Error response:', err.response);
      setError(err.response?.data?.error || err.message || 'Login failed. Please try again.');
      
      // Reset reCAPTCHA on error
      if (recaptchaRef.current) {
        recaptchaRef.current.reset();
        setRecaptchaToken(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOTPSubmit = async (otp: string) => {
    console.log('🔐 Verifying OTP:', otp);
    console.log('👤 User ID:', userId);
    
    setLoading(true);
    setError('');

    try {
      // Validate userId exists
      if (!userId) {
        setError('Session expired. Please login again.');
        setStep('login');
        setLoading(false);
        return;
      }

      // Step 2: Verify OTP
      const { data } = await api.post('/auth/verify-otp', { 
        userId, 
        otpCode: otp  // Backend expects 'otpCode', not 'otp'
      });

      console.log('✅ OTP verified successfully');
      console.log('📦 Response data:', { 
        hasToken: !!data.token, 
        hasSessionToken: !!data.sessionToken,
        user: data.user 
      });

      // Store BOTH tokens: JWT token (data.token) and session token (data.sessionToken)
      login(data.token, data.user);
      
      // Store session token separately
      localStorage.setItem('sessionToken', data.sessionToken);
      console.log('✅ Tokens stored - authToken and sessionToken');
      
      sessionManager.init(() => {
        // Session expired - redirect to login
        window.location.href = '/login';
      });

      // Redirect to appropriate dashboard
      const dest = ROLE_REDIRECT[data.user.role as UserRole] || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err: any) {
      console.error('❌ OTP verification error:', err);
      const errorMsg = err.response?.data?.error || 'OTP verification failed. Please try again.';
      setError(errorMsg);
      // Don't throw - just set error and let user try again
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!userId) return;
    
    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/auth/resend-otp', { userId });
      setSessionMessage(data.message || 'OTP resent successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: theme.colors.primary.gradient,
      display:   'flex',
      flexDirection: 'column',
    }}>
      {/* Header */}
      <Box sx={{ 
        px: 4, 
        py: 2, 
        borderBottom: '1px solid rgba(255,255,255,0.15)', 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1.5 
      }}>
        <School sx={{ color: theme.colors.secondary.main, fontSize: 32 }} />
        <Box>
          <Typography 
            variant="h6" 
            color="white" 
            sx={{
              fontFamily: theme.typography.fontFamily.display,
              fontWeight: theme.typography.fontWeight.extrabold,
              lineHeight: 1.1,
            }}
          >
            ATTENDBOX
          </Typography>
          <Typography 
            variant="caption" 
            sx={{
              color: 'rgba(255,255,255,0.8)',
              fontFamily: theme.typography.fontFamily.primary,
            }}
          >
            Unified Student Attendance Tracking System
          </Typography>
        </Box>
      </Box>

      {/* Login Card */}
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Paper 
          sx={{ 
            p: 5, 
            width: '100%', 
            maxWidth: 420, 
            borderRadius: theme.borderRadius.card,
            boxShadow: theme.shadows.elevation4,
            border: `1px solid ${theme.colors.neutral[200]}`,
          }}
        >

          <Box textAlign="center" mb={3}>
            <Typography 
              variant="h5" 
              sx={{
                color: theme.colors.primary.main,
                fontFamily: theme.typography.fontFamily.display,
                fontWeight: theme.typography.fontWeight.bold,
              }}
              gutterBottom
            >
              {step === 'login' ? 'Welcome Back' : 'Enter Verification Code'}
            </Typography>
            <Typography 
              variant="body2" 
              sx={{
                color: theme.colors.neutral[600],
                fontFamily: theme.typography.fontFamily.primary,
              }}
            >
              {step === 'login' 
                ? 'Sign in to your account — your role is detected automatically'
                : `We sent a 6-digit code to ${userEmail}`
              }
            </Typography>
          </Box>

          {sessionMessage && <Alert severity="info" sx={{ mb: 2 }}>{sessionMessage}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {step === 'login' ? (
            // ===== LOGIN FORM =====
            <Box component="form" onSubmit={handleSubmit}>
              <TextField
                label="Username" 
                fullWidth 
                margin="normal" 
                required 
                autoFocus
                value={username} 
                onChange={e => setUsername(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: theme.borderRadius.input,
                    fontFamily: theme.typography.fontFamily.primary,
                  }
                }}
              />
              <TextField
                label="Password" 
                fullWidth 
                margin="normal" 
                required
                type={showPw ? 'text' : 'password'}
                value={password} 
                onChange={e => setPassword(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: theme.borderRadius.input,
                    fontFamily: theme.typography.fontFamily.primary,
                  }
                }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPw(p => !p)} edge="end">
                        {showPw ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              {/* reCAPTCHA v2 Checkbox */}
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                  onChange={handleRecaptchaChange}
                  theme="light"
                />
              </Box>

              <Button
                type="submit" 
                variant="contained"
                fullWidth 
                size="large" 
                disabled={loading || !recaptchaToken}
                sx={{
                  ...theme.components.button.primary,
                  mt: 3, 
                  py: 1.5,
                  '&:hover': theme.components.button.primary.hover,
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
              </Button>

              {/* Role hints */}
              <Box sx={{ 
                mt: 3, 
                p: 2, 
                bgcolor: theme.colors.neutral[50], 
                borderRadius: theme.borderRadius.base,
                border: `1px solid ${theme.colors.neutral[200]}`,
              }}>
                <Typography 
                  variant="caption" 
                  sx={{
                    color: theme.colors.neutral[700],
                    fontFamily: theme.typography.fontFamily.primary,
                    fontWeight: theme.typography.fontWeight.semibold,
                  }}
                  display="block" 
                  mb={0.5}
                >
                  Access is granted based on your role:
                </Typography>
                {[
                  { role: 'Admin', desc: 'Full system management' },
                  { role: 'Teacher', desc: 'Class attendance management' },
                  { role: 'Parent', desc: 'View child attendance' },
                  { role: 'Student', desc: 'View personal records' },
                ].map(r => (
                  <Typography 
                    key={r.role} 
                    variant="caption" 
                    sx={{
                      color: theme.colors.neutral[600],
                      fontFamily: theme.typography.fontFamily.primary,
                    }}
                    display="block"
                  >
                    • <b>{r.role}</b> — {r.desc}
                  </Typography>
                ))}
              </Box>
            </Box>
          ) : (
            // ===== OTP VERIFICATION =====
            <Box>
              <OTPInput
                onSubmit={handleOTPSubmit}
                onResend={handleResendOTP}
                loading={loading}
                error={error}
              />

              <Button
                variant="text"
                fullWidth
                onClick={() => {
                  setStep('login');
                  setError('');
                  setSessionMessage('');
                }}
                sx={{
                  mt: 2,
                  color: theme.colors.neutral[600],
                  fontFamily: theme.typography.fontFamily.primary,
                }}
              >
                Back to Login
              </Button>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}
