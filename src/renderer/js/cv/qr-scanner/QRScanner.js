export class QRScanner {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.panelContainer = null;
    
    // Webcam state
    this.videoStream = null;
    this.scanIntervalId = null;
    this.isScanning = false;
  }

  render(container) {
    this.panelContainer = container;
    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">Computer Vision QR Utility</p>
        <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Scan QR Code</h4>
        
        <div class="auth-tabs" style="margin-bottom: 12px;">
          <button id="qr-tab-upload" class="auth-tab active" style="font-size: 11px; padding: 6px;">Image Upload</button>
          <button id="qr-tab-camera" class="auth-tab" style="font-size: 11px; padding: 6px;">Live Camera</button>
        </div>

        <!-- Section 1: File Upload Scanning -->
        <div id="qr-upload-section">
          <div class="image-search-upload-zone" id="qr-file-drop-zone">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 32px; height: 32px; color: var(--accent-primary); margin-bottom: 6px;">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            <span style="font-size:11px; font-weight:600;">Upload QR Code Image</span>
            <input type="file" id="qr-file-input" accept="image/*" style="display:none;">
          </div>
        </div>

        <!-- Section 2: Camera Feed Scanning -->
        <div id="qr-camera-section" style="display:none;">
          <div class="camera-feed-container">
            <video class="camera-video" id="qr-camera-video" autoplay playsinline></video>
            <div class="camera-overlay">
              <div style="width: 60%; height: 60%; border: 2px dashed var(--accent-primary); position: relative;"></div>
              <div class="camera-scan-laser"></div>
            </div>
          </div>
          <button class="primary-button" id="btn-toggle-camera-feed" style="font-size:11px; padding:6px 12px; margin-top: 10px; width: 100%; background-color: var(--accent-danger);">Stop Camera</button>
        </div>

        <!-- Decode Output Result -->
        <div id="qr-scan-result-box" style="display:none; margin-top: 12px; padding: 12px; border-radius: var(--border-radius-md); background-color: rgba(255, 255, 255, 0.03); border: 1px solid var(--glass-border);">
          <span style="font-size: 10px; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Scan Result</span>
          <p style="font-size: 12px; font-weight: 600; color: var(--text-primary); margin-top: 4px; word-break: break-all;" id="qr-scan-decoded-text"></p>
          <div style="display: flex; gap: 8px; margin-top: 10px;" id="qr-actions-row">
            <button class="primary-button" id="btn-qr-open-tab" style="font-size: 11px; padding: 6px 10px;">Open URL</button>
            <button class="primary-button" id="btn-qr-copy-clipboard" style="font-size: 11px; padding: 6px 10px; background-color: var(--bg-tertiary);">Copy text</button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    const tabUpload = document.getElementById('qr-tab-upload');
    const tabCamera = document.getElementById('qr-tab-camera');
    const uploadSection = document.getElementById('qr-upload-section');
    const cameraSection = document.getElementById('qr-camera-section');

    const dropZone = document.getElementById('qr-file-drop-zone');
    const fileInput = document.getElementById('qr-file-input');
    const btnToggleCamera = document.getElementById('btn-toggle-camera-feed');

    if (tabUpload && tabCamera) {
      tabUpload.addEventListener('click', () => {
        tabUpload.classList.add('active');
        tabCamera.classList.remove('active');
        uploadSection.style.display = 'block';
        cameraSection.style.display = 'none';
        this.stopWebcam();
      });

      tabCamera.addEventListener('click', () => {
        tabCamera.classList.add('active');
        tabUpload.classList.remove('active');
        cameraSection.style.display = 'block';
        uploadSection.style.display = 'none';
        this.startWebcam();
      });
    }

    if (dropZone && fileInput) {
      dropZone.addEventListener('click', () => fileInput.click());

      // Drag and drop bindings
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
          this.scanFile(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          this.scanFile(e.target.files[0]);
        }
      });
    }

    if (btnToggleCamera) {
      btnToggleCamera.addEventListener('click', () => {
        if (this.isScanning) {
          this.stopWebcam();
          btnToggleCamera.textContent = 'Start Camera';
          btnToggleCamera.style.backgroundColor = 'var(--accent-color)';
        } else {
          this.startWebcam();
          btnToggleCamera.textContent = 'Stop Camera';
          btnToggleCamera.style.backgroundColor = 'var(--accent-danger)';
        }
      });
    }
  }

  // Handle uploaded QR image scan
  scanFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // OpenCV-style threshold binarization preprocessing to improve decoding success
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
          const binary = gray > 127 ? 255 : 0;
          data[i] = binary;
          data[i+1] = binary;
          data[i+2] = binary;
        }
        ctx.putImageData(imgData, 0, 0);

        const result = window.api.scanQR(imgData.data, imgData.width, imgData.height);
        
        if (result) {
          this.showResult(result);
        } else {
          alert('Could not decode QR code. Please ensure the image is clear and contains a valid QR pattern.');
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Handle Camera feeds
  async startWebcam() {
    const video = document.getElementById('qr-camera-video');
    if (!video) return;

    try {
      this.videoStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 320, height: 240 }
      });
      video.srcObject = this.videoStream;
      this.isScanning = true;
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      this.scanIntervalId = setInterval(() => {
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;

          // Apply local CV thresholding preprocessing
          for (let i = 0; i < data.length; i += 4) {
            const gray = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
            const binary = gray > 127 ? 255 : 0;
            data[i] = binary;
            data[i+1] = binary;
            data[i+2] = binary;
          }
          ctx.putImageData(imgData, 0, 0);

          const result = window.api.scanQR(imgData.data, imgData.width, imgData.height);
          
          if (result) {
            this.stopWebcam();
            this.showResult(result);
            
            const btnToggle = document.getElementById('btn-toggle-camera-feed');
            if (btnToggle) {
              btnToggle.textContent = 'Start Camera';
              btnToggle.style.backgroundColor = 'var(--accent-color)';
            }
          }
        }
      }, 300);
    } catch (err) {
      console.error('Camera access failed:', err);
      alert('Camera initialization failed. Please make sure camera hardware is connected and application permission is allowed.');
    }
  }

  stopWebcam() {
    this.isScanning = false;
    
    if (this.scanIntervalId) {
      clearInterval(this.scanIntervalId);
      this.scanIntervalId = null;
    }

    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }

    const video = document.getElementById('qr-camera-video');
    if (video) {
      video.srcObject = null;
    }
  }

  showResult(decodedText) {
    const resultBox = document.getElementById('qr-scan-result-box');
    const resultText = document.getElementById('qr-scan-decoded-text');
    const btnOpenTab = document.getElementById('btn-qr-open-tab');
    const btnCopy = document.getElementById('btn-qr-copy-clipboard');

    if (!resultBox || !resultText) return;

    resultText.textContent = decodedText;
    resultBox.style.display = 'block';

    const isUrl = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/.test(decodedText);
    
    if (isUrl) {
      btnOpenTab.style.display = 'inline-flex';
      btnOpenTab.onclick = () => {
        let finalUrl = decodedText;
        if (!/^https?:\/\//i.test(finalUrl)) {
          finalUrl = 'https://' + finalUrl;
        }
        this.tabManager.createTab(finalUrl);
        const closeBtn = document.getElementById('btn-close-sidebar-panel');
        if (closeBtn) closeBtn.click();
      };
    } else {
      btnOpenTab.style.display = 'none';
    }

    btnCopy.onclick = () => {
      navigator.clipboard.writeText(decodedText);
      alert('✓ Text copied to clipboard!');
    };
  }

  cleanup() {
    this.stopWebcam();
  }
}
