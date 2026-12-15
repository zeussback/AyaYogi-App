const TABLE_SESSION_KEY = 'ayayogi_table_session_token';
const STAFF_TOKEN_KEY = 'ayayogi_staff_token';

export function getTableSessionToken(): string | null {
  try {
    return window.localStorage.getItem(TABLE_SESSION_KEY);
  } catch {
    return null;
  }
}

export function setTableSessionToken(token: string): void {
  try {
    window.localStorage.setItem(TABLE_SESSION_KEY, token);
  } catch {
    // Ignore storage failures in restricted browsing modes
  }
}

export function clearTableSessionToken(): void {
  try {
    window.localStorage.removeItem(TABLE_SESSION_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function getStaffToken(): string | null {
  try {
    return window.localStorage.getItem(STAFF_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStaffToken(token: string): void {
  try {
    window.localStorage.setItem(STAFF_TOKEN_KEY, token);
  } catch {
    // Ignore storage failures
  }
}

export function clearStaffToken(): void {
  try {
    window.localStorage.removeItem(STAFF_TOKEN_KEY);
  } catch {
    // Ignore storage failures
  }
}
