export class ImageSearch {
  constructor() {
    this.panelContainer = null;
    this.uploadedImageBase64 = '';
    this.catalog = [];
    this.catalogLoadingPromise = null;
    this.loadCatalog();
  }

  async loadCatalog() {
    if (this.catalogLoadingPromise) return this.catalogLoadingPromise;
    this.catalogLoadingPromise = (async () => {
      try {
        const response = await fetch('js/cv/image-search/catalog_vectors.json');
        this.catalog = await response.json();
        console.log('Successfully loaded image search catalog. Size:', this.catalog.length);
      } catch (err) {
        console.error('Failed to load image search catalog:', err);
      }
    })();
    return this.catalogLoadingPromise;
  }

  // Dynamic UI builder inside the sidebar panel
  render(container) {
    this.panelContainer = container;
    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">Computer Vision Search</p>
        <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Semantic Image Search</h4>
        <p style="font-size:11px; color:var(--text-secondary); line-height:1.4;">
          Upload or drag and drop an image. Our semantic engine uses CLIP feature embeddings to find visually similar items.
        </p>

        <!-- Drag and drop container -->
        <div class="image-search-upload-zone" id="img-search-drop-zone">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 32px; height: 32px; color: var(--accent-primary); margin-bottom: 6px;">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <span style="font-size:11px; font-weight:600;">Click or drop image here</span>
          <input type="file" id="img-search-file-input" accept="image/*" style="display:none;">
        </div>

        <div class="image-search-preview-container" id="img-search-preview-box" style="display:none;">
          <img class="image-search-preview" id="img-search-preview-img" src="">
          <button class="primary-button" id="btn-cv-analyze-img" style="font-size:11px; padding:6px 12px;">🔍 Analyze Semantics</button>
        </div>

        <div id="img-search-results-section" style="display:none;">
          <div class="dropdown-divider" style="margin: 12px 0;"></div>
          <p style="font-size:11px; color:var(--text-muted); font-weight:600;">Semantically Similar Matches</p>
          <div class="image-results-grid" id="img-search-results-grid"></div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    const dropZone = document.getElementById('img-search-drop-zone');
    const fileInput = document.getElementById('img-search-file-input');
    const previewBox = document.getElementById('img-search-preview-box');
    const previewImg = document.getElementById('img-search-preview-img');
    const btnAnalyze = document.getElementById('btn-cv-analyze-img');

    if (dropZone && fileInput) {
      dropZone.addEventListener('click', () => fileInput.click());

      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });

      dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
      });

      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
          this.loadPreview(e.dataTransfer.files[0], previewBox, previewImg);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          this.loadPreview(e.target.files[0], previewBox, previewImg);
        }
      });
    }

    if (btnAnalyze) {
      btnAnalyze.addEventListener('click', () => this.analyzeAndMatch());
    }
  }

  loadPreview(file, previewBox, previewImg) {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.uploadedImageBase64 = e.target.result;
      previewImg.src = this.uploadedImageBase64;
      previewBox.style.display = 'flex';
      document.getElementById('img-search-results-section').style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  // Preprocesses pixels and extracts semantic matches using local Cosine Similarity
  async analyzeAndMatch() {
    const previewImg = document.getElementById('img-search-preview-img');
    if (!previewImg || !previewImg.src) return;

    const resultsSection = document.getElementById('img-search-results-section');
    const resultsGrid = document.getElementById('img-search-results-grid');
    
    resultsSection.style.display = 'block';
    resultsGrid.innerHTML = `
      <div style="grid-column: span 2; display:flex; flex-direction:column; align-items:center; padding: 14px;">
        <div id="page-loading-spinner" style="margin-bottom:8px;"></div>
        <span style="font-size:10px; color:var(--text-muted);">Generating CLIP embeddings...</span>
      </div>
    `;

    try {
      // 1. Ensure catalog is loaded
      await this.loadCatalog();

      if (!this.catalog || this.catalog.length === 0) {
        throw new Error('Image search catalog database is empty or could not be loaded.');
      }

      // 2. Main-Process IPC call to get the 512-dimension CLIP embedding vector
      const imgEmbedding = await window.api.getCLIPEmbedding(this.uploadedImageBase64);

      if (!imgEmbedding || !Array.isArray(imgEmbedding)) {
        throw new Error('Could not generate visual CLIP embedding.');
      }

      // 3. Compute Cosine Similarity against catalog items
      const matches = this.catalog.map(item => {
        const sim = this.computeCosineSimilarity(imgEmbedding, item.vector);
        // Map cosine similarity [-1, 1] into standard percentages [0%, 100%]
        const percentage = Math.max(0, Math.min(100, Math.round(((sim + 1) / 2) * 100)));
        return { ...item, matchScore: percentage };
      });

      // 4. Ranking and Category Filtering:
      // Sort matches descending to find the top match
      matches.sort((a, b) => b.matchScore - a.matchScore);
      
      const topMatch = matches[0];
      const detectedCategory = topMatch ? topMatch.category : null;
      console.log('Top match similarity:', topMatch ? topMatch.matchScore + '%' : 'N/A', 'Detected category:', detectedCategory);

      // Filter matches to only include the detected category to exclude unrelated categories
      const relevantMatches = matches.filter(m => m.category === detectedCategory);

      if (relevantMatches.length === 0) {
        resultsGrid.innerHTML = `
          <div style="grid-column: span 2; padding: 12px; text-align: center; color: var(--text-muted); font-size: 11px;">
            No highly similar matches found.
          </div>
        `;
        return;
      }

      resultsGrid.innerHTML = relevantMatches.map(m => `
        <div class="image-result-card">
          <img class="image-result-img" src="${m.url}" alt="${m.name}">
          <div class="image-result-meta">
            <span class="image-result-name" title="${m.name}">${m.name}</span>
            <span style="font-size:10px; color:var(--text-muted); margin-bottom: 2px;">${m.category}</span>
            <span class="image-result-match">${m.matchScore}% Match</span>
          </div>
        </div>
      `).join('');
    } catch (error) {
      console.error('CLIP semantic search failed:', error);
      resultsGrid.innerHTML = `
        <div style="grid-column: span 2; padding: 12px; text-align: center; color: var(--accent-danger); font-size: 11px;">
          ⚠️ Search failed: ${error.message}
        </div>
      `;
    }
  }

  computeCosineSimilarity(vectorA, vectorB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

