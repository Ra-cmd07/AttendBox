import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, TextField, Button, Typography,
  Alert, CircularProgress, InputAdornment, IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff, School } from '@mui/icons-material';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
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
  const { executeRecaptcha } = useGoogleReCaptcha();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  
  // 2-step flow state
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [userId, setUserId] = useState<number | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [sessionMessage, setSessionMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Get reCAPTCHA token
      if (!executeRecaptcha) {
        setError('reCAPTCHA not loaded. Please refresh the page.');
        setLoading(false);
        return;
      }

      const recaptchaToken = await executeRecaptcha('login');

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
        sessionManager.initialize(data.token);
        const dest = ROLE_REDIRECT[data.user.role as UserRole] || '/dashboard';
        navigate(dest, { replace: true });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOTPSubmit = async (otp: string) => {
    setLoading(true);
    setError('');

    try {
      // Step 2: Verify OTP
      const { data } = await api.post('/auth/verify-otp', { 
        userId, 
        otp 
      });

      // Store session token and user data
      login(data.sessionToken, data.user);
      sessionManager.initialize(data.sessionToken);

      // Redirect to appropriate dashboard
      const dest = ROLE_REDIRECT[data.user.role as UserRole] || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error || 'OTP verification failed. Please try again.');
      throw err; // Let OTPInput handle the error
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

              <Button
                type="submit" 
                variant="contained"
                fullWidth 
                size="large" 
                disabled={loading}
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
                length={6}
                onComplete={handleOTPSubmit}
                loading={loading}
              />

              <Button
                variant="text"
                fullWidth
                onClick={handleResendOTP}
                disabled={loading}
                sx={{
                  mt: 2,
                  color: theme.colors.primary.main,
                  fontFamily: theme.typography.fontFamily.primary,
                  '&:hover': {
                    backgroundColor: 'rgba(37, 99, 235, 0.08)',
                  }
                }}
              >
                Resend Code
              </Button>

              <Button
                variant="text"
                fullWidth
                onClick={() => {
                  setStep('login');
                  setError('');
                  setSessionMessage('');
                }}
                sx={{
                  mt: 1,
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
