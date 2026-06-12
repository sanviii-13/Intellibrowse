import { getSetting } from '../config.js';
import { addHistory } from '../modules/History.js';
import { isBookmarked, toggleBookmark } from '../modules/Bookmarks.js';

export class NavBar {
  constructor(tabManager) {
    this.tabManager = tabManager;

    // Elements
    this.btnBack = document.getElementById('btn-back');
    this.btnForward = document.getElementById('btn-forward');
    this.btnRefresh = document.getElementById('btn-refresh');
    this.refreshIcon = document.getElementById('refresh-icon');
    this.urlInput = document.getElementById('url-input');
    this.protocolBadge = document.getElementById('protocol-badge');
    this.spinner = document.getElementById('page-loading-spinner');
    this.btnBookmark = document.getElementById('btn-bookmark');

    this.initEvents();
  }

  initEvents() {
    // Buttons navigation triggers
    this.btnBack.addEventListener('click', () => this.goBack());
    this.btnForward.addEventListener('click', () => this.goForward());
    this.btnRefresh.addEventListener('click', () => this.reload());

    // Bookmark button click
    this.btnBookmark.addEventListener('click', () => {
      const activeTab = this.tabManager.getActiveTab();
      if (activeTab && activeTab.url && !activeTab.url.includes('homepage.html')) {
        toggleBookmark(activeTab.title, activeTab.url);
      }
    });

    // Enter key press in URL bar
    this.urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.navigate();
      }
    });

    // Select input content on focus for better usability
    this.urlInput.addEventListener('focus', () => {
      this.urlInput.select();
    });

    // Listen to tab events to keep UI in sync
    this.tabManager.addEventListener('tab-activated', () => this.syncState());
    this.tabManager.addEventListener('tab-updated', (e) => {
      // Only sync if the updated tab is the current active one
      if (e.detail.tab.id === this.tabManager.activeTabId) {
        this.syncState();
      }
    });

    // Listen to manual bookmark updates (e.g. from profile panel delete)
    window.addEventListener('bookmarks-updated', () => {
      const activeTab = this.tabManager.getActiveTab();
      if (activeTab) {
        this.syncBookmarkState(activeTab.url);
      }
    });
  }

  // Navigate the active tab's webview based on URL input
  navigate() {
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab) return;

    let input = this.urlInput.value.trim();
    if (!input) return;

    let targetUrl = input;

    // URL Parsing: Is it a search query or a valid domain?
    const hasSpace = input.includes(' ');
    const hasDot = input.includes('.');
    const protocolRegex = /^[a-zA-Z]+:\/\//;

    if (!protocolRegex.test(input)) {
      if (hasSpace || !hasDot) {
        // Search query -> route to search engine
        const searchBase = getSetting('searchEngine');
        targetUrl = `${searchBase}${encodeURIComponent(input)}`;
      } else {
        // Domain -> prepend secure protocol
        targetUrl = `https://${input}`;
      }
    }

    activeTab.webview.setAttribute('src', targetUrl);
    this.urlInput.blur();
  }

  // Go back in history
  goBack() {
    const activeTab = this.tabManager.getActiveTab();
    if (activeTab && activeTab.webview && activeTab.webview.canGoBack()) {
      activeTab.webview.goBack();
    }
  }

  // Go forward in history
  goForward() {
    const activeTab = this.tabManager.getActiveTab();
    if (activeTab && activeTab.webview && activeTab.webview.canGoForward()) {
      activeTab.webview.goForward();
    }
  }

  // Reload the active page
  reload() {
    const activeTab = this.tabManager.getActiveTab();
    if (activeTab && activeTab.webview) {
      activeTab.webview.reload();
    }
  }

  // Synchronize navigation controls, address bar, badges, and loader states
  syncState() {
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab || !activeTab.webview) {
      this.btnBack.disabled = true;
      this.btnForward.disabled = true;
      this.urlInput.value = '';
      return;
    }

    const webview = activeTab.webview;

    // Sync input box URL
    let currentUrl = '';
    try {
      currentUrl = webview.getURL() || activeTab.url || '';
    } catch (e) {
      currentUrl = activeTab.url || '';
    }

    // Don't show full file path for local homepage to make it look clean
    if (currentUrl.includes('homepage.html')) {
      this.urlInput.value = '';
      this.urlInput.placeholder = 'Search with Google or enter URL';
    } else {
      this.urlInput.value = currentUrl;
    }

    // Sync loading animations
    if (activeTab.isLoading) {
      this.spinner.classList.remove('spinner-hidden');
      this.refreshIcon.classList.add('spinning');
    } else {
      this.spinner.classList.add('spinner-hidden');
      this.refreshIcon.classList.remove('spinning');
      
      // Update browsing history when loading successfully completes
      if (currentUrl && !currentUrl.includes('homepage.html')) {
        addHistory(activeTab.title, currentUrl);
      }
    }

    // Sync back & forward buttons
    try {
      this.btnBack.disabled = !webview.canGoBack();
      this.btnForward.disabled = !webview.canGoForward();
    } catch (e) {
      this.btnBack.disabled = true;
      this.btnForward.disabled = true;
    }

    // Sync bookmark status
    this.syncBookmarkState(currentUrl);

    // Sync Security / Protocol badge
    if (currentUrl.startsWith('https://')) {
      this.protocolBadge.className = 'badge-secure';
      this.protocolBadge.title = 'Secure Connection (HTTPS)';
      this.protocolBadge.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
      `;
    } else if (currentUrl.startsWith('file://')) {
      this.protocolBadge.className = 'badge-insecure';
      this.protocolBadge.title = 'Local Workspace File';
      this.protocolBadge.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
          <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
      `;
    } else {
      this.protocolBadge.className = 'badge-insecure';
      this.protocolBadge.title = 'Insecure Connection (HTTP)';
      this.protocolBadge.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 9.9-1"></path>
        </svg>
      `;
    }
  }

  syncBookmarkState(url) {
    if (isBookmarked(url)) {
      this.btnBookmark.classList.add('active');
      this.btnBookmark.title = 'Remove bookmark';
    } else {
      this.btnBookmark.classList.remove('active');
      this.btnBookmark.title = 'Bookmark page';
    }
  }
}
