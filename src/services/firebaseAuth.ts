import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  ...(import.meta.env.VITE_FIREBASE_APP_ID
    ? { appId: import.meta.env.VITE_FIREBASE_APP_ID.trim() }
    : {}),
};

export const isFirebaseAuthConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;

function ensureAuth(): Auth {
  if (!isFirebaseAuthConfigured) {
    throw new Error('Firebase Google Sign-In is not configured in environment variables.');
  }
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  return firebaseAuth;
}

export interface OperatorProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export function mapFirebaseUser(user: User): OperatorProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'AETHER Operator',
    email: user.email || '',
    photoURL: user.photoURL,
  };
}

export async function signInWithGooglePopup(): Promise<{
  profile: OperatorProfile;
  idToken: string;
}> {
  const auth = ensureAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    const idToken = await credential.user.getIdToken();
    return {
      profile: mapFirebaseUser(credential.user),
      idToken,
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google Sign-In was cancelled before completion.');
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('Network error while contacting Google Sign-In.');
    }
    throw new Error('Unable to complete Google Sign-In. Please try again.');
  }
}

export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseAuthConfigured) return;
  const auth = ensureAuth();
  await signOut(auth);
}

export function subscribeToIdToken(
  callback: (profile: OperatorProfile | null, idToken: string | null) => void
): () => void {
  if (!isFirebaseAuthConfigured) {
    callback(null, null);
    return () => {};
  }
  const auth = ensureAuth();
  return onIdTokenChanged(auth, async (user) => {
    if (!user) {
      callback(null, null);
      return;
    }
    try {
      const token = await user.getIdToken();
      callback(mapFirebaseUser(user), token);
    } catch {
      callback(null, null);
    }
  });
}
