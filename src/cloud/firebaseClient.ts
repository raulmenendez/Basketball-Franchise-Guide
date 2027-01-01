/**
 * Everything that touches the Firebase SDK. Loaded on demand (dynamic import from sync.ts), so
 * people who never sign in never download it.
 */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signInWithRedirect, signOut, User } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction } from 'firebase/firestore';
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

function toSave(v: Partial<CloudSave> | undefined): CloudSave | null {
  if (!v || typeof v.updatedAt !== 'number' || !v.data || typeof v.data !== 'object') return null;
  return { data: v.data, updatedAt: v.updatedAt, device: String(v.device ?? '') };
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
            const save = toSave(d.data());
            if (save) out[d.id] = save;
          });
          cb(out, snap.metadata.fromCache);
        },
        onError
      );
    },
    /**
     * Uploads an era only if the cloud still has the copy this device started from (`syncedAt`), or its
     * own previous upload. Otherwise writes nothing and returns the cloud's copy.
     */
    writeSave(uid: string, eraId: string, save: CloudSave, syncedAt: number | undefined): Promise<{ updatedAt: number } | { newer: CloudSave }> {
      const ref = doc(db, 'users', uid, 'saves', eraId);
      return runTransaction(db, async (tx) => {
        const now = toSave((await tx.get(ref)).data());
        if (now && now.updatedAt !== syncedAt && (now.device !== save.device || syncedAt === undefined)) return { newer: now };
        // Always later than the one it replaces, even if this device's clock is slow.
        const updatedAt = Math.max(save.updatedAt, (now?.updatedAt ?? 0) + 1);
        tx.set(ref, { ...save, updatedAt });
        return { updatedAt };
      });
    },
  };
}

export type CloudClient = ReturnType<typeof createClient>;
