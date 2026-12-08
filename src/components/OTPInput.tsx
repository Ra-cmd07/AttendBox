/**
 * OTP Input Component
 * 6-digit OTP code input with auto-focus and countdown timer
 */

import { useState, useRef, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Timer, Refresh } from '@mui/icons-material';

interface OTPInputProps {
  onSubmit: (otp: string) => void;
  onResend: () => void;
  loading?: boolean;
  error?: string;
  expiryMinutes?: number;
}

export default function OTPInput({ 
  onSubmit, 
  onResend, 
  loading = false, 
  error = '',
  expiryMinutes = 5 
}: OTPInputProps) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(expiryMinutes * 60); // seconds
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Handle input change
  const handleChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits entered
    if (value && index === 5 && newOtp.every(digit => digit !== '')) {
      onSubmit(newOtp.join(''));
    }
  };

  // Handle backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    
    // Only accept 6-digit numbers
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setOtp(digits);
      inputRefs.current[5]?.focus();
      onSubmit(pastedData);
    }
  };

  // Handle manual submit
  const handleSubmit = () => {
    const otpCode = otp.join('');
    if (otpCode.length === 6) {
      onSubmit(otpCode);
    }
  };

  // Handle resend
  const handleResend = () => {
    setOtp(['', '', '', '', '', '']);
    setTimeLeft(expiryMinutes * 60);
    inputRefs.current[0]?.focus();
    onResend();
  };

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isExpired = timeLeft === 0;
  const isComplete = otp.every(digit => digit !== '');

  return (
    <Box>
      {/* Title */}
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, textAlign: 'center', mb: 1 }}>
        Enter OTP Code
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
        We've sent a 6-digit code to your email
      </Typography>

      {/* OTP Input Boxes */}
      <Box 
        sx={{ 
          display: 'flex', 
          gap: 1.5, 
          justifyContent: 'center', 
          mb: 3 
        }}
        onPaste={handlePaste}
      >
        {otp.map((digit, index) => (
          <TextField
            key={index}
            inputRef={(el) => (inputRefs.current[index] = el)}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            disabled={loading || isExpired}
            inputProps={{
              maxLength: 1,
              style: {
                textAlign: 'center',
                fontSize: '24px',
                fontWeight: 'bold',
                padding: '12px',
              },
            }}
            sx={{
              width: '50px',
              '& .MuiOutlinedInput-root': {
                '&.Mui-focused fieldset': {
                  borderColor: '#1565c0',
                  borderWidth: 2,
                },
              },
            }}
          />
        ))}
      </Box>

      {/* Timer */}
      <Box 
        sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          gap: 1, 
          mb: 2 
        }}
      >
        <Timer fontSize="small" color={isExpired ? 'error' : 'action'} />
        <Typography 
          variant="body2" 
          color={isExpired ? 'error' : 'text.secondary'}
          sx={{ fontWeight: 500 }}
        >
          {isExpired ? 'Code expired' : `Expires in ${formatTime(timeLeft)}`}
        </Typography>
      </Box>

      {/* Error Message */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Submit Button */}
      <Button
        variant="contained"
        fullWidth
        onClick={handleSubmit}
        disabled={!isComplete || loading || isExpired}
        sx={{ mb: 2, py: 1.5, fontWeight: 600 }}
      >
        {loading ? (
          <>
            <CircularProgress size={20} sx={{ mr: 1 }} color="inherit" />
            Verifying...
          </>
        ) : (
          'Verify OTP'
        )}
      </Button>

      {/* Resend Button */}
      <Button
        variant="text"
        fullWidth
        onClick={handleResend}
        disabled={loading || (!isExpired && timeLeft > expiryMinutes * 60 - 30)} // Allow resend after 30 seconds
        startIcon={<Refresh />}
        sx={{ textTransform: 'none' }}
      >
        {isExpired ? 'Resend OTP' : timeLeft < expiryMinutes * 60 - 30 ? 'Resend OTP' : `Resend in ${expiryMinutes * 60 - timeLeft}s`}
      </Button>

      {/* Help Text */}
      <Typography 
        variant="caption" 
        color="text.secondary" 
        sx={{ display: 'block', textAlign: 'center', mt: 2 }}
      >
        Didn't receive the code? Check your spam folder or click resend.
      </Typography>
    </Box>
  );
}
