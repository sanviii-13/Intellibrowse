import { getHistory, deleteHistoryItem, clearHistory } from '../modules/History.js';
import { getBookmarks, removeBookmark } from '../modules/Bookmarks.js';
import { Auth } from './Auth.js';

export class Profile {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.auth = new Auth();
    this.authMode = 'login'; // 'login' or 'register'

    // Main Modal Elements
    this.btnProfile = document.getElementById('btn-profile');
    this.modalEl = document.getElementById('profile-modal');
    this.btnClose = document.getElementById('btn-close-profile-modal');
    
    // Sidebar nav items and content panes
    this.navItems = document.querySelectorAll('.profile-nav-item');
    this.panes = document.querySelectorAll('.profile-pane');

    // Overview Stats
    this.overviewAvatar = document.getElementById('profile-overview-avatar');
    this.overviewUsername = document.getElementById('profile-overview-username');
    this.overviewEmail = document.getElementById('profile-overview-email');
    this.statsBookmarksCount = document.getElementById('stats-bookmarks-count');
    this.statsHistoryCount = document.getElementById('stats-history-count');
    this.statsNotesCount = document.getElementById('stats-notes-count');

    // Account Sections
    this.authSection = document.getElementById('profile-account-auth-section');
    this.infoSection = document.getElementById('profile-account-info-section');
    this.infoUsername = document.getElementById('profile-account-username-display');
    this.infoEmail = document.getElementById('profile-account-email-display');
    this.infoCreated = document.getElementById('profile-account-created-display');
    this.btnSignOut = document.getElementById('btn-profile-logout');

    // Account Login / Register form
    this.authTabSignIn = document.getElementById('profile-auth-tab-login');
    this.authTabSignUp = document.getElementById('profile-auth-tab-register');
    this.authUsernameGroup = document.getElementById('profile-auth-username-group');
    this.authForm = document.getElementById('profile-auth-form');
    this.btnAuthSubmit = document.getElementById('btn-profile-auth-submit');
    this.btnGoogleLogin = document.getElementById('btn-profile-google-login');

    // Lists
    this.notesList = document.getElementById('profile-notes-list');
    this.bookmarksList = document.getElementById('profile-bookmarks-list');
    this.historyList = document.getElementById('profile-history-list');
    this.btnClearHistory = document.getElementById('btn-profile-clear-history');

    // Preferences & Downloads
    this.prefStartup = document.getElementById('profile-pref-startup');
    this.prefSearch = document.getElementById('profile-pref-search');
    this.btnSavePrefs = document.getElementById('btn-profile-save-prefs');

    // Note Viewer Modal Elements
    this.noteViewerModal = document.getElementById('profile-note-viewer-modal');
    this.noteViewerTitle = document.getElementById('note-viewer-title');
    this.noteViewerContent = document.getElementById('note-viewer-content');
    this.btnCloseNoteViewer = document.getElementById('btn-close-note-viewer');
    this.btnNoteViewerClose = document.getElementById('btn-note-viewer-close');
    this.btnNoteViewerCopy = document.getElementById('btn-note-viewer-copy');

    this.activeViewedNoteText = ''; // temp store for note viewer copy action

