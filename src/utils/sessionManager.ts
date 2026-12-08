/**
 * Session Management Utilities
 * Handles session timeout, activity tracking, and session validation
 */

import api from '../api/client';

const SESSION_TIMEOUT_MINUTES = parseInt(import.meta.env.VITE_SESSION_TIMEOUT_MINUTES || '120');
const SESSION_CHECK_INTERVAL = 15 * 60 * 1000; // Check every 15 minutes
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'scroll', 'touchstart'];

class SessionManager {
  private lastActivity: number = Date.now();
  private checkInterval: NodeJS.Timeout | null = null;
  private activityListeners: (() => void)[] = [];
  private onSessionExpired?: () => void;

  /**
   * Initialize session manager
   */
  init(onExpired: () => void) {
    this.onSessionExpired = onExpired;
    this.lastActivity = Date.now();
    
    // Set up activity tracking
    this.setupActivityTracking();
    
    // Start session validation checks
    this.startSessionChecks();
    
    console.log('🔐 Session manager initialized');
  }

  /**
   * Setup activity tracking
   */
  private setupActivityTracking() {
    const handleActivity = () => {
      this.updateActivity();
    };

    ACTIVITY_EVENTS.forEach(event => {
      window.addEventListener(event, handleActivity);
      this.activityListeners.push(() => {
        window.removeEventListener(event, handleActivity);
      });
    });
  }

  /**
   * Update last activity timestamp
   */
  updateActivity() {
    this.lastActivity = Date.now();
    this.pingSession(); // Notify backend of activity
  }

  /**
   * Ping backend to extend session
   */
  private async pingSession() {
    try {
      const sessionToken = localStorage.getItem('sessionToken');
      if (!sessionToken) return;

      await api.post('/auth/ping-session', { sessionToken });
    } catch (error) {
      // Silently fail - session validation will catch it
    }
  }

  /**
   * Start periodic session validation checks
   */
  private startSessionChecks() {
    this.checkInterval = setInterval(() => {
      this.checkSession();
    }, SESSION_CHECK_INTERVAL);
  }

  /**
   * Check if session is still valid
   */
  private async checkSession() {
    try {
      const sessionToken = localStorage.getItem('sessionToken');
      if (!sessionToken) return;

      // Check if inactive for too long (frontend check)
      const inactiveMinutes = (Date.now() - this.lastActivity) / (1000 * 60);
      if (inactiveMinutes >= SESSION_TIMEOUT_MINUTES) {
        console.warn('⚠️ Session expired due to inactivity');
        this.expireSession('Session expired due to inactivity');
        return;
      }

      // Validate with backend
      const response = await api.post('/auth/validate-session', { sessionToken });
      
      if (!response.data.valid) {
        const reason = response.data.reason || 'expired';
        const message = reason === 'logged_out_elsewhere' 
          ? 'You have been logged out because you logged in from another device.'
          : 'Your session has expired due to inactivity.';
        
        this.expireSession(message);
      }
    } catch (error: any) {
      // If validation fails (401, network error, etc.), expire session
      if (error.response?.status === 401) {
        this.expireSession(error.response?.data?.error || 'Session expired');
      }
    }
  }

  /**
   * Expire session and trigger callback
   */
  private expireSession(message: string) {
    this.cleanup();
    if (this.onSessionExpired) {
      this.onSessionExpired();
    }
    localStorage.setItem('sessionMessage', message);
  }

  /**
   * Get time until session expires
   */
  getTimeUntilExpiry(): number {
    const inactiveMillis = Date.now() - this.lastActivity;
    const timeoutMillis = SESSION_TIMEOUT_MINUTES * 60 * 1000;
    return Math.max(0, timeoutMillis - inactiveMillis);
  }

  /**
   * Check if session will expire soon (within 2 minutes)
   */
  isExpiringSoon(): boolean {
    const timeLeft = this.getTimeUntilExpiry();
    return timeLeft > 0 && timeLeft <= 2 * 60 * 1000; // 2 minutes
  }

  /**
   * Cleanup session manager
   */
  cleanup() {
    // Clear interval
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    // Remove activity listeners
    this.activityListeners.forEach(removeListener => removeListener());
    this.activityListeners = [];

    console.log('🔐 Session manager cleaned up');
  }
}

// Singleton instance
export const sessionManager = new SessionManager();
