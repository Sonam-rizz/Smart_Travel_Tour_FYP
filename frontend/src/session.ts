const shared = 'travel.remembered';
const temporary = 'travel.tab';
export const sessionChange = 'travel.change';
for (const name of ['smartTravelToken', 'smartTravelUserName', 'smartTravelRole']) {
  localStorage.removeItem(name);
  sessionStorage.removeItem(name);
}

export function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
}

export function token() {
  return 'web.' + (sessionStorage.getItem(temporary) || localStorage.getItem(shared) || '');
}

export function saveSession(key: string, remember: boolean) {
  sessionStorage.removeItem(temporary);
  localStorage.removeItem(shared);
  if (key) {
    if (remember) localStorage.setItem(shared, key);
    else sessionStorage.setItem(temporary, key);
  }
  localStorage.setItem(sessionChange, newKey());
}

export function clearTab() {
  sessionStorage.removeItem(temporary);
}

export function sessionRequest(action: 'session' | 'logout') {
  return fetch('/api/auth/' + action, {
    method: action === 'logout' ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token() },
    keepalive: action === 'logout',
    cache: 'no-store',
  });
}
