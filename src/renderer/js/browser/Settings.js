import { getSetting, saveSettings } from '../config.js';

export class Settings {
  constructor(tabManager) {
    this.tabManager = tabManager;

    // Core Elements
    this.btnSettings = document.getElementById('btn-settings');
    this.modalEl = document.getElementById('settings-modal');
    this.btnClose = document.getElementById('btn-close-settings');
    this.btnSave = document.getElementById('btn-save-settings');

    // Sidebar navigation items and content panes
    this.navItems = document.querySelectorAll('.settings-nav-item');
    this.panes = document.querySelectorAll('.settings-pane');

    // Form Inputs
    this.inputHomepage = document.getElementById('setting-homepage-input');
    this.selectSearchEngine = document.getElementById('setting-search-engine');
    this.checkDevMode = document.getElementById('setting-dev-mode');
    
    this.selectLanguage = document.getElementById('setting-language');
    this.checkRestoreSession = document.getElementById('setting-restore-session');
    this.inputDownloadFolder = document.getElementById('setting-download-folder');
    this.checkAskDownload = document.getElementById('setting-ask-download');
    this.checkBlockTrackers = document.getElementById('setting-block-trackers');
    this.selectAiModel = document.getElementById('setting-ai-model');
    this.inputAiTemp = document.getElementById('setting-ai-temp');
    this.lblTemp = document.getElementById('setting-temp-val');
    this.btnClearCache = document.getElementById('btn-clear-cache-settings');

    // Theme Radios
    this.radioThemeDark = document.getElementById('theme-dark');
    this.radioThemeLight = document.getElementById('theme-light');

    this.initEvents();
  }

  initEvents() {
    // Open modal click
    this.btnSettings.addEventListener('click', () => this.open());

    // Close modal click
    this.btnClose.addEventListener('click', () => this.close());
    
    // Close modal on background click
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    // Save action click
    this.btnSave.addEventListener('click', () => this.save());

    // Settings category navigation toggle
    this.navItems.forEach(item => {
      item.addEventListener('click', () => {
        this.navItems.forEach(btn => btn.classList.remove('active'));
        item.classList.add('active');

        const targetCategory = item.getAttribute('data-category');
        this.panes.forEach(pane => {
          if (pane.getAttribute('id') === `pane-${targetCategory}`) {
            pane.classList.remove('hidden');
          } else {
            pane.classList.add('hidden');
          }
        });
      });
    });

    // AI Temperature range slider input value tracking
    if (this.inputAiTemp && this.lblTemp) {
      this.inputAiTemp.addEventListener('input', (e) => {
        this.lblTemp.textContent = e.target.value;
      });
    }

    // Clear Cache history trigger
    if (this.btnClearCache) {
      this.btnClearCache.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all history, notes, and saved bookmarks from local storage?')) {
          localStorage.clear();
          alert('Local browsing data successfully cleared. Reloading application.');
          window.location.reload();
        }
      });
    }
  }

  open() {
    // Load current values from settings config helpers
    this.inputHomepage.value = getSetting('homepage');
    this.selectSearchEngine.value = getSetting('searchEngine');
    this.checkDevMode.checked = getSetting('devMode');
    
    if (this.selectLanguage) this.selectLanguage.value = getSetting('language') || 'en';
    if (this.checkRestoreSession) this.checkRestoreSession.checked = getSetting('restoreSession') || false;
    if (this.inputDownloadFolder) this.inputDownloadFolder.value = getSetting('downloadFolder') || 'C:\\Users\\Dell\\Downloads';
    if (this.checkAskDownload) this.checkAskDownload.checked = getSetting('askDownload') !== undefined ? getSetting('askDownload') : true;
    if (this.checkBlockTrackers) this.checkBlockTrackers.checked = getSetting('blockTrackers') !== undefined ? getSetting('blockTrackers') : true;
    if (this.selectAiModel) this.selectAiModel.value = getSetting('aiModel') || 'openai/gpt-oss-20b';
    if (this.inputAiTemp) {
      const tempVal = getSetting('aiTemp') !== undefined ? getSetting('aiTemp') : 0.5;
      this.inputAiTemp.value = tempVal;
      if (this.lblTemp) this.lblTemp.textContent = tempVal;
    }

    // Load theme setting
    const activeTheme = getSetting('theme') || 'dark';
    if (activeTheme === 'light') {
      if (this.radioThemeLight) this.radioThemeLight.checked = true;
    } else {
      if (this.radioThemeDark) this.radioThemeDark.checked = true;
    }

    // Default selection focus resets to general category tab
    const firstNavItem = this.navItems[0];
    if (firstNavItem) firstNavItem.click();

    this.modalEl.classList.remove('hidden');
  }

  close() {
    this.modalEl.classList.add('hidden');
  }

  save() {
    const homepage = this.inputHomepage.value.trim();
    const searchEngine = this.selectSearchEngine.value;
    const devMode = this.checkDevMode.checked;
    
    const language = this.selectLanguage ? this.selectLanguage.value : 'en';
    const restoreSession = this.checkRestoreSession ? this.checkRestoreSession.checked : false;
    const downloadFolder = this.inputDownloadFolder ? this.inputDownloadFolder.value.trim() : 'C:\\Users\\Dell\\Downloads';
    const askDownload = this.checkAskDownload ? this.checkAskDownload.checked : true;
    const blockTrackers = this.checkBlockTrackers ? this.checkBlockTrackers.checked : true;
   const aiModel = this.selectAiModel ? this.selectAiModel.value : 'openai/gpt-oss-20b';
    const aiTemp = this.inputAiTemp ? parseFloat(this.inputAiTemp.value) : 0.5;

    // Get theme from radio
    const theme = (this.radioThemeLight && this.radioThemeLight.checked) ? 'light' : 'dark';

    // Apply theme changes to document body
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }

    // Save settings configurations persistent to local storage
    saveSettings({ 
      homepage, 
      searchEngine, 
      devMode,
      language,
      restoreSession,
      downloadFolder,
      askDownload,
      blockTrackers,
      aiModel,
      aiTemp,
      theme
    });

    // Handle developer mode immediately on the active tab if enabled
    if (devMode) {
      const activeTab = this.tabManager.getActiveTab();
      if (activeTab && activeTab.webview) {
        try {
          activeTab.webview.openDevTools();
        } catch (err) {
          console.error('Failed to open DevTools:', err);
        }
      }
    }

    this.close();
  }
}
