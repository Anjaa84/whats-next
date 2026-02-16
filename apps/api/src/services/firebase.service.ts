import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';
import { Place, SavedPlan } from '../types';

let initialized = false;

export function initFirebase(): void {
  if (initialized) return;

  const projectId = process.env.FIREBASE_PROJECT_ID || 'find-next-d109d';
  const useEmulator = process.env.USE_FIREBASE_EMULATOR === 'true';

  if (useEmulator) {
    process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || 'localhost:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || 'localhost:9099';
    admin.initializeApp({ projectId });
  } else {
    const saKeyPath = path.join(__dirname, '..', '..', '..', '..', 'firebase', 'service-account-key.json');
    if (fs.existsSync(saKeyPath)) {
      const serviceAccount = JSON.parse(fs.readFileSync(saKeyPath, 'utf8'));
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
    } else {
      admin.initializeApp({ projectId });
    }
  }

  initialized = true;
}

export function getFirestore(): admin.firestore.Firestore {
  return admin.firestore();
}

export async function getPlaces(): Promise<Place[]> {
  const db = getFirestore();
  const snapshot = await db.collection('places').get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Place));
}

export async function savePlan(plan: SavedPlan): Promise<string> {
  const db = getFirestore();
  const ref = await db.collection('plans').add(plan);
  return ref.id;
}

export async function getUserPlans(userId: string): Promise<SavedPlan[]> {
  const db = getFirestore();
  const snapshot = await db
    .collection('plans')
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavedPlan));
}

export async function verifyToken(token: string): Promise<admin.auth.DecodedIdToken | null> {
  try {
    return await admin.auth().verifyIdToken(token);
  } catch {
    return null;
  }
}