    this.initEvents();
    this.updateUI();
  }

  initEvents() {
    // 1. Open Profile Modal
    this.btnProfile.addEventListener('click', () => this.open());

    // 2. Close Profile Modal
    this.btnClose.addEventListener('click', () => this.close());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    // 3. Navigation pane switching
    this.navItems.forEach(item => {
      item.addEventListener('click', () => {
        this.navItems.forEach(btn => btn.classList.remove('active'));
        item.classList.add('active');

        const category = item.getAttribute('data-category');
        this.panes.forEach(pane => {
          if (pane.getAttribute('id') === `profile-pane-${category}`) {
            pane.classList.remove('hidden');
          } else {
            pane.classList.add('hidden');
          }
        });
      });
    });

    // 4. Auth modal tab switching
    this.authTabSignIn.addEventListener('click', () => this.switchAuthMode('login'));
    this.authTabSignUp.addEventListener('click', () => this.switchAuthMode('register'));

    // 5. Auth submit
    this.authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAuthSubmit();
    });

    // 6. Sign Out / Logout
    this.btnSignOut.addEventListener('click', () => {
      this.auth.signOut();
      this.updateUI();
    });

    // 7. Clear History
    this.btnClearHistory.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all history for this profile?')) {
        clearHistory();
        this.updateHistoryList();
        this.updateStats();
      }
    });

    // 8. Save Preferences
    this.btnSavePrefs.addEventListener('click', () => {
      this.savePreferences();
    });

    // 9. Note Viewer close buttons
    this.btnCloseNoteViewer.addEventListener('click', () => this.noteViewerModal.classList.add('hidden'));
    this.btnNoteViewerClose.addEventListener('click', () => this.noteViewerModal.classList.add('hidden'));
    this.noteViewerModal.addEventListener('click', (e) => {
      if (e.target === this.noteViewerModal) this.noteViewerModal.classList.add('hidden');
    });

    // 10. Note copy to clipboard
    this.btnNoteViewerCopy.addEventListener('click', () => {
      if (this.activeViewedNoteText) {
        navigator.clipboard.writeText(this.activeViewedNoteText)
          .then(() => alert('Note content copied to clipboard!'))
          .catch(err => alert('Failed to copy text: ' + err.message));
      }
    });

    // 11. Listen for auth changes, bookmarks update, history updates, notes updates
    window.addEventListener('auth-changed', () => {
      this.updateUI();
    });
    window.addEventListener('bookmarks-updated', () => {
      if (!this.modalEl.classList.contains('hidden')) {
        this.updateBookmarksList();
        this.updateStats();
      }
    });
    window.addEventListener('history-updated', () => {
      if (!this.modalEl.classList.contains('hidden')) {
        this.updateHistoryList();
        this.updateStats();
      }
    });
    window.addEventListener('notes-updated', () => {
      if (!this.modalEl.classList.contains('hidden')) {
        this.updateNotesList();
        this.updateStats();
      }
    });
  }

  switchAuthMode(mode) {
    this.authMode = mode;
    if (mode === 'login') {
      this.authTabSignIn.classList.add('active');
      this.authTabSignUp.classList.remove('active');
      this.authUsernameGroup.classList.add('hidden');
      this.btnAuthSubmit.textContent = 'Login';
      document.getElementById('profile-auth-username').required = false;
    } else {
      this.authTabSignUp.classList.add('active');
      this.authTabSignIn.classList.remove('active');
      this.authUsernameGroup.classList.remove('hidden');
      this.btnAuthSubmit.textContent = 'Register';
      document.getElementById('profile-auth-username').required = true;
    }
  }

  async handleAuthSubmit() {
    const email = document.getElementById('profile-auth-email').value.trim();
    const password = document.getElementById('profile-auth-password').value.trim();
    
    // Set UI loading feedback
    this.btnAuthSubmit.disabled = true;
    this.btnAuthSubmit.textContent = this.authMode === 'login' ? 'Logging in...' : 'Registering...';

    try {
      if (this.authMode === 'login') {
        await this.auth.signIn(email, password);
      } else {
        const username = document.getElementById('profile-auth-username').value.trim();
        await this.auth.signUp(email, password, username);
      }
      this.authForm.reset();
      this.updateUI();
    } catch (e) {
      alert(e.message);
    } finally {
      this.btnAuthSubmit.disabled = false;
      this.btnAuthSubmit.textContent = this.authMode === 'login' ? 'Login' : 'Register';
    }
  }

  open() {
    this.updateUI();
    // Default to Overview tab
    const overviewTab = Array.from(this.navItems).find(btn => btn.getAttribute('data-category') === 'overview');
    if (overviewTab) overviewTab.click();
    this.modalEl.classList.remove('hidden');
  }

  close() {
    this.modalEl.classList.add('hidden');
  }

  loadPreferences() {
    const settingsStr = localStorage.getItem('intellibrowse_settings');
    if (settingsStr) {
      try {
        const settings = JSON.parse(settingsStr);
        this.prefStartup.value = settings.restoreSession === true ? 'restore' : 'homepage';
        this.prefSearch.value = settings.searchEngine || 'https://www.google.com/search?q=';
      } catch (err) {
        console.error('Error parsing settings:', err);
      }
    }
  }

  savePreferences() {
    const startup = this.prefStartup.value;
    const search = this.prefSearch.value;

    // Save in settings structure
    const settingsStr = localStorage.getItem('intellibrowse_settings');
    if (settingsStr) {
      try {
        const settings = JSON.parse(settingsStr);
        settings.restoreSession = startup === 'restore';
        settings.searchEngine = search;
        localStorage.setItem('intellibrowse_settings', JSON.stringify(settings));
      } catch (err) {
        console.error('Error parsing settings:', err);
      }
    }

    alert('Preferences saved successfully!');
  }

  updateUI() {
    const user = this.auth.getCurrentUser();
    const isGuest = this.auth.isGuest();

    // 1. Update Overview Header
    if (isGuest) {
      this.overviewAvatar.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 30px; height: 30px; color: var(--text-secondary);">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
      `;
      this.overviewUsername.textContent = 'Guest User';
      this.overviewEmail.textContent = 'intellibrowse_guest@example.com';
      
      this.authSection.classList.remove('hidden');
      this.infoSection.classList.add('hidden');
    } else {
      const initial = user.username ? user.username.charAt(0).toUpperCase() : 'U';
      this.overviewAvatar.innerHTML = `<div class="user-initial" style="font-weight: 700; color: var(--text-primary); font-size: 20px;">${initial}</div>`;
      this.overviewUsername.textContent = user.username;
      this.overviewEmail.textContent = user.email;

      this.authSection.classList.add('hidden');
      this.infoSection.classList.remove('hidden');
      this.infoUsername.textContent = user.username;
      this.infoEmail.textContent = user.email;
      
      // Formatting creation timestamp
      const createdDate = user.created_at ? new Date(user.created_at).toLocaleString() : 'N/A';
      this.infoCreated.textContent = createdDate;
    }

    // 2. Load Preferences values
    this.loadPreferences();

    // 3. Update Lists
    this.updateStats();
    this.updateNotesList();
    this.updateBookmarksList();
    this.updateHistoryList();
  }

  getSavedNotes() {
    const session = JSON.parse(localStorage.getItem('intellibrowse_session')) || {};
    const key = (session.isGuest || !session.email) ? 'intellibrowse_saved_notes' : `${session.email}_intellibrowse_saved_notes`;
    return JSON.parse(localStorage.getItem(key) || '[]');
  }

  updateStats() {
    const bookmarks = getBookmarks();
    const history = getHistory();
    const notes = this.getSavedNotes();

    this.statsBookmarksCount.textContent = bookmarks.length;
    this.statsHistoryCount.textContent = history.length;
    this.statsNotesCount.textContent = notes.length;
  }

  updateNotesList() {
    this.notesList.innerHTML = '';
    const notes = this.getSavedNotes();

    if (notes.length === 0) {
      this.notesList.innerHTML = `<div class="empty-state" style="color: var(--text-muted); font-size: 13px; text-align: center; padding: 20px 0;">No saved study notes found for this profile.</div>`;
      return;
    }

    notes.forEach((note) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'data-item';
      itemEl.style.display = 'flex';
      itemEl.style.justifyContent = 'space-between';
      itemEl.style.alignItems = 'center';
      itemEl.style.padding = '10px 14px';
      itemEl.style.background = 'rgba(255, 255, 255, 0.02)';
      itemEl.style.border = '1px solid var(--glass-border)';
      itemEl.style.borderRadius = 'var(--border-radius-md)';
      itemEl.style.marginBottom = '6px';

      const dateStr = note.timestamp ? new Date(note.timestamp).toLocaleDateString() : 'N/A';
      const typeLabel = note.tool ? note.tool.toUpperCase() : 'STUDY';

      itemEl.innerHTML = `
        <div class="data-item-info" style="display:flex; flex-direction:column; gap:4px; overflow:hidden; flex:1;">
          <div style="font-size:13px; font-weight:600; color:var(--text-primary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${note.title || 'Untitled note'}</div>
          <div style="font-size:11px; color:var(--text-muted);">${typeLabel} • Saved ${dateStr}</div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-view-note primary-button" style="font-size:11px; padding:4px 8px; background-color: var(--bg-tertiary);">View</button>
          <button class="btn-delete-note primary-button" style="font-size:11px; padding:4px 8px; background-color: var(--accent-danger); border:none;">Delete</button>
        </div>
      `;

      itemEl.querySelector('.btn-view-note').onclick = () => {
        this.viewNoteDetail(note);
      };

      itemEl.querySelector('.btn-delete-note').onclick = () => {
        if (confirm(`Are you sure you want to delete this note: "${note.title}"?`)) {
          this.deleteNote(note.id);
        }
      };

      this.notesList.appendChild(itemEl);
    });
  }

  viewNoteDetail(note) {
    this.noteViewerTitle.textContent = note.title || 'Study Note';
    this.noteViewerContent.textContent = note.content || '';
    this.activeViewedNoteText = note.content || '';
    this.noteViewerModal.classList.remove('hidden');
  }

  deleteNote(noteId) {
    const session = JSON.parse(localStorage.getItem('intellibrowse_session')) || {};
    const key = (session.isGuest || !session.email) ? 'intellibrowse_saved_notes' : `${session.email}_intellibrowse_saved_notes`;
    let notes = JSON.parse(localStorage.getItem(key) || '[]');
    notes = notes.filter(n => n.id !== noteId);
    localStorage.setItem(key, JSON.stringify(notes));
    this.updateNotesList();
    this.updateStats();
  }

  updateBookmarksList() {
    this.bookmarksList.innerHTML = '';
    const bookmarks = getBookmarks();

    if (bookmarks.length === 0) {
      this.bookmarksList.innerHTML = `<div class="empty-state" style="color: var(--text-muted); font-size: 13px; text-align: center; padding: 20px 0;">No bookmarks saved yet.</div>`;
      return;
    }

    bookmarks.forEach((item) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'data-item';
      itemEl.style.display = 'flex';
      itemEl.style.justifyContent = 'space-between';
      itemEl.style.alignItems = 'center';
      itemEl.style.padding = '10px 14px';
      itemEl.style.background = 'rgba(255, 255, 255, 0.02)';
      itemEl.style.border = '1px solid var(--glass-border)';
      itemEl.style.borderRadius = 'var(--border-radius-md)';
      itemEl.style.marginBottom = '6px';

      itemEl.innerHTML = `
        <div class="data-item-info" style="display:flex; flex-direction:column; gap:4px; overflow:hidden; flex:1; cursor:pointer;">
          <div style="font-size:13px; font-weight:600; color:var(--text-primary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${item.title || 'Untitled'}</div>
          <div style="font-size:11px; color:var(--accent-color); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${item.url}</div>
        </div>
        <button class="btn-delete-bookmark primary-button" style="font-size:11px; padding:4px 8px; background-color: var(--accent-danger); border:none; margin-left: 12px;">Delete</button>
      `;

      itemEl.querySelector('.data-item-info').onclick = () => {
        this.close();
        this.tabManager.createTab(item.url);
      };

      itemEl.querySelector('.btn-delete-bookmark').onclick = () => {
        removeBookmark(item.url);
      };

      this.bookmarksList.appendChild(itemEl);
    });
  }

  updateHistoryList() {
    this.historyList.innerHTML = '';
    const history = getHistory();

    if (history.length === 0) {
      this.historyList.innerHTML = `<div class="empty-state" style="color: var(--text-muted); font-size: 13px; text-align: center; padding: 20px 0;">No browsing history found.</div>`;
      return;
    }

    history.forEach((item) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'data-item';
      itemEl.style.display = 'flex';
      itemEl.style.justifyContent = 'space-between';
      itemEl.style.alignItems = 'center';
      itemEl.style.padding = '10px 14px';
      itemEl.style.background = 'rgba(255, 255, 255, 0.02)';
      itemEl.style.border = '1px solid var(--glass-border)';
      itemEl.style.borderRadius = 'var(--border-radius-md)';
      itemEl.style.marginBottom = '6px';

      const dateStr = item.timestamp ? new Date(item.timestamp).toLocaleString() : '';

      itemEl.innerHTML = `
        <div class="data-item-info" style="display:flex; flex-direction:column; gap:4px; overflow:hidden; flex:1; cursor:pointer;">
          <div style="font-size:13px; font-weight:600; color:var(--text-primary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${item.title || 'Untitled'}</div>
          <div style="font-size:11px; color:var(--text-muted); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${item.url}</div>
          <div style="font-size:9px; color:var(--text-muted);">${dateStr}</div>
        </div>
        <button class="btn-delete-history primary-button" style="font-size:11px; padding:4px 8px; background-color: var(--accent-danger); border:none; margin-left: 12px;">Delete</button>
      `;

      itemEl.querySelector('.data-item-info').onclick = () => {
        this.close();
        this.tabManager.createTab(item.url);
      };

      itemEl.querySelector('.btn-delete-history').onclick = () => {
        deleteHistoryItem(item.timestamp);
      };

      this.historyList.appendChild(itemEl);
    });
  }
}
