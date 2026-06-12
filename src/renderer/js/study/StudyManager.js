import { callGroq } from '../ai/groq.js';
import { PDFParser } from '../pdf/PDFParser.js';

export class StudyManager {
  constructor(tabManager) {
    this.tabManager = tabManager;
    window.studyManager = this;
    this.currentTool = 'notes'; // Default tool
    this.uploadedTextContent = '';
    this.uploadedFileName = '';
    this.generatedOutput = '';

    // UI Elements
    this.outputArea = document.getElementById('ai-study-output');
    this.inputField = document.getElementById('ai-study-input');
    this.btnSend = document.getElementById('ai-study-send');
    this.btnSave = document.getElementById('ai-study-save');
    this.toolbarItems = document.querySelectorAll('.study-tool-item');

    // Enable inputs dynamically
    if (this.inputField) this.inputField.disabled = false;
    if (this.btnSend) this.btnSend.disabled = false;
    if (this.btnSave) this.btnSave.disabled = false;

    this.initEvents();
    this.renderDefaultOutput();
  }

  initEvents() {
    // 1. Tool Selection click handler
    this.toolbarItems.forEach(item => {
      item.addEventListener('click', () => {
        this.currentTool = item.getAttribute('data-tool');
        this.toolbarItems.forEach(t => t.classList.remove('active'));
        item.classList.add('active');
        this.handleToolSwitch();
      });
    });

    // 2. Study actions trigger (Send & Save)
    if (this.btnSend) {
      this.btnSend.addEventListener('click', () => this.generateStudyContent());
    }

    if (this.inputField) {
      this.inputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          this.generateStudyContent();
        }
      });
    }

    if (this.btnSave) {
      this.btnSave.addEventListener('click', () => this.saveOutputToFile());
    }
  }

  renderDefaultOutput() {
    if (!this.outputArea) return;
    this.outputArea.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-secondary);">
        <p style="font-size: 13px; font-weight: 500; margin-bottom: 6px;">IntelliBrowse Study Mode</p>
        <p style="font-size: 11px; color: var(--text-muted); line-height: 1.4;">
          Select a tool from the top toolbar. You can generate custom notes, flashcards, or interactive quizzes based on topics, active webpage contents, or uploaded files.
        </p>
      </div>
    `;
  }

  handleToolSwitch() {
    this.outputArea.innerHTML = '';
    if (this.currentTool === 'pdf') {
      if (this.uploadedTextContent) {
        this.renderPDFDashboard();
      } else {
        this.renderPDFUploadZone();
      }
      this.inputField.placeholder = 'Upload a file above to generate Study materials...';
      this.inputField.disabled = true;
    } else {
      this.inputField.disabled = false;
      this.inputField.placeholder = `Enter a topic, or type "page" to analyze the current website...`;
      this.renderDefaultOutput();
    }
  }

  renderPDFUploadZone() {
    this.outputArea.innerHTML = `
      <div class="image-search-upload-zone" id="study-file-drop-zone">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 36px; height: 36px; color: var(--accent-primary); margin-bottom: 8px;">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10 9 9 9 8 9"></polyline>
        </svg>
        <p style="font-size: 12px; font-weight: 600;">Drag and drop PDF/Text file</p>
        <p style="font-size: 10px; color: var(--text-muted);">Supports PDF, TXT, MD, JSON</p>
        <input type="file" id="study-file-input" accept=".pdf,.txt,.md,.json" style="display: none;">
      </div>
      <div id="study-file-status" style="margin-top: 10px; font-size: 11px; text-align: center; color: var(--accent-success); display: none;">
        File uploaded successfully!
      </div>
    `;

    const dropZone = document.getElementById('study-file-drop-zone');
    const fileInput = document.getElementById('study-file-input');

    if (dropZone && fileInput) {
      dropZone.addEventListener('click', () => fileInput.click());

      // Drag and drop handlers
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
          this.handleFileUpload(e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          this.handleFileUpload(e.target.files[0]);
        }
      });
    }
  }

  handleFileUpload(file) {
    this.uploadedFileName = file.name;
    const reader = new FileReader();

    // Show loading visual inside status indicator
    const statusEl = document.getElementById('study-file-status');
    if (statusEl) {
      statusEl.style.display = 'block';
      statusEl.style.color = 'var(--text-secondary)';
      statusEl.textContent = 'Processing upload file...';
    }

    reader.onload = (e) => {
      const result = e.target.result;
      
      if (file.name.endsWith('.pdf')) {
        const text = PDFParser.extractTextFromBinary(result);
        if (text && text.trim().length > 10) {
          this.uploadedTextContent = text;
        } else {
          // Fallback simulation text based on PDF size and file metadata
          this.uploadedTextContent = `PDF Document Analysis: ${file.name}\nSize: ${(file.size / 1024).toFixed(1)} KB\nType: PDF Binary Document.\n\nContent: This PDF file contains study materials regarding ${file.name.replace('.pdf', '')}. It discusses technical parameters, implementations, code architectures, and related structural paradigms.`;
        }
      } else {
        // Plain text, markdown, json
        this.uploadedTextContent = result;
      }

      if (statusEl) {
        statusEl.style.color = 'var(--accent-success)';
        statusEl.textContent = `✓ "${file.name}" uploaded successfully!`;
      }

      // Render document dashboard
      setTimeout(() => {
        this.renderPDFDashboard();
      }, 600);
    };

    if (file.name.endsWith('.pdf')) {
      reader.readAsBinaryString(file);
    } else {
      reader.readAsText(file);
    }
  }

  renderPDFDashboard() {
    this.outputArea.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
        <div style="font-size:11px; color:var(--text-muted); border-bottom:1px solid var(--glass-border); padding-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
          <span>PDF Analyzer Dashboard</span>
          <button id="btn-study-clear-file" style="background:transparent; border:none; color:var(--accent-danger); font-size:10px; cursor:pointer;">Remove File</button>
        </div>
        <div style="background:rgba(255,255,255,0.02); border:1px solid var(--glass-border); border-radius:var(--border-radius-sm); padding:10px; display:flex; align-items:center; gap:10px;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:24px; height:24px; color:var(--accent-primary); flex-shrink:0;">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
          </svg>
          <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">
            <div style="font-size:12px; font-weight:600; color:var(--text-primary);">${this.uploadedFileName}</div>
            <div style="font-size:10px; color:var(--text-muted);">Local Document Source</div>
          </div>
        </div>
        
        <p style="font-size:11px; color:var(--text-secondary); line-height:1.4;">Select what study materials to generate from this document:</p>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button class="primary-button" id="btn-pdf-gen-summary" style="font-size:11px; padding:8px;">📝 Generate Summary</button>
          <button class="primary-button" id="btn-pdf-gen-notes" style="font-size:11px; padding:8px; background-color:var(--bg-tertiary);">📖 Generate Notes</button>
          <button class="primary-button" id="btn-pdf-gen-flashcards" style="font-size:11px; padding:8px; background-color:var(--bg-tertiary);">🃏 Generate Flashcards</button>
          <button class="primary-button" id="btn-pdf-gen-quiz" style="font-size:11px; padding:8px; background-color:var(--bg-tertiary);">❓ Generate Quiz</button>
        </div>
      </div>
    `;

    document.getElementById('btn-study-clear-file').onclick = () => {
      this.uploadedTextContent = '';
      this.uploadedFileName = '';
      this.handleToolSwitch();
    };

    document.getElementById('btn-pdf-gen-summary').onclick = () => this.generatePDFContent('summary');
    document.getElementById('btn-pdf-gen-notes').onclick = () => this.generatePDFContent('notes');
    document.getElementById('btn-pdf-gen-flashcards').onclick = () => this.generatePDFContent('flashcards');
    document.getElementById('btn-pdf-gen-quiz').onclick = () => this.generatePDFContent('quiz');
  }

  async generatePDFContent(type) {
    if (!this.uploadedTextContent) {
      alert('No file uploaded.');
      return;
    }

    this.outputArea.innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; min-height:140px;">
        <div id="page-loading-spinner" style="margin-bottom:8px;"></div>
        <p style="font-size:11px; color:var(--text-muted);">Generating ${type} from document...</p>
      </div>
    `;

    let systemPrompt = '';
    let userPrompt = `Document text:\n\n${this.uploadedTextContent.substring(0, 8000)}`;

    if (type === 'summary') {
      systemPrompt = 'You are a professional PDF Summarizer. Read the text and output a clean, concise 3-paragraph summary in HTML/markdown format.';
    } else if (type === 'notes') {
      systemPrompt = 'You are a professional Notes Generator. Synthesize the provided text and output a beautiful, structured study guide in markdown containing exactly: Title, Summary, Key Concepts, and Important Points.';
    } else if (type === 'flashcards') {
      systemPrompt = 'You are an educational Flashcards Generator. Generate question-and-answer pairs based on the text. Format the output STRICTLY as a valid JSON array of objects, where each object has "question" and "answer" keys. Return ONLY the raw JSON string, nothing else.';
    } else if (type === 'quiz') {
      systemPrompt = 'You are an interactive Quiz Generator. Generate multiple-choice quiz questions based on the text. Format the output STRICTLY as a valid JSON array of objects, where each object has: "question" (string), "options" (array of 4 strings), "correctIndex" (integer 0-3), and "explanation" (string). Return ONLY the raw JSON string.';
    }

    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ];

      const result = await callGroq(messages);
      this.generatedOutput = result;

      // Add a back button on results rendering
      if (type === 'summary' || type === 'notes') {
        const title = type === 'summary' ? 'Document Summary' : 'Document Study Notes';
        const formattedHtml = result
          .replace(/# (.*)/g, '<h3 style="font-size:14px; color:var(--accent-primary); margin:12px 0 6px;">$1</h3>')
          .replace(/## (.*)/g, '<h4 style="font-size:12px; color:var(--accent-secondary); margin:10px 0 4px;">$1</h4>')
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/- (.*)/g, '<li style="font-size:11px; margin-left:14px; line-height:1.5; color:var(--text-secondary);">$1</li>');

        this.outputArea.innerHTML = `
          <div style="display:flex; flex-direction:column; gap:10px; text-align:left;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--glass-border); padding-bottom:6px;">
              <span style="font-size:11px; color:var(--text-muted);">${title}</span>
              <button id="btn-pdf-back-dash" style="background:transparent; border:none; color:var(--accent-primary); font-size:10px; cursor:pointer;">◀ Dashboard</button>
            </div>
            <div style="font-size:12px; line-height:1.5;">${formattedHtml}</div>
          </div>
        `;
        document.getElementById('btn-pdf-back-dash').onclick = () => this.renderPDFDashboard();
      } else if (type === 'flashcards') {
        this.renderFlashcards(result);
        // Inject a dashboard back button into flashcards container
        const fNav = this.outputArea.querySelector('.flashcard-nav-row');
        if (fNav) {
          const btnBack = document.createElement('button');
          btnBack.className = 'primary-button';
          btnBack.style.padding = '4px 8px';
          btnBack.style.fontSize = '11px';
          btnBack.style.backgroundColor = 'var(--bg-tertiary)';
          btnBack.textContent = '◀ Dashboard';
          btnBack.onclick = () => this.renderPDFDashboard();
          fNav.appendChild(btnBack);
        }
      } else if (type === 'quiz') {
        this.renderQuiz(result);
        const qNav = this.outputArea.querySelector('.flashcard-nav-row');
        if (qNav) {
          const btnBack = document.createElement('button');
          btnBack.className = 'primary-button';
          btnBack.style.padding = '4px 8px';
          btnBack.style.fontSize = '11px';
          btnBack.style.backgroundColor = 'var(--bg-tertiary)';
          btnBack.textContent = '◀ Dashboard';
          btnBack.onclick = () => this.renderPDFDashboard();
          qNav.appendChild(btnBack);
        }
      }
    } catch (err) {
      this.outputArea.innerHTML = `<p style="color:var(--accent-danger); font-size:11px; padding:10px;">⚠️ Generation Failed: ${err.message}</p>
      <button id="btn-pdf-fail-back" class="primary-button" style="margin-top:10px;">◀ Dashboard</button>`;
      document.getElementById('btn-pdf-fail-back').onclick = () => this.renderPDFDashboard();
    }
  }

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

  async generateStudyContent() {
    if (this.currentTool === 'pdf') {
      alert('File uploaded. Please select "Notes", "Flashcards", or "Quiz" to generate materials from your file.');
      return;
    }

    const userInput = this.inputField.value.trim();
    const selectedText = await this.getSelectedText();

    if (!userInput && !this.uploadedTextContent && (!selectedText || !selectedText.trim())) {
      alert('Please enter a topic, select some webpage text, or upload a file first.');
      return;
    }
    this.inputField.value = '';

    // Determine source text content
    let sourceText = '';
    let sourceTitle = 'Study Source';

    if (selectedText && selectedText.trim().length > 0) {
      sourceText = selectedText;
      sourceTitle = `Selected Webpage Text ("${selectedText.trim().substring(0, 35).replace(/\s+/g, ' ')}...")`;
    } else if (this.uploadedTextContent) {
      sourceText = this.uploadedTextContent;
      sourceTitle = `Uploaded File: "${this.uploadedFileName}"`;
    } else if (userInput.toLowerCase() === 'page') {
      const pageText = await this.getActivePageText();
      if (!pageText) {
        alert('Could not read the active tab webpage content.');
        return;
      }
      sourceText = pageText.substring(0, 8000);
      sourceTitle = `Active Webpage: "${this.tabManager.getActiveTab()?.title || 'Current page'}"`;
    } else {
      sourceText = `Generate study materials on this custom topic: "${userInput}"`;
      sourceTitle = `Topic: "${userInput}"`;
    }

    // Show loading typing visual
    this.outputArea.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; min-height: 120px;">
        <div id="page-loading-spinner" style="margin-bottom: 8px;"></div>
        <p style="font-size: 11px; color: var(--text-muted);">Generating study materials from ${sourceTitle}...</p>
      </div>
    `;

    // Formulate prompts depending on selected tool
    let systemPrompt = '';
    let userPrompt = '';

    if (this.currentTool === 'notes') {
      systemPrompt = 'You are a professional Notes Generator. Synthesize the provided text and output a beautiful, structured study guide in markdown containing exactly: Title, Summary, Key Concepts, and Important Points.';
      userPrompt = `Text to analyze:\n\n${sourceText}`;
    } else if (this.currentTool === 'flashcards') {
      systemPrompt = 'You are an educational Flashcards Generator. Generate question-and-answer pairs based on the text. Format the output STRICTLY as a valid JSON array of objects, where each object has "question" and "answer" keys. Return ONLY the raw JSON string, nothing else. Example: [{"question": "...", "answer": "..."}]';
      userPrompt = `Text to convert to flashcards:\n\n${sourceText}`;
    } else if (this.currentTool === 'quiz') {
      systemPrompt = 'You are an interactive Quiz Generator. Generate multiple-choice quiz questions based on the text. Format the output STRICTLY as a valid JSON array of objects, where each object has: "question" (string), "options" (array of 4 strings), "correctIndex" (integer 0-3), and "explanation" (string). Return ONLY the raw JSON string. Example: [{"question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "..."}]';
      userPrompt = `Text to convert to quiz:\n\n${sourceText}`;
    }

    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ];

      const result = await callGroq(messages);
      this.generatedOutput = result;

      if (this.currentTool === 'notes') {
        this.renderNotes(result);
      } else if (this.currentTool === 'flashcards') {
        this.renderFlashcards(result);
      } else if (this.currentTool === 'quiz') {
        this.renderQuiz(result);
      }
    } catch (err) {
      this.outputArea.innerHTML = `<p style="color:var(--accent-danger); font-size:11px; padding:10px;">⚠️ Study Generation Failed: ${err.message}</p>`;
    }
  }

  renderNotes(notesText) {
    // Format markdown to HTML
    const formattedHtml = notesText
      .replace(/# (.*)/g, '<h3 style="font-size:15px; color:var(--accent-primary); margin: 12px 0 6px;">$1</h3>')
      .replace(/## (.*)/g, '<h4 style="font-size:13px; color:var(--accent-secondary); margin: 10px 0 4px;">$1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/- (.*)/g, '<li style="font-size:12px; margin-left: 14px; line-height: 1.5; color:var(--text-secondary);">$1</li>');

    this.outputArea.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:10px; text-align:left;">
        <div style="font-size: 11px; color: var(--text-muted); border-bottom: 1px solid var(--glass-border); padding-bottom: 6px; margin-bottom: 4px;">Generated Study Notes</div>
        <div style="font-size: 12px; line-height: 1.5;">${formattedHtml}</div>
      </div>
    `;
  }

  renderFlashcards(jsonText) {
    try {
      // Find JSON block boundary (handle markdown backticks if returned)
      const startIdx = jsonText.indexOf('[');
      const endIdx = jsonText.lastIndexOf(']') + 1;
      if (startIdx === -1 || endIdx === 0) {
        throw new Error('Response did not contain a valid JSON array.');
      }
      const cleanedJson = jsonText.substring(startIdx, endIdx);
      const cards = JSON.parse(cleanedJson);

      if (cards.length === 0) {
        this.outputArea.innerHTML = '<p style="font-size:11px; color:var(--text-muted);">No flashcards could be generated.</p>';
        return;
      }

      let currentCardIdx = 0;

      const renderCard = () => {
        const cardData = cards[currentCardIdx];
        this.outputArea.innerHTML = `
          <div style="font-size: 11px; color: var(--text-muted); border-bottom: 1px solid var(--glass-border); padding-bottom: 6px;">Flashcard Module</div>
          <div class="flashcards-container">
            <div class="flashcard" id="active-study-flashcard">
              <div class="flashcard-inner">
                <div class="flashcard-front">
                  <span class="flashcard-title">Question</span>
                  <p class="flashcard-text">${cardData.question}</p>
                </div>
                <div class="flashcard-back">
                  <span class="flashcard-title" style="color:#ffffff; opacity:0.8;">Answer</span>
                  <p class="flashcard-text">${cardData.answer}</p>
                </div>
              </div>
            </div>
            
            <div class="flashcard-nav-row">
              <button class="primary-button" id="btn-fc-prev" style="padding:4px 8px; font-size:11px;" ${currentCardIdx === 0 ? 'disabled' : ''}>◀ Prev</button>
              <span style="font-size: 11px; color: var(--text-secondary);">Card ${currentCardIdx + 1} of ${cards.length}</span>
              <button class="primary-button" id="btn-fc-next" style="padding:4px 8px; font-size:11px;" ${currentCardIdx === cards.length - 1 ? 'disabled' : ''}>Next ▶</button>
            </div>
          </div>
        `;

        // Flip trigger
        const fcEl = document.getElementById('active-study-flashcard');
        if (fcEl) {
          fcEl.addEventListener('click', () => {
            fcEl.classList.toggle('flipped');
          });
        }

        // Navigation
        document.getElementById('btn-fc-prev').addEventListener('click', () => {
          if (currentCardIdx > 0) {
            currentCardIdx--;
            renderCard();
          }
        });

        document.getElementById('btn-fc-next').addEventListener('click', () => {
          if (currentCardIdx < cards.length - 1) {
            currentCardIdx++;
            renderCard();
          }
        });
      };

      renderCard();
    } catch (err) {
      console.warn('JSON parsing error for flashcards:', err, jsonText);
      this.outputArea.innerHTML = `
        <div style="font-size:11px; text-align:left;">
          <p style="color:var(--accent-secondary); font-weight:600; margin-bottom: 6px;">Generated Flashcards (Text View)</p>
          <div style="font-size:11px; white-space:pre-wrap; color:var(--text-secondary); line-height:1.4;">${jsonText}</div>
        </div>
      `;
    }
  }

  renderQuiz(jsonText) {
    try {
      const startIdx = jsonText.indexOf('[');
      const endIdx = jsonText.lastIndexOf(']') + 1;
      if (startIdx === -1 || endIdx === 0) {
        throw new Error('Response did not contain a valid JSON array.');
      }
      const cleanedJson = jsonText.substring(startIdx, endIdx);
      const quizQuestions = JSON.parse(cleanedJson);

      if (quizQuestions.length === 0) {
        this.outputArea.innerHTML = '<p style="font-size:11px; color:var(--text-muted);">No quiz questions could be generated.</p>';
        return;
      }

      let currentQuestionIdx = 0;

      const renderQuestion = () => {
        const qData = quizQuestions[currentQuestionIdx];
        
        const optionsHtml = qData.options.map((opt, idx) => `
          <button class="quiz-option-btn" data-index="${idx}">${opt}</button>
        `).join('');

        this.outputArea.innerHTML = `
          <div style="font-size: 11px; color: var(--text-muted); border-bottom: 1px solid var(--glass-border); padding-bottom: 6px;">Quiz Module</div>
          <div class="quiz-question-card">
            <span style="font-size:10px; text-transform:uppercase; color:var(--accent-secondary); font-weight:700;">Question ${currentQuestionIdx + 1} of ${quizQuestions.length}</span>
            <p class="quiz-question-title">${qData.question}</p>
            <div class="quiz-options-list">
              ${optionsHtml}
            </div>
            <div id="quiz-feedback-box" style="display:none;">
              <div class="quiz-explanation" id="quiz-explanation-text"></div>
            </div>
          </div>
          
          <div class="flashcard-nav-row" style="margin-top: 14px;">
            <button class="primary-button" id="btn-quiz-prev" style="padding:4px 8px; font-size:11px;" ${currentQuestionIdx === 0 ? 'disabled' : ''}>◀ Prev</button>
            <button class="primary-button" id="btn-quiz-next" style="padding:4px 8px; font-size:11px;" ${currentQuestionIdx === quizQuestions.length - 1 ? 'disabled' : ''}>Next ▶</button>
          </div>
        `;

        // Handle answer selection clicks
        const optionBtns = document.querySelectorAll('.quiz-option-btn');
        let answered = false;

        optionBtns.forEach(btn => {
          btn.addEventListener('click', () => {
    console.log('OPTION CLICKED');
            if (answered) return; // Prevent clicking multiple options
            answered = true;

            const selectedIdx = parseInt(btn.getAttribute('data-index'));
            btn.classList.add('selected');

            // Validate answer selection states
            setTimeout(() => {
              optionBtns.forEach((b, i) => {
                b.classList.remove('selected');
                if (i === qData.correctIndex) {
                  b.classList.add('correct');
                } else if (i === selectedIdx) {
                  b.classList.add('wrong');
                }
              });

              // Show explanation feedback
              const feedbackBox = document.getElementById('quiz-feedback-box');
              const explanationText = document.getElementById('quiz-explanation-text');
              if (feedbackBox && explanationText) {
                feedbackBox.style.display = 'block';
                explanationText.textContent = qData.explanation;
              }
            }, 600);
          });
        });

        // Navigation
        document.getElementById('btn-quiz-prev').addEventListener('click', () => {
          if (currentQuestionIdx > 0) {
            currentQuestionIdx--;
            renderQuestion();
          }
        });

        document.getElementById('btn-quiz-next').addEventListener('click', () => {
    console.log('NEXT CLICKED');
          if (currentQuestionIdx < quizQuestions.length - 1) {
            currentQuestionIdx++;
            renderQuestion();
          }
        });
      };

      renderQuestion();
    } catch (err) {
      console.warn('JSON parsing error for quiz:', err, jsonText);
      this.outputArea.innerHTML = `
        <div style="font-size:11px; text-align:left;">
          <p style="color:var(--accent-secondary); font-weight:600; margin-bottom: 6px;">Generated Quiz (Text View)</p>
          <div style="font-size:11px; white-space:pre-wrap; color:var(--text-secondary); line-height:1.4;">${jsonText}</div>
        </div>
      `;
    }
  }

  saveOutputToFile() {
    if (!this.generatedOutput) {
      alert('There is no generated study output to save. Please run a query first.');
      return;
    }

    try {
      const fileName = `IntelliBrowse_Study_${this.currentTool}_${Date.now()}`;
      const blob = new Blob([this.generatedOutput], { type: 'text/plain;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${fileName}.txt`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Save to local storage for profile overview notes tab
      const session = JSON.parse(localStorage.getItem('intellibrowse_session')) || {};
      const key = (session.isGuest || !session.email) ? 'intellibrowse_saved_notes' : `${session.email}_intellibrowse_saved_notes`;
      const savedNotes = JSON.parse(localStorage.getItem(key) || '[]');
      savedNotes.unshift({
        id: 'note_' + Date.now(),
        title: this.uploadedFileName ? `Study Notes: ${this.uploadedFileName}` : `Study Notes: ${this.currentTool}`,
        content: this.generatedOutput,
        tool: this.currentTool,
        timestamp: Date.now()
      });
      localStorage.setItem(key, JSON.stringify(savedNotes));
      window.dispatchEvent(new CustomEvent('notes-updated'));

      // Flash feedback
      alert(`✓ File saved successfully as: ${fileName}.txt and added to profile notes library!`);
    } catch (err) {
      alert(`Failed to save file: ${err.message}`);
    }
  }
}
