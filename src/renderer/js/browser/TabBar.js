export class TabBar {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.tabsListEl = document.getElementById('tabs-list');
    this.btnNewTab = document.getElementById('btn-new-tab');

    this.initEvents();
  }

  initEvents() {
    // Listen to tab events
    this.tabManager.addEventListener('tab-created', () => this.render());
    this.tabManager.addEventListener('tab-closed', () => this.render());
    this.tabManager.addEventListener('tab-activated', () => this.render());
    this.tabManager.addEventListener('tab-updated', (e) => this.updateTabUI(e.detail.tab));

    // Handle new tab button click
    this.btnNewTab.addEventListener('click', () => {
      this.tabManager.createTab();
    });
  }

  // Complete re-render of the tabs list
  render() {
    this.tabsListEl.innerHTML = '';
    
    this.tabManager.tabs.forEach(tab => {
      const tabEl = document.createElement('div');
      tabEl.className = `browser-tab ${tab.id === this.tabManager.activeTabId ? 'active' : ''}`;
      tabEl.setAttribute('id', `tab-ui-${tab.id}`);
      
      // Default SVG fallback for favicon
      const faviconSrc = tab.favicon || this.getDefaultFavicon();
      
      tabEl.innerHTML = `
        <img class="tab-favicon" src="${faviconSrc}" alt="globe" onerror="this.src='${this.getDefaultFavicon()}'">
        <span class="tab-title">${tab.title}</span>
        <button class="tab-close" data-id="${tab.id}">&times;</button>
      `;

      // Event: click to switch tab
      tabEl.addEventListener('click', (e) => {
        if (e.target.classList.contains('tab-close')) return;
        this.tabManager.setActiveTab(tab.id);
      });

      // Event: middle click to close tab
      tabEl.addEventListener('auxclick', (e) => {
        if (e.button === 1) { // Middle button
          e.preventDefault();
          this.tabManager.closeTab(tab.id);
        }
      });

      // Event: click close button
      const closeBtn = tabEl.querySelector('.tab-close');
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.tabManager.closeTab(tab.id);
      });

      this.tabsListEl.appendChild(tabEl);
    });

    // Auto-scroll the active tab into view if container overflows
    this.scrollActiveTabIntoView();
  }

  // Update only a single tab UI element (optimizes performance)
  updateTabUI(tab) {
    const tabEl = document.getElementById(`tab-ui-${tab.id}`);
    if (!tabEl) return;

    // Update title
    const titleEl = tabEl.querySelector('.tab-title');
    if (titleEl) {
      titleEl.textContent = tab.title || 'New Tab';
    }

    // Update favicon
    const faviconEl = tabEl.querySelector('.tab-favicon');
    if (faviconEl) {
      faviconEl.src = tab.favicon || this.getDefaultFavicon();
    }
  }

  scrollActiveTabIntoView() {
    const activeTabEl = this.tabsListEl.querySelector('.browser-tab.active');
    if (activeTabEl) {
      activeTabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }

  getDefaultFavicon() {
    // Returns a base64 encoded globe icon so we don't have to load external images
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%2394a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
  }
}
