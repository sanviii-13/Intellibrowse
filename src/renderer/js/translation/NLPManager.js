import { callGroq } from '../ai/groq.js';

export class NLPManager {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.panelContainer = null;
    
    // TTS speech synthesis states
    this.currentUtterance = null;
    this.isSpeaking = false;
    this.isPaused = false;

    // Supported languages for translation
    this.languages = [
      { name: 'English', code: 'English' },
      { name: 'Hindi', code: 'Hindi' },
      { name: 'Tamil', code: 'Tamil' },
      { name: 'Kannada', code: 'Kannada' },
      { name: 'Telugu', code: 'Telugu' },
      { name: 'Malayalam', code: 'Malayalam' },
      { name: 'Marathi', code: 'Marathi' },
      { name: 'Gujarati', code: 'Gujarati' },
      { name: 'Punjabi', code: 'Punjabi' },
      { name: 'Bengali', code: 'Bengali' },
      { name: 'French', code: 'French' },
      { name: 'German', code: 'German' },
      { name: 'Spanish', code: 'Spanish' },
      { name: 'Italian', code: 'Italian' },
      { name: 'Portuguese', code: 'Portuguese' },
      { name: 'Arabic', code: 'Arabic' },
      { name: 'Chinese', code: 'Chinese' },
      { name: 'Japanese', code: 'Japanese' },
      { name: 'Korean', code: 'Korean' },
      { name: 'Russian', code: 'Russian' },
      { name: 'Turkish', code: 'Turkish' },
      { name: 'Dutch', code: 'Dutch' },
      { name: 'Polish', code: 'Polish' },
      { name: 'Swedish', code: 'Swedish' },
      { name: 'Vietnamese', code: 'Vietnamese' },
      { name: 'Thai', code: 'Thai' },
      { name: 'Indonesian', code: 'Indonesian' },
      { name: 'Hebrew', code: 'Hebrew' },
      { name: 'Greek', code: 'Greek' },
      { name: 'Czech', code: 'Czech' }
    ];
    this.selectedLanguage = 'Spanish'; // Default
  }

  // Renders Translate UI inside sliding sidebar panel
  renderTranslate(container) {
    this.panelContainer = container;
    this.stopReadAloud(); // Stop reading if switching tools

    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">NLP Translate Utility</p>
        <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Translate Page</h4>
        
        <div class="setting-group">
          <label for="nlp-trans-search">Target Language</label>
          <input type="text" id="nlp-trans-search" class="translator-search-input" placeholder="Search language... (e.g. Hindi, French)">
        </div>

        <div id="nlp-trans-suggestions" class="translator-suggestions-area" style="margin-top: -6px;"></div>

        <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 4px;">
          Selected Target: <strong id="nlp-trans-lang-label" style="color: var(--accent-primary);">${this.selectedLanguage}</strong>
        </div>

        <div class="setting-group">
          <label for="nlp-translate-source">Source Content</label>
          <select id="nlp-translate-source" style="width: 100%;">
            <option value="page">Active Webpage (DOM Inline)</option>
            <option value="selected">Selected Webpage Text</option>
            <option value="custom">Custom Entered Text</option>
          </select>
        </div>

        <div class="setting-group" id="nlp-translate-custom-container" style="display:none;">
          <label for="nlp-translate-custom-text">Custom Text to Translate</label>
          <textarea id="nlp-translate-custom-text" rows="4" style="width: 100%; background: rgba(15,23,42,0.4); color: var(--text-primary); border: 1px solid var(--border-color); border-radius: 4px; padding: 6px; font-size: 12px; resize: vertical;" placeholder="Type or paste text here..."></textarea>
        </div>

        <button class="primary-button" id="btn-nlp-run-translate" style="font-size:11px; padding:8px; margin-top: 4px;">Translate</button>

        <div id="nlp-translate-output-box" style="display:none; margin-top: 8px;">
          <div class="dropdown-divider" style="margin: 12px 0;"></div>
          <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Translation Result</span>
          <div id="nlp-translate-text" style="font-size:12px; line-height:1.5; color:var(--text-secondary); max-height: 280px; overflow-y: auto; margin-top: 8px; padding-right:4px;"></div>
        </div>
      </div>
    `;

    const sourceSelect = document.getElementById('nlp-translate-source');
    const customContainer = document.getElementById('nlp-translate-custom-container');
    if (sourceSelect && customContainer) {
      sourceSelect.onchange = () => {
        if (sourceSelect.value === 'custom') {
          customContainer.style.display = 'block';
        } else {
          customContainer.style.display = 'none';
        }
      };
    }

    this.initTranslatorEvents();

    document.getElementById('btn-nlp-run-translate').onclick = () => this.runTranslation();
  }

  initTranslatorEvents() {
    this.transSearch = document.getElementById('nlp-trans-search');
    this.transSuggestions = document.getElementById('nlp-trans-suggestions');
    this.transLangLabel = document.getElementById('nlp-trans-lang-label');

    this.renderSuggestions('');

    if (this.transSearch) {
      this.transSearch.addEventListener('input', (e) => {
        this.renderSuggestions(e.target.value.trim());
      });
    }
  }

  renderSuggestions(query) {
    if (!this.transSuggestions) return;
    this.transSuggestions.innerHTML = '';

    const filtered = this.languages.filter(lang =>
      lang.name.toLowerCase().includes(query.toLowerCase())
    );

    filtered.slice(0, 8).forEach(lang => {
      const pill = document.createElement('span');
      pill.className = `suggestion-pill ${lang.name === this.selectedLanguage ? 'active' : ''}`;
      pill.textContent = lang.name;
      pill.addEventListener('click', () => {
        this.selectedLanguage = lang.name;
        if (this.transLangLabel) this.transLangLabel.textContent = lang.name;
        this.renderSuggestions(this.transSearch ? this.transSearch.value.trim() : '');
      });
      this.transSuggestions.appendChild(pill);
    });
  }

  // Renders Read Aloud UI inside sliding sidebar panel
  renderReadAloud(container) {
    this.panelContainer = container;
    this.stopReadAloud();

    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left; align-items: center;">
        <div style="width:100%;">
          <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">NLP Speech Utility</p>
          <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Read Aloud Page</h4>
          <p style="font-size:11px; color:var(--text-secondary); line-height:1.4; margin-bottom: 16px;">
            IntelliBrowse NLP speech synthesis will extract and read the main text content or selected text of the active webpage aloud.
          </p>
        </div>

        <div class="setting-group" style="width:100%;">
          <label for="nlp-speech-source">Source Content</label>
          <select id="nlp-speech-source" style="width: 100%;">
            <option value="page">Active Webpage</option>
            <option value="selected">Selected Text</option>
          </select>
        </div>

        <div style="display:flex; gap:12px; justify-content: center; width: 100%;">
          <!-- Play -->
          <button class="primary-button" id="btn-speech-play" style="width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background-color: var(--accent-success);">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:20px; height:20px; color:#ffffff;">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </button>
          
          <!-- Pause -->
          <button class="primary-button" id="btn-speech-pause" style="width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background-color: var(--accent-color);" disabled>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:20px; height:20px; color:#ffffff;">
              <rect x="6" y="4" width="4" height="16"></rect>
              <rect x="14" y="4" width="4" height="16"></rect>
            </svg>
          </button>

          <!-- Stop -->
          <button class="primary-button" id="btn-speech-stop" style="width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background-color: var(--accent-danger);" disabled>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:20px; height:20px; color:#ffffff;">
              <rect x="4" y="4" width="16" height="16"></rect>
            </svg>
          </button>
        </div>

        <div id="speech-status-indicator" style="font-size:11px; margin-top: 12px; color: var(--text-muted);">
          Speech status: Idle
        </div>
      </div>
    `;

    // Bind playback clicks
    document.getElementById('btn-speech-play').onclick = () => this.playSpeech();
    document.getElementById('btn-speech-pause').onclick = () => this.pauseSpeech();
    document.getElementById('btn-speech-stop').onclick = () => this.stopSpeechPlayback();
  }

  // Renders Key Points UI inside sliding sidebar panel
  renderKeyPoints(container) {
    this.panelContainer = container;
    this.stopReadAloud();

    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">NLP Extraction Utility</p>
        <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Extract Key Points</h4>
        <p style="font-size:11px; color:var(--text-secondary); line-height:1.4;">
          Extract key points from webpage contents, selected text, uploaded PDF contents, or custom text.
        </p>

        <div class="setting-group">
          <label for="nlp-kp-source">Source Content</label>
          <select id="nlp-kp-source" style="width: 100%;">
            <option value="page">Active Webpage</option>
            <option value="selected">Selected Text</option>
            <option value="pdf">Uploaded PDF/File</option>
            <option value="custom">Custom Text</option>
          </select>
        </div>

        <div class="setting-group" id="nlp-kp-custom-container" style="display:none;">
          <label for="nlp-kp-custom-text">Custom Text to Extract</label>
          <textarea id="nlp-kp-custom-text" rows="4" style="width: 100%; background: var(--bg-input); color: var(--text-main); border: 1px solid var(--border-color); border-radius: 4px; padding: 6px; font-size: 12px; resize: vertical;" placeholder="Type or paste text here..."></textarea>
        </div>

        <button class="primary-button" id="btn-nlp-run-kp" style="font-size:11px; padding:8px; margin-top: 4px;">Extract Points</button>

        <div id="nlp-kp-output-box" style="display:none; margin-top: 8px;">
          <div class="dropdown-divider" style="margin: 12px 0;"></div>
          <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Key Takeaways</span>
          <div id="nlp-kp-text" style="font-size:12px; line-height:1.5; color:var(--text-secondary); max-height: 280px; overflow-y: auto; margin-top: 8px; padding-right:4px;"></div>
        </div>
      </div>
    `;

    const sourceSelect = document.getElementById('nlp-kp-source');
    const customContainer = document.getElementById('nlp-kp-custom-container');
    if (sourceSelect && customContainer) {
      sourceSelect.onchange = () => {
        if (sourceSelect.value === 'custom') {
          customContainer.style.display = 'block';
        } else {
          customContainer.style.display = 'none';
        }
      };
    }

    document.getElementById('btn-nlp-run-kp').onclick = () => this.runKeyPoints();
  }

  // Renders Summary UI inside sliding sidebar panel
  renderSummary(container) {
    this.panelContainer = container;
    this.stopReadAloud();

    this.panelContainer.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <p style="font-size:11px; color:var(--text-muted); text-transform:uppercase; font-weight:700; letter-spacing:0.5px;">NLP Summarization Utility</p>
        <h4 style="font-size:14px; font-weight:600; margin-top:-4px;">Generate Page Summary</h4>
        <p style="font-size:11px; color:var(--text-secondary); line-height:1.4;">
          Produces a concise, readable summary of the active webpage's primary content.
        </p>

        <button class="primary-button" id="btn-nlp-run-summary" style="font-size:11px; padding:8px; margin-top: 4px;">Generate Summary</button>

        <div id="nlp-summary-output-box" style="display:none; margin-top: 8px;">
          <div class="dropdown-divider" style="margin: 12px 0;"></div>
          <span style="font-size:10px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">Summary Result</span>
          <div id="nlp-summary-text" style="font-size:12px; line-height:1.5; color:var(--text-secondary); max-height: 280px; overflow-y: auto; margin-top: 8px; padding-right:4px;"></div>
        </div>
      </div>
    `;

    document.getElementById('btn-nlp-run-summary').onclick = () => this.runSummary();
  }

  // Page reading text extractor
  async getActivePageText() {
    if (!this.tabManager) return '';
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab || !activeTab.webview) return '';
    try {
      return await activeTab.webview.executeJavaScript('document.body.innerText');
    } catch (err) {
      console.warn('Failed to retrieve page text content:', err);
      return '';
    }
  }

  // Selected text extractor
  async getSelectedText() {
    if (!this.tabManager) return '';
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab || !activeTab.webview) return '';
    try {
      return await activeTab.webview.executeJavaScript('window.getSelection().toString()');
    } catch (err) {
      console.warn('Failed to retrieve selected text content:', err);
      return '';
    }
  }

  // Translation handler
  async runTranslation() {
    const sourceSelect = document.getElementById('nlp-translate-source');
    const sourceVal = sourceSelect ? sourceSelect.value : 'page';

    const outputBox = document.getElementById('nlp-translate-output-box');
    const outputText = document.getElementById('nlp-translate-text');

    if (sourceVal === 'page') {
      const activeTab = this.tabManager.getActiveTab();
      if (!activeTab || !activeTab.webview) {
        alert('No active tab session found.');
        return;
      }

      outputBox.style.display = 'block';
      outputText.innerHTML = `<div style="display:flex; align-items:center; gap:8px;"><div id="page-loading-spinner"></div><span style="font-size:10px; color:var(--text-muted);">Parsing webpage DOM text nodes...</span></div>`;

      try {
        // Extract top 100 visible text nodes content from the active tab's page
        const getNodesScript = `
          (() => {
            const textNodes = [];
            const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
              acceptNode: (node) => {
                const parent = node.parentNode;
                if (!parent) return NodeFilter.FILTER_REJECT;
                const tag = parent.tagName.toUpperCase();
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') {
                  return NodeFilter.FILTER_REJECT;
                }
                const text = node.nodeValue.trim();
                if (!text || text.length < 2) return NodeFilter.FILTER_REJECT;
                
                const rect = parent.getBoundingClientRect();
                if (rect.width === 0 && rect.height === 0) return NodeFilter.FILTER_REJECT;
                
               return NodeFilter.FILTER_ACCEPT;
              }
            });
            let node;
            while (node = walk.nextNode()) {
  textNodes.push(node.nodeValue.trim());
}
return textNodes.slice(0, 25);
          })()
        `;

        const originalTexts = await activeTab.webview.executeJavaScript(getNodesScript);
        if (!originalTexts || originalTexts.length === 0) {
          outputText.innerHTML = `<span style="color:var(--text-secondary);">No translateable page content found in the active tab.</span>`;
          return;
        }

        outputText.innerHTML = `<div style="display:flex; align-items:center; gap:8px;"><div id="page-loading-spinner"></div><span style="font-size:10px; color:var(--text-muted);">Translating ${originalTexts.length} elements to ${this.selectedLanguage}...</span></div>`;

        // Request translated JSON from Groq
        const messages = [
          { role: 'system', content: `You are an inline DOM translator. You will receive a JSON array of string values. Translate each of them into ${this.selectedLanguage}. Respond STRICTLY with a valid JSON array of translated strings in the exact same index order. Do not include markdown codeblocks (like \`\`\`json) or any comments. Only return the raw JSON array.` },
          { role: 'user', content: JSON.stringify(originalTexts.slice(0, 10)) }
        ];
        
        console.log("Sending nodes:", originalTexts.length);
console.log("Payload size:", JSON.stringify(originalTexts.slice(0, 10)).length);
        const result = await callGroq(messages);

        let cleanedJson = result.trim();
        if (cleanedJson.startsWith('```json')) {
          cleanedJson = cleanedJson.substring(7, cleanedJson.lastIndexOf('```')).trim();
        } else if (cleanedJson.startsWith('```')) {
          cleanedJson = cleanedJson.substring(3, cleanedJson.lastIndexOf('```')).trim();
        }

        const translatedTexts = JSON.parse(cleanedJson);

        // Inject script to replace text node values in-place
        const replaceScript = `
          (() => {
            const translated = ${JSON.stringify(translatedTexts)};
            const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
              acceptNode: (node) => {
                const parent = node.parentNode;
                if (!parent) return NodeFilter.FILTER_REJECT;
                const tag = parent.tagName.toUpperCase();
                if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') {
                  return NodeFilter.FILTER_REJECT;
                }
                const text = node.nodeValue.trim();
                if (!text || text.length < 2) return NodeFilter.FILTER_REJECT;
                
                const rect = parent.getBoundingClientRect();
                if (rect.width === 0 && rect.height === 0) return NodeFilter.FILTER_REJECT;
                
                return NodeFilter.FILTER_ACCEPT;
              }
            });
            const textNodes = [];
            let node;
            while (node = walk.nextNode()) {
              textNodes.push(node);
            }
            for (let i = 0; i < Math.min(textNodes.length, translated.length); i++) {
              if (translated[i] && translated[i].trim().length > 0) {
                textNodes[i].nodeValue = translated[i];
              }
            }
            return true;
          })()
        `;

        await activeTab.webview.executeJavaScript(replaceScript);
        outputText.innerHTML = `<span style="color:var(--accent-success); font-weight:600;">✓ Webpage Translated inline!</span><p style="font-size:11px; color:var(--text-muted); margin-top:4px;">Successfully translated ${translatedTexts.length} segments inside DOM.</p>`;
      } catch (err) {
        console.error('DOM Translation failed:', err);
        outputText.innerHTML = `<span style="color:var(--accent-danger);">⚠️ Inline translation failed: ${err.message}</span>`;
      }
    } else {
      let textToTranslate = '';
      let sourceName = '';

      if (sourceVal === 'selected') {
        textToTranslate = await this.getSelectedText();
        sourceName = 'Selected Text';
      } else if (sourceVal === 'custom') {
        const customTextarea = document.getElementById('nlp-translate-custom-text');
        textToTranslate = customTextarea ? customTextarea.value.trim() : '';
        sourceName = 'Custom Text';
      }

      if (!textToTranslate || textToTranslate.trim().length === 0) {
        alert(`No content found to translate for: ${sourceName}`);
        return;
      }

      outputBox.style.display = 'block';
      outputText.innerHTML = `<div style="display:flex; align-items:center; gap:8px;"><div id="page-loading-spinner"></div><span style="font-size:10px; color:var(--text-muted);">Translating ${sourceName} to ${this.selectedLanguage}...</span></div>`;

      try {
        const messages = [
          { role: 'system', content: `You are a professional translator. Translate this text exactly into ${this.selectedLanguage}. Return only the translated text. Do not add comments or introductions.` },
          { role: 'user', content: textToTranslate.substring(0, 8000) }
        ];

        const result = await callGroq(messages);
        console.log("GROQ RAW RESPONSE:", result);
        outputText.textContent = result;
      } catch (err) {
        outputText.innerHTML = `<span style="color:var(--accent-danger);">⚠️ Translation failed: ${err.message}</span>`;
      }
    }
  }

  // Speech Text Reader
  async playSpeech() {
    const statusEl = document.getElementById('speech-status-indicator');
    const btnPlay = document.getElementById('btn-speech-play');
    const btnPause = document.getElementById('btn-speech-pause');
    const btnStop = document.getElementById('btn-speech-stop');

    if (this.isPaused) {
      // Resume speech
      window.speechSynthesis.resume();
      this.isPaused = false;
      this.isSpeaking = true;
      if (statusEl) statusEl.textContent = 'Speech status: Speaking (Resumed)';
      btnPlay.disabled = true;
      btnPause.disabled = false;
      btnStop.disabled = false;
      return;
    }

    const sourceSelect = document.getElementById('nlp-speech-source');
    const sourceVal = sourceSelect ? sourceSelect.value : 'page';

    let textToRead = '';
    let sourceName = '';

    if (sourceVal === 'selected') {
      textToRead = await this.getSelectedText();
      sourceName = 'Selected Text';
    } else {
      textToRead = await this.getActivePageText();
      sourceName = 'Webpage';
    }

    if (!textToRead || textToRead.trim().length === 0) {
      alert(`Could not read ${sourceName} content to read aloud.`);
      return;
    }

    // Stop previous speech synthesis
    window.speechSynthesis.cancel();

    textToRead = textToRead.substring(0, 3000); // Limit text length for standard reading
    this.currentUtterance = new SpeechSynthesisUtterance(textToRead);

    this.currentUtterance.onstart = () => {
      this.isSpeaking = true;
      if (statusEl) statusEl.textContent = `Speech status: Speaking (${sourceName})...`;
      btnPlay.disabled = true;
      btnPause.disabled = false;
      btnStop.disabled = false;
    };

    this.currentUtterance.onend = () => {
      this.stopReadAloud();
      if (statusEl) statusEl.textContent = 'Speech status: Finished';
      btnPlay.disabled = false;
      btnPause.disabled = true;
      btnStop.disabled = true;
    };

    this.currentUtterance.onerror = (e) => {
      console.error('SpeechSynthesis error:', e);
      this.stopReadAloud();
      if (statusEl) statusEl.textContent = 'Speech status: Error occurred';
      btnPlay.disabled = false;
      btnPause.disabled = true;
      btnStop.disabled = true;
    };

    window.speechSynthesis.speak(this.currentUtterance);
  }

  pauseSpeech() {
    const statusEl = document.getElementById('speech-status-indicator');
    const btnPlay = document.getElementById('btn-speech-play');
    const btnPause = document.getElementById('btn-speech-pause');

    if (this.isSpeaking && !this.isPaused) {
      window.speechSynthesis.pause();
      this.isPaused = true;
      this.isSpeaking = false;
      if (statusEl) statusEl.textContent = 'Speech status: Paused';
      btnPlay.disabled = false;
      btnPause.disabled = true;
    }
  }

  stopSpeechPlayback() {
    window.speechSynthesis.cancel();
    this.stopReadAloud();
    
    const statusEl = document.getElementById('speech-status-indicator');
    const btnPlay = document.getElementById('btn-speech-play');
    const btnPause = document.getElementById('btn-speech-pause');
    const btnStop = document.getElementById('btn-speech-stop');

    if (statusEl) statusEl.textContent = 'Speech status: Stopped';
    btnPlay.disabled = false;
    btnPause.disabled = true;
    btnStop.disabled = true;
  }

  stopReadAloud() {
    this.isSpeaking = false;
    this.isPaused = false;
    this.currentUtterance = null;
  }

  // Key points extraction handler
  async runKeyPoints() {
    const sourceSelect = document.getElementById('nlp-kp-source');
    const sourceVal = sourceSelect ? sourceSelect.value : 'page';
    
    let textToAnalyze = '';
    let sourceName = '';

    if (sourceVal === 'page') {
      textToAnalyze = await this.getActivePageText();
      sourceName = 'Webpage';
    } else if (sourceVal === 'selected') {
      textToAnalyze = await this.getSelectedText();
      sourceName = 'Selected Text';
    } else if (sourceVal === 'pdf') {
      if (window.studyManager && window.studyManager.uploadedTextContent) {
        textToAnalyze = window.studyManager.uploadedTextContent;
        sourceName = `Uploaded PDF: "${window.studyManager.uploadedFileName}"`;
      } else {
        alert('No uploaded PDF found in Study Mode. Please upload a file in Study Mode first.');
        return;
      }
    } else if (sourceVal === 'custom') {
      const customTextarea = document.getElementById('nlp-kp-custom-text');
      textToAnalyze = customTextarea ? customTextarea.value.trim() : '';
      sourceName = 'Custom Text';
    }

    if (!textToAnalyze || textToAnalyze.trim().length === 0) {
      alert(`No content found to analyze for the selected source: ${sourceName}`);
      return;
    }

    const outputBox = document.getElementById('nlp-kp-output-box');
    const outputText = document.getElementById('nlp-kp-text');

    outputBox.style.display = 'block';
    outputText.innerHTML = `<div style="display:flex; align-items:center; gap:8px;"><div id="page-loading-spinner"></div><span style="font-size:10px; color:var(--text-muted);">Extracting key points from ${sourceName}...</span></div>`;

    try {
      const messages = [
        { role: 'system', content: 'You are a key points extractor. Extract the most important key points from the text and list them in a structured bulleted format using markdown. Keep it concise.' },
        { role: 'user', content: textToAnalyze.substring(0, 8000) }
      ];
      
      const result = await callGroq(messages);
      
      // Format markdown list slightly
      outputText.innerHTML = result
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/- (.*)/g, '<li style="font-size:12px; margin-left: 12px; line-height: 1.5; margin-bottom:6px;">$1</li>');
    } catch (err) {
      outputText.innerHTML = `<span style="color:var(--accent-danger);">⚠️ Extraction failed: ${err.message}</span>`;
    }
  }

  // Page Summary handler
  async runSummary() {
    const pageText = await this.getActivePageText();
    if (!pageText) {
      alert('Could not read webpage content.');
      return;
    }

    const outputBox = document.getElementById('nlp-summary-output-box');
    const outputText = document.getElementById('nlp-summary-text');

    outputBox.style.display = 'block';
    outputText.innerHTML = '<div style="display:flex; align-items:center; gap:8px;"><div id="page-loading-spinner"></div><span style="font-size:10px; color:var(--text-muted);">Generating summary...</span></div>';

    try {
      const messages = [
        { role: 'system', content: 'You are a summarization assistant. Summarize the main topics, details, and ideas of the text into a clean 2-paragraph summary.' },
        { role: 'user', content: pageText.substring(0, 8000) }
      ];
      
      const result = await callGroq(messages);
      outputText.innerHTML = result.replace(/\n\n/g, '<br><br>');
    } catch (err) {
      outputText.innerHTML = `<span style="color:var(--accent-danger);">⚠️ Summary generation failed: ${err.message}</span>`;
    }
  }

  cleanup() {
    this.stopReadAloud();
    window.speechSynthesis.cancel();
  }
}
