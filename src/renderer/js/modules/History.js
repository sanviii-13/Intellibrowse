// History Management Module using local storage with profile isolation

function getHistoryKey() {
  const session = JSON.parse(localStorage.getItem('intellibrowse_session')) || {};
  if (session.isGuest || !session.email) {
    return 'intellibrowse_history';
  }
  return `${session.email}_intellibrowse_history`;
}

export function getHistory() {
  return JSON.parse(localStorage.getItem(getHistoryKey())) || [];
}

export function addHistory(title, url) {
  if (!url || url.startsWith('file://')) return;

  const history = getHistory();
  
  if (history.length > 0 && history[0].url === url) {
    return;
  }

  const newEntry = {
    title: title || url,
    url,
    timestamp: Date.now()
  };

  history.unshift(newEntry);
  if (history.length > 500) {
    history.pop();
  }

  localStorage.setItem(getHistoryKey(), JSON.stringify(history));
  window.dispatchEvent(new CustomEvent('history-updated'));
}

export function deleteHistoryItem(timestamp) {
  let history = getHistory();
  history = history.filter(item => item.timestamp !== timestamp);
  localStorage.setItem(getHistoryKey(), JSON.stringify(history));
  window.dispatchEvent(new CustomEvent('history-updated'));
}

export function clearHistory() {
  localStorage.removeItem(getHistoryKey());
  window.dispatchEvent(new CustomEvent('history-updated'));
}
