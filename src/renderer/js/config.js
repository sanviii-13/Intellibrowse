// Browser configuration options

// Get base directory path from parent window URL to locate homepage dynamically
const currentHref = window.location.href;
const defaultHomepageUrl = currentHref.replace('index.html', 'homepage.html');

export const DEFAULT_CONFIG = {
  homepage: defaultHomepageUrl,
  searchEngine: 'https://www.google.com/search?q=',
  devMode: false
};

// Load preferences from local storage or set default
export function getSetting(key) {
  const settings = JSON.parse(localStorage.getItem('intellibrowse_settings')) || {};
  return settings[key] !== undefined ? settings[key] : DEFAULT_CONFIG[key];
}

export function saveSettings(newSettings) {
  const currentSettings = JSON.parse(localStorage.getItem('intellibrowse_settings')) || {};
  const updatedSettings = { ...currentSettings, ...newSettings };
  localStorage.setItem('intellibrowse_settings', JSON.stringify(updatedSettings));
  return updatedSettings;
}
