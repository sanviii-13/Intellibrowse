// Main Renderer App Coordinator with nested modular imports
import { TabManager } from './browser/TabManager.js';
import { TabBar } from './browser/TabBar.js';
import { NavBar } from './browser/NavBar.js';
import { Sidebar } from './sidebar/Sidebar.js';
import { FloatingAI } from './ai/chat/FloatingAI.js';
import { Settings } from './browser/Settings.js';
import { Profile } from './profile/Profile.js';
import { StudyManager } from './study/StudyManager.js';

document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme on startup
  try {
    const settingsStr = localStorage.getItem('intellibrowse_settings');
    if (settingsStr) {
      const settings = JSON.parse(settingsStr);
      if (settings.theme === 'light') {
        document.body.classList.add('light-theme');
      } else {
        document.body.classList.remove('light-theme');
      }
    }
  } catch (err) {
    console.error('Failed to load theme on start:', err);
  }

  // 1. Initialize State Managers
  const tabManager = new TabManager();

  // 2. Initialize UI Components
  const tabBar = new TabBar(tabManager);
  const navBar = new NavBar(tabManager);
  const sidebar = new Sidebar(tabManager);
  const floatingAI = new FloatingAI(tabManager);
  const studyManager = new StudyManager(tabManager);
  const settings = new Settings(tabManager);
  const profile = new Profile(tabManager);

  // 3. Open initial tab (configurable homepage)
  tabManager.createTab();

  console.log('IntelliBrowse Browser Foundation initialized.');
});
