import { callGroq } from '../groq.js';

export class FloatingAI {
  constructor(tabManager) {
    this.tabManager = tabManager;
    this.conversationHistory = [];

    // Buttons & Panel elements
    this.btnFloating = document.getElementById('floating-ai-button');
    this.panelEl = document.getElementById('ai-panel');
    this.btnClose = document.getElementById('btn-close-ai');

    // Mode Switcher elements
    this.btnNormal = document.getElementById('mode-btn-normal');
    this.btnStudy = document.getElementById('mode-btn-study');

    // Content container elements
    this.contentNormal = document.getElementById('ai-content-normal');
    this.contentStudy = document.getElementById('ai-content-study');

    // Normal Mode Chat elements
    this.messagesArea = document.getElementById('ai-chat-messages');
    this.inputField = document.getElementById('ai-chat-input');
    this.btnSend = document.getElementById('ai-chat-send');

    // Enable inputs dynamically now that AI client is ready
    if (this.inputField) this.inputField.disabled = false;
    if (this.btnSend) this.btnSend.disabled = false;

    this.initEvents();
    this.renderWelcomeMessage();

    // Initialize AI Translator variables and DOM elements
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
      { name: 'Turkish', code: 'Turkish' }
    ];
    this.transSearch = document.getElementById('chat-trans-search');
    this.transSuggestions = document.getElementById('chat-trans-suggestions');
    this.transLangLabel = document.getElementById('chat-trans-lang-label');
    this.btnTransInput = document.getElementById('btn-trans-chat-input');
    this.btnTransAI = document.getElementById('btn-trans-chat-ai');
    this.btnTransSelection = document.getElementById('btn-trans-chat-selection');

