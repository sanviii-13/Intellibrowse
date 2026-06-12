import { NLPManager } from '../translation/NLPManager.js';
import { ImageSearch } from '../cv/image-search/ImageSearch.js';
import { QRScanner } from '../cv/qr-scanner/QRScanner.js';
import { QRGenerator } from '../cv/qr-generator/QRGenerator.js';

export class Sidebar {
  constructor(tabManager) {
    this.tabManager = tabManager;

    // Components
    this.nlpManager = new NLPManager(tabManager);
    this.imageSearch = new ImageSearch();
    this.qrScanner = new QRScanner(tabManager);
    this.qrGenerator = new QRGenerator(tabManager);

    // Sidebar DOM Elements
    this.sidebarEl = document.getElementById('left-sidebar');
    this.btnHamburger = document.getElementById('btn-hamburger');
    
    this.btnBookmarks = document.getElementById('sidebar-btn-bookmarks');
    this.btnHistory = document.getElementById('sidebar-btn-history');
    this.btnSettings = document.getElementById('sidebar-btn-settings');

    // Sidebar Tool Items
    this.btnSummary = document.getElementById('sidebar-btn-summary');
    this.btnTranslate = document.getElementById('sidebar-btn-translate');
    this.btnReadAloud = document.getElementById('sidebar-btn-read-aloud');
    this.btnKeyPoints = document.getElementById('sidebar-btn-key-points');
    this.btnImageSearch = document.getElementById('sidebar-btn-image-search');
    this.btnQR = document.getElementById('sidebar-btn-qr');

    // Collapsible Sliding Panel Elements
    this.panelEl = document.getElementById('sidebar-panel');
    this.panelTitleEl = document.getElementById('sidebar-panel-title');
    this.panelContentEl = document.getElementById('sidebar-panel-content');
    this.btnClosePanel = document.getElementById('btn-close-sidebar-panel');

    this.activeToolId = null; // ID of the currently open tool inside panel

    this.initEvents();
  }

  initEvents() {
    // 1. Mobile Hamburger drawer toggle
    if (this.btnHamburger) {
      this.btnHamburger.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleMobileSidebar();
      });
    }

    // Close mobile drawer on document click
    document.addEventListener('click', (e) => {
      if (this.btnHamburger && !this.sidebarEl.contains(e.target) && e.target !== this.btnHamburger) {
        this.closeMobileSidebar();
      }
    });

    // 2. Link Bookmarks, History, and Settings modal triggers
  if (this.btnBookmarks) {
  this.btnBookmarks.addEventListener('click', () => {
    document.getElementById('btn-profile')?.click();

    setTimeout(() => {
      document.querySelector('[data-category="bookmarks"]')?.click();
    }, 100);

    this.closePanel();
    this.closeMobileSidebar();
  });
}

