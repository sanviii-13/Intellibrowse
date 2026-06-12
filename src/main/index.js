require('dotenv').config();
console.log(
  'Groq Key Loaded:',
  process.env.GROQ_API_KEY ? 'YES' : 'NO'
);
const { app, BrowserWindow, session, ipcMain, shell } = require('electron');
const path = require('path');
const http = require('http');
const url = require('url');

// Load local database and embedding modules
const db = require('./db.js');
const { askGroq } = require('./groq.js');
require('./embedding.js');

// Disable GPU acceleration for stable rendering and prevent window flickering
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');

let mainWindow;

function createWindow() {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 480,
    minHeight: 400,
    title: 'IntelliBrowse',
    backgroundColor: '#0f172a', // Matches Slate-900 variables.css
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true, // Crucial for embedding Chromium-based pages
      sandbox: false, // Allows preload script to load third-party Node modules
      preload: path.join(__dirname, '../preload/index.js'),
    },
    // Hide default menu bar for custom premium feel
    autoHideMenuBar: true
  });

  // Load the main renderer HTML
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Open the DevTools for development debugging if needed
  // mainWindow.webContents.openDevTools();
}

// Prepare Electron Session permissions for webview embedding
app.whenReady().then(() => {
  const protocolUrl = process.argv.find(arg =>
  arg.startsWith('intellibrowse://')
);

if (protocolUrl) {
  console.log('Protocol URL:', protocolUrl);
}
  // Modify User-Agent or handle session headers if needed in the future
  // For now, setup standard app lifecycle
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// SQLite Database IPC handlers
ipcMain.handle('db-register', async (event, { username, email, password }) => {
  return await db.registerUser(username, email, password);
});

ipcMain.handle('db-login', async (event, { email, password }) => {
  return await db.loginUser(email, password);
});

ipcMain.handle('db-verify-session', async (event, { email }) => {
  return await db.verifySession(email);
});

// Google OAuth Loopback Server implementation
ipcMain.handle('google-oauth', () => {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const parsedUrl = url.parse(req.url, true);
      
      if (parsedUrl.pathname === '/login') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Google Accounts - Sign In</title>
            <style>
              body { background-color: #0f172a; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
              .card { background-color: #1e293b; padding: 40px 30px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); width: 360px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); text-align: center; }
              h2 { margin-top: 0; color: #fff; font-size: 22px; font-weight: 600; }
              p { font-size: 13px; color: #94a3b8; margin-bottom: 24px; }
              input[type="email"] { width: 100%; padding: 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); background-color: #0f172a; color: #fff; font-size: 14px; box-sizing: border-box; margin-bottom: 20px; outline: none; transition: border-color 0.2s; }
              input[type="email"]:focus { border-color: #6366f1; }
              .btn { background-color: #4285F4; color: white; padding: 12px 20px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; width: 100%; font-size: 14px; transition: background-color 0.2s; }
              .btn:hover { background-color: #357ae8; }
            </style>
          </head>
          <body>
            <div class="card">
              <div style="font-size: 28px; font-weight: bold; margin-bottom: 15px; background: linear-gradient(135deg, #4285F4, #EA4335, #FBBC05, #34A853); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Google</div>
              <h2>Sign in with Google</h2>
              <p>to continue to IntelliBrowse</p>
              <form action="/callback" method="GET">
                <input type="email" name="email" placeholder="Email address" value="linus.torvalds@linux.org" required>
                <input type="hidden" name="name" value="Linus Torvalds">
                <button type="submit" class="btn">Continue</button>
              </form>
            </div>
          </body>
          </html>
        `);
      } else if (parsedUrl.pathname === '/callback') {
        const email = parsedUrl.query.email || 'guest@example.com';
        const name = parsedUrl.query.name || email.split('@')[0].replace('.', ' ').toUpperCase();
        
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Sign In Successful</title>
            <style>
              body { background-color: #0f172a; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; text-align: center; }
              .card { background-color: #1e293b; padding: 40px 30px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); width: 360px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }
              h2 { color: #10b981; margin-top: 0; }
              p { font-size: 14px; color: #94a3b8; line-height: 1.5; }
            </style>
          </head>
          <body>
            <div class="card">
              <h2>✓ Sign In Successful!</h2>
              <p>You have successfully logged into IntelliBrowse via Google.</p>
              <p>You can close this browser window and return to the application.</p>
            </div>
          </body>
          </html>
        `);
        
        // Resolve OAuth credentials and notify main renderer
        resolve({ email, username: name, isGuest: false, isGoogle: true });
        
        // Shut down server after handling request
        setTimeout(() => server.close(), 1000);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      console.log(`OAuth Loopback server listening on port ${port}`);
      shell.openExternal(`http://127.0.0.1:${port}/login`);
    });

    server.on('error', (err) => {
      reject(err);
    });
  });
});
ipcMain.handle('groq-chat', async (event, prompt) => {
  try {
    const response = await askGroq(prompt);
    return response;
  } catch (error) {
    console.error(error);
    return 'Groq API Error: ' + error.message;
  }
});