    this.initTranslator();
  }

  initTranslator() {
    this.selectedLanguage = 'English';
    if (this.transLangLabel) this.transLangLabel.textContent = this.selectedLanguage;

    this.renderSuggestions('');

    if (this.transSearch) {
      this.transSearch.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        this.renderSuggestions(query);
      });
    }

    if (this.btnTransInput) {
      this.btnTransInput.addEventListener('click', () => this.translateUserInput());
    }
    if (this.btnTransAI) {
      this.btnTransAI.addEventListener('click', () => this.translateLastAIResponse());
    }
    if (this.btnTransSelection) {
      this.btnTransSelection.addEventListener('click', () => this.translateWebSelection());
    }
  }

  renderSuggestions(query) {
    if (!this.transSuggestions) return;
    this.transSuggestions.innerHTML = '';

    const filtered = this.languages.filter(lang =>
      lang.name.toLowerCase().includes(query.toLowerCase())
    );

    // Render suggestions
    filtered.slice(0, 5).forEach(lang => {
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

  async translateUserInput() {
    if (!this.inputField) return;
    const text = this.inputField.value.trim();
    if (!text) {
      alert('Please enter message text in the input box first.');
      return;
    }

    this.inputField.disabled = true;
    this.inputField.placeholder = `Translating to ${this.selectedLanguage}...`;

    try {
      const messages = [
        { role: 'system', content: `Translate the user text into ${this.selectedLanguage}. Do not provide explanations or greetings. Respond with the raw translation only.` },
        { role: 'user', content: text }
      ];
      const result = await callGroq(messages);
      this.inputField.value = result.trim();
    } catch (err) {
      alert(`Translation failed: ${err.message}`);
    } finally {
      this.inputField.disabled = false;
      this.inputField.placeholder = 'Message';
      this.inputField.focus();
    }
  }

  async translateLastAIResponse() {
    const aiBubbles = this.messagesArea.querySelectorAll('.ai-message-bubble');
    // Find last bubble that is not from the user
    let lastAIBubble = null;
    for (let i = aiBubbles.length - 1; i >= 0; i--) {
      if (!aiBubbles[i].classList.contains('user')) {
        lastAIBubble = aiBubbles[i];
        break;
      }
    }

    if (!lastAIBubble) {
      alert('No AI response messages found to translate.');
      return;
    }

    const originalText = lastAIBubble.textContent.trim().replace(/^⚠️ Error: /, '');
    const originalHtml = lastAIBubble.innerHTML;
    lastAIBubble.innerHTML = `<span style="font-size:10px; color:var(--text-muted);">Translating to ${this.selectedLanguage}...</span>`;

    try {
      const messages = [
        { role: 'system', content: `Translate this assistant response into ${this.selectedLanguage}. Maintain markdown formatting (like bold stars). Do not add any introductory or concluding comments. Return only the raw translation.` },
        { role: 'user', content: originalText }
      ];
      const result = await callGroq(messages);
      lastAIBubble.innerHTML = result.trim()
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
    } catch (err) {
      lastAIBubble.innerHTML = originalHtml;
      alert(`Translation failed: ${err.message}`);
    }
  }

  async translateWebSelection() {
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab || !activeTab.webview) {
      alert('No active tab session found.');
      return;
    }

    try {
      const selectedText = await activeTab.webview.executeJavaScript('window.getSelection().toString()');
      if (!selectedText || !selectedText.trim()) {
        alert('Please select some text on the webpage first.');
        return;
      }

      this.appendMessage('user', `Translate selected text to ${this.selectedLanguage}: "${selectedText.trim().substring(0, 50)}..."`);
      
      const typingIndicator = document.createElement('div');
      typingIndicator.innerHTML = '<span class="typing-dots" style="color: var(--text-muted);">Intelli AI is translating selection...</span>';
      typingIndicator.style.fontSize = '11px';
      typingIndicator.style.margin = '4px 8px 12px';
      this.messagesArea.appendChild(typingIndicator);
      this.messagesArea.scrollTop = this.messagesArea.scrollHeight;

      const messages = [
        { role: 'system', content: `You are a translator. Translate the user's selected webpage text into ${this.selectedLanguage}. Keep standard paragraph breaks. Do not explain anything. Just output the translation.` },
        { role: 'user', content: selectedText.substring(0, 4000) }
      ];
      const result = await callGroq(messages);
      typingIndicator.remove();
      this.appendMessage('assistant', result);
    } catch (err) {
      alert(`Failed to retrieve selection or translate: ${err.message}`);
    }
  }

  initEvents() {
    // 1. Toggle panel display click triggers
    if (this.btnFloating) {
      this.btnFloating.addEventListener('click', () => this.openPanel());
    }

    if (this.btnClose) {
      this.btnClose.addEventListener('click', () => this.closePanel());
    }

    // Close panel on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.panelEl && !this.panelEl.classList.contains('hidden')) {
        this.closePanel();
      }
    });

    // 2. Mode tab switching event triggers
    if (this.btnNormal) {
      this.btnNormal.addEventListener('click', () => this.switchMode('normal'));
    }

    if (this.btnStudy) {
      this.btnStudy.addEventListener('click', () => this.switchMode('study'));
    }

    // 3. Normal Mode chat inputs
    if (this.btnSend) {
      this.btnSend.addEventListener('click', () => this.sendMessage());
    }

    if (this.inputField) {
      this.inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          this.sendMessage();
        }
      });
    }

    // 4. Study Toolbar Tool selectors visual toggle
    const studyTools = document.querySelectorAll('.study-tool-item');
    studyTools.forEach(tool => {
      tool.addEventListener('click', () => {
        studyTools.forEach(t => t.classList.remove('active'));
        tool.classList.add('active');
      });
    });
  }

  // Opens the popup and hides the floating button
  openPanel() {
    if (this.panelEl) {
      this.panelEl.classList.remove('hidden');
    }
    if (this.btnFloating) {
      this.btnFloating.classList.add('hidden');
    }
  }

  // Hides the popup and restores the floating button
  closePanel() {
    if (this.panelEl) {
      this.panelEl.classList.add('hidden');
    }
    if (this.btnFloating) {
      this.btnFloating.classList.remove('hidden');
    }
  }

  // Switch content screens and toggle active pill styling states
  switchMode(mode) {
    if (mode === 'normal') {
      this.btnNormal.classList.add('active');
      this.btnStudy.classList.remove('active');
      this.contentNormal.classList.remove('hidden');
      this.contentStudy.classList.add('hidden');
    } else {
      this.btnStudy.classList.add('active');
      this.btnNormal.classList.remove('active');
      this.contentStudy.classList.remove('hidden');
      this.contentNormal.classList.add('hidden');
    }
  }

  renderWelcomeMessage() {
    if (!this.messagesArea) return;
    this.messagesArea.innerHTML = `
      <div class="ai-welcome-box" style="padding: 10px; margin-bottom: 12px; border-radius: var(--border-radius-md); background-color: rgba(255, 255, 255, 0.02); border: 1px solid var(--glass-border);">
        <h4 style="font-size: 13px; color: var(--accent-primary); margin-bottom: 4px;">Intelli AI Chat</h4>
        <p style="font-size: 11px; color: var(--text-secondary); line-height: 1.4; margin-bottom: 8px;">
          Welcome to your browser assistant. I can chat, summarize, or explain web pages. Try these quick shortcuts:
        </p>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <button class="primary-button ai-shortcut-btn" id="ai-shortcut-summary" style="font-size: 11px; padding: 6px 10px;">📝 Summarize active tab</button>
          <button class="primary-button ai-shortcut-btn" id="ai-shortcut-explain" style="font-size: 11px; padding: 6px 10px; background-color: var(--bg-tertiary);">💡 Explain active tab</button>
        </div>
      </div>
    `;

    // Bind shortcuts
    const btnSummary = document.getElementById('ai-shortcut-summary');
    const btnExplain = document.getElementById('ai-shortcut-explain');

    if (btnSummary) {
      btnSummary.addEventListener('click', () => this.summarizePage());
    }
    if (btnExplain) {
      btnExplain.addEventListener('click', () => this.explainPage());
    }
  }

  appendMessage(role, text) {
    if (!this.messagesArea) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = `ai-message-bubble ${role}`;
    
    // Inline message styles
    const isUser = role === 'user';
    msgDiv.style.alignSelf = isUser ? 'flex-end' : 'flex-start';
    msgDiv.style.maxWidth = '85%';
    msgDiv.style.padding = '10px 14px';
    msgDiv.style.borderRadius = '16px';
    msgDiv.style.marginBottom = '10px';
    msgDiv.style.fontSize = '12px';
    msgDiv.style.lineHeight = '1.45';
    msgDiv.style.whiteSpace = 'pre-wrap';
    msgDiv.style.wordBreak = 'break-word';

    if (isUser) {
      msgDiv.style.backgroundColor = 'var(--accent-color)';
      msgDiv.style.color = '#ffffff';
      msgDiv.style.marginLeft = 'auto';
      msgDiv.style.borderRadius = '16px 16px 2px 16px';
    } else {
      msgDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
      msgDiv.style.color = 'var(--text-primary)';
      msgDiv.style.border = '1px solid var(--glass-border)';
      msgDiv.style.borderRadius = '16px 16px 16px 2px';
    }

    // Format text markup slightly (e.g. bold markdown)
    msgDiv.innerHTML = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Remove welcome box on first user interaction
    const welcomeBox = this.messagesArea.querySelector('.ai-welcome-box');
    if (welcomeBox) {
      welcomeBox.remove();
    }

    this.messagesArea.appendChild(msgDiv);
    this.messagesArea.scrollTop = this.messagesArea.scrollHeight;
  }

  async getActivePageText() {
    if (!this.tabManager) return '';
    const activeTab = this.tabManager.getActiveTab();
    if (!activeTab || !activeTab.webview) return '';
    try {
      // Execute innerText capture
      return await activeTab.webview.executeJavaScript('document.body.innerText');
    } catch (err) {
      console.warn('Failed to retrieve page text content:', err);
      return '';
    }
  }

  async sendMessage(customPrompt = null) {
    let query = '';
    if (customPrompt) {
      query = customPrompt;
    } else {
      if (!this.inputField) return;
      query = this.inputField.value.trim();
      if (!query) return;
      this.inputField.value = '';
    }

    this.appendMessage('user', query);

    // Context detection: checks if the query mentions "page", "website", "article", etc.
    const pageKeywords = ['page', 'website', 'current page', 'this site', 'webpage', 'this article', 'this text'];
    const asksAboutPage = pageKeywords.some(kw => query.toLowerCase().includes(kw));

    let processedQuery = query;
    if (asksAboutPage) {
      const pageText = await this.getActivePageText();
      if (pageText) {
        const trimmedText = pageText.substring(0, 4000); // Limit text context size
        processedQuery = `[Context of active webpage: "${this.tabManager.getActiveTab()?.title || 'Current Page'}"]\n\"\"\"\n${trimmedText}\n\"\"\"\n\nUser Question: ${query}`;
      }
    }

    this.conversationHistory.push({ role: 'user', content: processedQuery });

    // Renders typing indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.innerHTML = '<span class="typing-dots" style="color: var(--text-muted);">Intelli AI is typing...</span>';
    typingIndicator.style.fontSize = '11px';
    typingIndicator.style.margin = '4px 8px 12px';
    this.messagesArea.appendChild(typingIndicator);
    this.messagesArea.scrollTop = this.messagesArea.scrollHeight;

    try {
      const response = await callGroq(this.conversationHistory);
      typingIndicator.remove();
      this.appendMessage('assistant', response);
      this.conversationHistory.push({ role: 'assistant', content: response });
    } catch (err) {
      typingIndicator.remove();
      this.appendMessage('assistant', `⚠️ Error: ${err.message}`);
    }
  }

  async summarizePage() {
    const pageText = await this.getActivePageText();
    if (!pageText) {
      this.appendMessage('assistant', '⚠️ Could not read webpage content. Please open a website or wait for the page to finish loading.');
      return;
    }

    const trimmedText = pageText.substring(0, 8000); // Truncate text to avoid context limits
    const prompt = `Please provide a clean, structured summary of this webpage. Here is the webpage content:\n\n${trimmedText}`;
    this.sendMessage(`Summarize active tab: "${this.tabManager.getActiveTab()?.title || 'Current Webpage'}"`);
    
    // Replace last user message history turn with the actual page context prompt
    this.conversationHistory.pop();
    this.conversationHistory.push({ role: 'user', content: prompt });
  }

  async explainPage() {
    const pageText = await this.getActivePageText();
    if (!pageText) {
      this.appendMessage('assistant', '⚠️ Could not read webpage content. Please open a website or wait for the page to finish loading.');
      return;
    }

    const trimmedText = pageText.substring(0, 8000);
    const prompt = `Please explain the key topics and main concept of this webpage content in simple terms. Webpage content:\n\n${trimmedText}`;
    this.sendMessage(`Explain active tab: "${this.tabManager.getActiveTab()?.title || 'Current Webpage'}"`);
    
    this.conversationHistory.pop();
    this.conversationHistory.push({ role: 'user', content: prompt });
  }
}
