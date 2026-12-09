let currentIdToken: string | null = null;
let currentDemoMode = false;

export function setAuthHeadersState(idToken: string | null, isDemoMode: boolean): void {
  currentIdToken = idToken;
  currentDemoMode = isDemoMode;
}

export function getAuthHeaders(): Record<string, string> {
  if (currentIdToken) {
    return { Authorization: `Bearer ${currentIdToken}` };
  }
  if (currentDemoMode) {
    return { 'X-Aether-Demo': 'true' };
  }
  return {};
}
