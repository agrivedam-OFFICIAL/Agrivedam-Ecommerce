// Lightweight client-side cookie helper
// Stores only session authentication tokens in browser cookies (Zero business data in localStorage)

export function setCookie(name, value, days = 365) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + expires + '; path=/; SameSite=Lax';
}

export function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const key = name.replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1');
  const match = document.cookie.match(new RegExp('(?:^|; )' + key + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export function deleteCookie(name) {
  if (typeof document === 'undefined') return;
  document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
}

export function clearAllAuthCookies() {
  deleteCookie('agrivedam_token');
  deleteCookie('agrivedam_admin_token');
}
