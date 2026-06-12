const { contextBridge, ipcRenderer } = require('electron');
const jsqr = require('jsqr');
const QRCode = require('qrcode');

// Expose secure APIs to the renderer window
contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  environment: 'development',
  getGroqApiKey: () => process.env.GROQ_API_KEY || '',
  googleOAuth: () => ipcRenderer.invoke('google-oauth'),
  generateQR: async (text) => {
    try {
      return await QRCode.toDataURL(text, { margin: 1, scale: 8 });
    } catch (err) {
      console.error('Failed to generate QR code:', err);
      throw err;
    }
  },
  scanQR: (imageData, width, height) => {
    try {
      const code = jsqr(imageData, width, height);
      return code ? code.data : null;
    } catch (err) {
      console.error('Failed to decode QR code:', err);
      return null;
    }
  },
  dbRegister: (username, email, password) => ipcRenderer.invoke('db-register', { username, email, password }),
  dbLogin: (email, password) => ipcRenderer.invoke('db-login', { email, password }),
  dbVerifySession: (email) => ipcRenderer.invoke('db-verify-session', { email }),
  getCLIPEmbedding: (imageBase64) => ipcRenderer.invoke('clip-embed', { imageBase64 }),

  groqChat: (prompt) => ipcRenderer.invoke('groq-chat', prompt)
});