if (this.btnHistory) {
  this.btnHistory.addEventListener('click', () => {
    document.getElementById('btn-profile')?.click();

    setTimeout(() => {
      document.querySelector('[data-category="history"]')?.click();
    }, 100);

    this.closePanel();
    this.closeMobileSidebar();
  });
}

    if (this.btnSettings) {
      this.btnSettings.addEventListener('click', () => {
        const target = document.getElementById('btn-settings');
        if (target) target.click();
        this.closePanel();
        this.closeMobileSidebar();
      });
    }

    // 3. Panel close button trigger
    if (this.btnClosePanel) {
      this.btnClosePanel.addEventListener('click', () => {
        this.closePanel();
      });
    }

    // 4. Bind slide-out Panel Tool selectors
    if (this.btnSummary) {
      this.btnSummary.addEventListener('click', () => this.toggleTool('summary', 'Page Summary', (c) => this.nlpManager.renderSummary(c)));
    }

    if (this.btnTranslate) {
      this.btnTranslate.addEventListener('click', () => this.toggleTool('translate', 'Translation', (c) => this.nlpManager.renderTranslate(c)));
    }

    if (this.btnReadAloud) {
      this.btnReadAloud.addEventListener('click', () => this.toggleTool('readaloud', 'Read Aloud', (c) => this.nlpManager.renderReadAloud(c)));
    }

    if (this.btnKeyPoints) {
      this.btnKeyPoints.addEventListener('click', () => this.toggleTool('keypoints', 'Key Points Extraction', (c) => this.nlpManager.renderKeyPoints(c)));
    }

    if (this.btnImageSearch) {
      this.btnImageSearch.addEventListener('click', () => this.toggleTool('imagesearch', 'Image Search', (c) => this.imageSearch.render(c)));
    }

    if (this.btnQR) {
      this.btnQR.addEventListener('click', () => this.toggleTool('qr', 'QR Utility', (c) => this.renderQRUtility(c)));
    }
  }

  toggleTool(toolId, title, renderFn) {
    this.closeMobileSidebar();

    // Toggle close if clicking on the already active tool tab
    if (this.activeToolId === toolId) {
      this.closePanel();
      return;
    }

    this.cleanupActiveTool();
    this.activeToolId = toolId;
    this.panelTitleEl.textContent = title;
    this.panelContentEl.innerHTML = '';
    
    // Highlight sidebar icon selection
    this.updateActiveIconState(toolId);
    
    renderFn(this.panelContentEl);
    this.panelEl.classList.remove('hidden');
  }

  updateActiveIconState(toolId) {
    const tools = [
      { id: 'summary', btn: this.btnSummary },
      { id: 'translate', btn: this.btnTranslate },
      { id: 'readaloud', btn: this.btnReadAloud },
      { id: 'keypoints', btn: this.btnKeyPoints },
      { id: 'imagesearch', btn: this.btnImageSearch },
      { id: 'qr', btn: this.btnQR }
    ];

    tools.forEach(t => {
      if (t.btn) {
        if (t.id === toolId) {
          t.btn.classList.add('active');
          t.btn.style.color = 'var(--accent-primary)';
          t.btn.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
        } else {
          t.btn.classList.remove('active');
          t.btn.style.color = '';
          t.btn.style.backgroundColor = '';
        }
      }
    });
  }

  closePanel() {
    this.cleanupActiveTool();
    this.activeToolId = null;
    if (this.panelEl) {
      this.panelEl.classList.add('hidden');
    }
    this.updateActiveIconState(null);
  }

  // Combined QR view rendering containing tab toggles for Scan vs Generate
  renderQRUtility(container) {
    container.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <div class="auth-tabs" style="margin-bottom: 8px;">
          <button id="qr-main-tab-scan" class="auth-tab active" style="font-size: 11px; padding: 6px;">Scan QR</button>
          <button id="qr-main-tab-generate" class="auth-tab" style="font-size: 11px; padding: 6px;">Generate QR</button>
        </div>
        <div id="qr-sub-utility-container"></div>
      </div>
    `;

    const subContainer = document.getElementById('qr-sub-utility-container');
    const tabScan = document.getElementById('qr-main-tab-scan');
    const tabGen = document.getElementById('qr-main-tab-generate');

    const showScan = () => {
      tabScan.classList.add('active');
      tabGen.classList.remove('active');
      this.qrGenerator.panelContainer = null;
      this.qrScanner.render(subContainer);
    };

    const showGen = () => {
      tabGen.classList.add('active');
      tabScan.classList.remove('active');
      this.qrScanner.cleanup();
      this.qrGenerator.render(subContainer);
    };

    if (tabScan && tabGen) {
      tabScan.addEventListener('click', showScan);
      tabGen.addEventListener('click', showGen);
    }

    // Default to scan
    showScan();
  }

  cleanupActiveTool() {
    // Release streams and speak synthesis loops
    this.qrScanner.cleanup();
    this.nlpManager.cleanup();
  }

  toggleMobileSidebar() {
    this.sidebarEl.classList.toggle('mobile-open');
  }

  closeMobileSidebar() {
    this.sidebarEl.classList.remove('mobile-open');
  }
}
