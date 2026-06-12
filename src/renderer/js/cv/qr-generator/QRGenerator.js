export class QRGenerator {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.panelContainer = null;
  }

  async render(container) {
    this.panelContainer = container;
    
    // Get current tab URL
    const activeTab = this.tabManager.getActiveTab();
    const currentUrl = activeTab ? activeTab.url : 'https://intellibrowse.com';
    
    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left; align-items: center;">
        <div style="width: 100%;">
          <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">Computer Vision QR Utility</p>
          <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Generate QR Code</h4>
          <p style="font-size:11px; color:var(--text-secondary); line-height:1.4; margin-bottom: 12px;">
            Generates a high-quality scan code representing the active webpage URL. Scan this with any device to navigate immediately.
          </p>
        </div>

        <div id="qr-gen-loading" style="padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
          <div id="page-loading-spinner" style="margin-bottom: 8px;"></div>
          <span style="font-size: 10px; color: var(--text-muted);">Generating scan pattern...</span>
        </div>

        <div id="qr-gen-result" style="display: none; flex-direction: column; align-items: center; gap: 12px; background-color: #ffffff; padding: 16px; border-radius: var(--border-radius-lg); box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
          <img id="qr-gen-img" src="" alt="Generated QR Link" style="width: 180px; height: 180px; object-fit: contain;">
        </div>

        <div style="width: 100%; margin-top: 8px;">
          <span style="font-size: 10px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Active URL Target</span>
          <p style="font-size: 12px; font-weight: 600; color: var(--accent-primary); word-break: break-all; margin-top: 4px;">${currentUrl}</p>
        </div>
      </div>
    `;

    try {
      // Execute QR generating preload call
      const qrDataUrl = await window.api.generateQR(currentUrl);
      
      const loadingEl = document.getElementById('qr-gen-loading');
      const resultEl = document.getElementById('qr-gen-result');
      const imgEl = document.getElementById('qr-gen-img');

      if (loadingEl && resultEl && imgEl) {
        imgEl.src = qrDataUrl;
        loadingEl.style.display = 'none';
        resultEl.style.display = 'flex';
      }
    } catch (err) {
      const loadingEl = document.getElementById('qr-gen-loading');
      if (loadingEl) {
        loadingEl.innerHTML = `<p style="color:var(--accent-danger); font-size:11px;">⚠️ QR Generation Failed: ${err.message}</p>`;
      }
    }
  }
}
