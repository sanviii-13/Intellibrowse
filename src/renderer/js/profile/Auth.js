export class Auth {
  constructor() {
    this.currentUser = this.loadSession();
    this.verifySessionOnStart();
  }

  loadSession() {
    const session = localStorage.getItem('intellibrowse_session');
    return session ? JSON.parse(session) : { email: 'intellibrowse_guest@example.com', username: 'Guest User', isGuest: true };
  }

  saveSession(user) {
    this.currentUser = user;
    localStorage.setItem('intellibrowse_session', JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user } }));
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isGuest() {
    return !!this.currentUser.isGuest;
  }

  // Register user email-password
  async signUp(email, password, username) {
    try {
      const user = await window.api.dbRegister(username, email, password);
      const sessionUser = { email: user.email, username: user.username, created_at: user.created_at, isGuest: false };
      this.saveSession(sessionUser);
      return sessionUser;
    } catch (e) {
      console.error('Registration failed:', e);
      throw e;
    }
  }

  // Sign in user email-password
  async signIn(email, password) {
    try {
      const user = await window.api.dbLogin(email, password);
      const sessionUser = { email: user.email, username: user.username, created_at: user.created_at, isGuest: false };
      this.saveSession(sessionUser);
      return sessionUser;
    } catch (e) {
      console.error('Login failed:', e);
      throw e;
    }
  }

  async verifySessionOnStart() {
    if (!this.isGuest()) {
      try {
        const user = await window.api.dbVerifySession(this.currentUser.email);
        if (!user) {
          this.signOut();
        } else {
          const sessionUser = { email: user.email, username: user.username, created_at: user.created_at, isGuest: false };
          this.saveSession(sessionUser);
        }
      } catch (err) {
        console.error('Failed to verify session on startup:', err);
      }
    }
  }

  // Google Sign In - Stubbed/Disabled for future update
  async signInWithGoogle() {
    throw new Error('Google authentication is not supported currently. Please Register or Login locally.');
  }

  signOut() {
    this.saveSession({ email: 'intellibrowse_guest@example.com', username: 'Guest User', isGuest: true });
  }

  // Helper to isolate bookmarks/history per user account
  getUserStorageKey(baseKey) {
    if (this.isGuest()) {
      return baseKey; // Use standard key for guests
    }
    return `${this.currentUser.email}_${baseKey}`;
  }
}
