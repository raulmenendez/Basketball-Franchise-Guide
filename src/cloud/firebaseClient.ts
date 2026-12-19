/**
 * Everything that touches the Firebase SDK. Loaded on demand (dynamic import from sync.ts), so
 * people who never sign in never download it.
 */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signInWithRedirect, signOut, User } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import type { FirebaseWebConfig } from './config';

export interface CloudUser {
  uid: string;
  name: string;
  email: string;
  photo: string | null;
}

/** One era of the save in the cloud: users/{uid}/saves/{eraId}. */
export interface CloudSave {
  /** localStorage key → value (null = not set). */
  data: Record<string, string | null>;
  /** Date.now() of the device that wrote it. */
  updatedAt: number;
  device: string;
}

export function createClient(config: FirebaseWebConfig) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  // Local testing only (npm run dev with VITE_FIREBASE_EMULATOR=1 and `firebase emulators:start`).
  if (import.meta.env.VITE_FIREBASE_EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  const toUser = (u: User): CloudUser => ({
    uid: u.uid,
    name: u.displayName ?? '',
    email: u.email ?? '',
    photo: u.photoURL,
  });

  return {
    onUser(cb: (user: CloudUser | null) => void) {
      return onAuthStateChanged(auth, (u) => cb(u ? toUser(u) : null));
    },
    async signIn() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      if (import.meta.env.VITE_FIREBASE_EMULATOR) {
        // The emulator accepts a made-up Google account (the pop-up needs Google servers).
        const who = (window as { __emuUser?: string }).__emuUser ?? 'tester';
        await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: who, email: `${who}@example.com`, name: 'Raúl Test' })));
        return;
      }
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        // Some installed apps block pop-ups: go to Google and come back instead.
        const code = (e as { code?: string }).code;
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw e;
      }
    },
    signOut: () => signOut(auth),
    /** Every era saved by this user; called again on each change made from any device. */
    watchSaves(uid: string, cb: (saves: Record<string, CloudSave>, fromCache: boolean) => void, onError: (e: unknown) => void) {
      return onSnapshot(
        collection(db, 'users', uid, 'saves'),
        { includeMetadataChanges: false },
        (snap) => {
          // Our own upload not confirmed yet: the server's answer comes in the next call.
          if (snap.metadata.hasPendingWrites) return;
          const out: Record<string, CloudSave> = {};
          snap.forEach((d) => {
            const v = d.data() as Partial<CloudSave>;
            if (v && typeof v.updatedAt === 'number' && v.data && typeof v.data === 'object') {
              out[d.id] = { data: v.data, updatedAt: v.updatedAt, device: String(v.device ?? '') };
            }
          });
          cb(out, snap.metadata.fromCache);
        },
        onError
      );
    },
    writeSave(uid: string, eraId: string, save: CloudSave) {
      return setDoc(doc(db, 'users', uid, 'saves', eraId), save);
    },
  };
}

export type CloudClient = ReturnType<typeof createClient>;
