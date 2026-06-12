// Bookmarks Management Module using local storage with profile isolation

function getBookmarksKey() {
  const session = JSON.parse(localStorage.getItem('intellibrowse_session')) || {};
  if (session.isGuest || !session.email) {
    return 'intellibrowse_bookmarks';
  }
  return `${session.email}_intellibrowse_bookmarks`;
}

export function getBookmarks() {
  return JSON.parse(localStorage.getItem(getBookmarksKey())) || [];
}

export function isBookmarked(url) {
  if (!url) return false;
  const bookmarks = getBookmarks();
  return bookmarks.some(b => b.url === url);
}

export function addBookmark(title, url) {
  if (!url || url.startsWith('file://')) return;
  if (isBookmarked(url)) return;

  const bookmarks = getBookmarks();
  bookmarks.push({
    title: title || url,
    url,
    timestamp: Date.now()
  });

  localStorage.setItem(getBookmarksKey(), JSON.stringify(bookmarks));
  window.dispatchEvent(new CustomEvent('bookmarks-updated'));
}

export function removeBookmark(url) {
  if (!url) return;
  let bookmarks = getBookmarks();
  bookmarks = bookmarks.filter(b => b.url !== url);
  localStorage.setItem(getBookmarksKey(), JSON.stringify(bookmarks));
  window.dispatchEvent(new CustomEvent('bookmarks-updated'));
}

export function toggleBookmark(title, url) {
  if (isBookmarked(url)) {
    removeBookmark(url);
    return false;
  } else {
    addBookmark(title, url);
    return true;
  }
}
