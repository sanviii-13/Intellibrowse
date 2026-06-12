const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');

// Resolve database path
const dbPath = path.join('c:/intellibrowse', 'intellibrowse.db');
console.log('Database path initialized at:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err);
  } else {
    console.log('Connected to SQLite database successfully.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Failed to create users table:', err);
    } else {
      console.log('Users table checked/created successfully.');
    }
  });
}

// Password hashing helper
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Simple email validation regex
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Register a new user
function registerUser(username, email, password) {
  return new Promise((resolve, reject) => {
    if (!username || !email || !password) {
      return reject(new Error('All fields are required.'));
    }
    if (!validateEmail(email)) {
      return reject(new Error('Invalid email address format.'));
    }

    const passwordHash = hashPassword(password);

    db.run(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed: users.email')) {
            reject(new Error('Email address is already registered.'));
          } else {
            reject(err);
          }
        } else {
          // Retrieve the newly inserted user to get default timestamps
          db.get('SELECT id, username, email, created_at FROM users WHERE id = ?', [this.lastID], (err, row) => {
            if (err) {
              reject(err);
            } else {
              resolve(row);
            }
          });
        }
      }
    );
  });
}

// Login verification
function loginUser(email, password) {
  return new Promise((resolve, reject) => {
    if (!email || !password) {
      return reject(new Error('Email and password are required.'));
    }

    db.get('SELECT id, username, email, password_hash, created_at FROM users WHERE email = ?', [email], (err, user) => {
      if (err) {
        reject(err);
      } else if (!user) {
        reject(new Error('Incorrect email address or password.'));
      } else {
        const passwordHash = hashPassword(password);
        if (user.password_hash === passwordHash) {
          resolve({
            id: user.id,
            username: user.username,
            email: user.email,
            created_at: user.created_at
          });
        } else {
          reject(new Error('Incorrect email address or password.'));
        }
      }
    });
  });
}

// Verify active session exists in DB
function verifySession(email) {
  return new Promise((resolve, reject) => {
    if (!email) return resolve(null);
    db.get('SELECT id, username, email, created_at FROM users WHERE email = ?', [email], (err, user) => {
      if (err) {
        reject(err);
      } else {
        resolve(user || null);
      }
    });
  });
}

module.exports = {
  registerUser,
  loginUser,
  verifySession,
  dbPath
};
