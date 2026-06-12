# IntelliBrowse – AI-Powered Intelligent Web Browser

## Overview

IntelliBrowse is an AI-powered desktop web browser developed using Electron.js. The project combines traditional browsing functionality with Artificial Intelligence, Natural Language Processing, Computer Vision, and productivity tools to create an enhanced browsing experience.

The browser integrates AI chat, study assistance, webpage translation, semantic image search, QR utilities, bookmark management, browsing history tracking, and user authentication into a single application.

---

## Key Features

### AI Chat Assistant

* Conversational AI powered by Groq LLMs
* Context-aware responses
* Active webpage understanding
* Educational and research support

### Study Mode

* AI-generated Notes
* Flashcard Generation
* Quiz Generation
* Learning assistance based on webpages and user topics

### Translation System

* Input text translation
* AI response translation
* Active webpage translation
* Multi-language support

### Semantic Image Search

* CLIP-based image embeddings
* Similarity-based image retrieval
* AI-powered image understanding

### User Management

* User Registration
* Login Authentication
* Session Management

### Browser Features

* Multi-tab browsing
* Bookmark Management
* Browsing History Tracking
* Homepage Navigation

### QR Utilities

* QR Code Generation
* QR Code Scanning

---

## Technology Stack

### Frontend

* HTML5
* CSS3
* JavaScript (ES6)
* Electron Renderer Process

### Backend

* Node.js
* Electron Main Process

### Database

* SQLite

### AI & Machine Learning

* Groq API
* GPT-OSS / LLM Models
* Xenova Transformers
* CLIP Vision Model

### Security

* Electron Context Isolation
* IPC Communication
* Environment Variables

---

## System Architecture

User Interface (Renderer Process)
↓
Preload Bridge
↓
IPC Communication
↓
Electron Main Process
↓
SQLite / Groq AI / CLIP Model

---

## Project Structure

src/
├── main/
│ ├── index.js
│ ├── db.js
│ ├── groq.js
│ └── embedding.js
│
├── preload/
│ └── index.js
│
└── renderer/
├── css/
├── js/
├── homepage.html
└── index.html

---

## Installation

1. Clone Repository

git clone https://github.com/sanviii-13/Intellibrowse.git

2. Install Dependencies

npm install

3. Configure Environment Variables

Create a `.env` file:

GROQ_API_KEY=YOUR_API_KEY

4. Start Application

npm start

---

## Future Enhancements

* GPU-Accelerated Inference
* Cloud Synchronization
* Advanced Semantic Search
* Voice Assistant Integration
* Multi-User Collaboration

---

## Author

Sanvi N Patel

Along with Team members:
 Krutika N Raibagi
 Muskan
 Jyoti M Saravade 

Capstone Project – IntelliBrowse
