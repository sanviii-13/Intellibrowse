import { getSetting } from '../config.js';

export class TabManager extends EventTarget {
  constructor() {
    super();
    this.tabs = [];
    this.activeTabId = null;
    this.tabCounter = 0;
    this.container = document.getElementById('webview-container');
  }

  // Create a new tab
  createTab(url = null) {
    this.tabCounter++;
    const id = `tab-${this.tabCounter}`;
    const targetUrl = url || getSetting('homepage');

    // Create webview element
    const webview = document.createElement('webview');
    webview.setAttribute('id', `webview-${id}`);
    webview.setAttribute('src', targetUrl);
    // Resolve preload path absolutely from renderer window context
    const preloadPath = window.location.href.replace('renderer/index.html', 'preload/index.js');
    webview.setAttribute('preload', preloadPath);
    
    // Enable plugins and javascript
    webview.setAttribute('allowpopups', '');
    // Disable webSecurity to load local assets without CORS blocks
    webview.setAttribute('webpreferences', 'webSecurity=no, contextIsolation=yes');
    
    // Inject standard modern Chrome User-Agent to prevent sites like Google/Gmail/YouTube from blocking request
    webview.setAttribute('useragent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // Build tab state object
    const tab = {
      id,
      title: 'New Tab',
      url: targetUrl,
      favicon: '',
      webview,
      isLoading: false
    };

    // Append to container
    this.container.appendChild(webview);
    this.tabs.push(tab);

    // Register Webview event listeners
    this.bindWebviewEvents(tab);

    this.dispatchEvent(new CustomEvent('tab-created', { detail: { tab } }));

    // Set as active tab
    this.setActiveTab(id);

    return tab;
  }

  // Bind lifecycle and state update events for a single webview session
  bindWebviewEvents(tab) {
    const { webview, id } = tab;

    // Loading indicators
    webview.addEventListener('did-start-loading', () => {
      tab.isLoading = true;
      this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
    });

    webview.addEventListener('did-stop-loading', () => {
      tab.isLoading = false;
      tab.url = webview.getURL();
      
      // Save browsing history if URL is not an internal file
      if (tab.url && !tab.url.startsWith('file://')) {
        import('../modules/History.js').then(historyMod => {
          historyMod.addHistory(tab.title, tab.url);
        });
      }
      
      this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
    });

    // Handle page failures: redirect to homepage
    webview.addEventListener('did-fail-load', (e) => {
      // Avoid redirecting on subresource failures or aborts (error code -3 is aborted, e.g. when redirecting)
      if (e.isMainFrame && e.errorCode !== -3) {
        console.warn(`Page failed to load in webview: ${e.errorDescription} (${e.errorCode}). Redirecting to homepage.`);
        webview.setAttribute('src', getSetting('homepage'));
      }
    });

    webview.addEventListener('render-process-gone', (e) => {
      console.warn(`Webview render process crashed/gone. Redirecting to homepage.`);
      webview.setAttribute('src', getSetting('homepage'));
    });

    // Page URL changes
    webview.addEventListener('did-navigate', (e) => {
      tab.url = e.url;
      this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
    });

    webview.addEventListener('did-navigate-in-page', (e) => {
      tab.url = e.url;
      this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
    });

    // Title updates
    webview.addEventListener('page-title-updated', (e) => {
      tab.title = e.title;
      this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
    });

    // Favicon icon changes
    webview.addEventListener('page-favicon-updated', (e) => {
      if (e.favicons && e.favicons.length > 0) {
        tab.favicon = e.favicons[0];
        this.dispatchEvent(new CustomEvent('tab-updated', { detail: { tab } }));
      }
    });

    // Handle target="_blank" links: Open in a new IntelliBrowse tab
    webview.addEventListener('new-window', (e) => {
      this.createTab(e.url);
    });
  }

  // Close an existing tab
  closeTab(id) {
    const tabIndex = this.tabs.findIndex(t => t.id === id);
    if (tabIndex === -1) return;

    const closedTab = this.tabs[tabIndex];
    
    // Remove webview from HTML DOM
    if (closedTab.webview && closedTab.webview.parentNode) {
      closedTab.webview.parentNode.removeChild(closedTab.webview);
    }

    // Remove from array
    this.tabs.splice(tabIndex, 1);

    let nextActiveId = null;

    // Handle shift focus if the closed tab was active
    if (this.activeTabId === id) {
      if (this.tabs.length > 0) {
        // Activate adjacent tab
        const nextIndex = Math.min(tabIndex, this.tabs.length - 1);
        nextActiveId = this.tabs[nextIndex].id;
      }
    } else {
      nextActiveId = this.activeTabId;
    }

    this.dispatchEvent(new CustomEvent('tab-closed', { detail: { id, nextActiveId } }));

    if (this.tabs.length === 0) {
      this.createTab(); // Guarantee at least one active tab (opens default homepage)
    } else if (nextActiveId) {
      this.setActiveTab(nextActiveId);
    } else {
      this.activeTabId = null;
    }
  }

  // Set selected tab as active
  setActiveTab(id) {
    const tab = this.tabs.find(t => t.id === id);
    if (!tab) return;

    this.activeTabId = id;

    // Set classes on webview elements to show/hide
    this.tabs.forEach(t => {
      if (t.id === id) {
        t.webview.classList.add('active');
        // Set focus to the webview
        t.webview.focus();
      } else {
        t.webview.classList.remove('active');
      }
    });

    this.dispatchEvent(new CustomEvent('tab-activated', { detail: { tab } }));
  }

  // Accessors
  getActiveTab() {
    return this.tabs.find(t => t.id === this.activeTabId);
  }

  getTab(id) {
    return this.tabs.find(t => t.id === id);
  }
}
