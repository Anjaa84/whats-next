import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';
import { Place, SavedPlan, VisitedPlace } from '../types';

let initialized = false;

export function initFirebase(): void {
  if (initialized) return;

  const projectId = process.env.FIREBASE_PROJECT_ID || 'find-next-d109d';
  const saKeyPath = path.join(__dirname, '..', '..', '..', '..', 'firebase', 'service-account-key.json');
  if (fs.existsSync(saKeyPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(saKeyPath, 'utf8'));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
  } else {
    admin.initializeApp({ projectId });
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

export async function addVisitedPlace(userId: string, place: VisitedPlace): Promise<void> {
  const db = getFirestore();
  await db
    .collection('users')
    .doc(userId)
    .collection('visitedPlaces')
    .doc(place.placeId)
    .set(place);
}

export async function getVisitedPlaceIds(userId: string): Promise<string[]> {
  const db = getFirestore();
  const snapshot = await db
    .collection('users')
    .doc(userId)
    .collection('visitedPlaces')
    .get();
  return snapshot.docs.map(doc => doc.id);
}

export async function getVisitedPlaces(userId: string): Promise<VisitedPlace[]> {
  const db = getFirestore();
  const snapshot = await db
    .collection('users')
    .doc(userId)
    .collection('visitedPlaces')
    .orderBy('visitedAt', 'desc')
    .get();
  return snapshot.docs.map(doc => doc.data() as VisitedPlace);
}

export async function removeVisitedPlace(userId: string, placeId: string): Promise<void> {
  const db = getFirestore();
  await db
    .collection('users')
    .doc(userId)
    .collection('visitedPlaces')
    .doc(placeId)
    .delete();
}

export async function verifyToken(token: string): Promise<admin.auth.DecodedIdToken | null> {
  try {
    return await admin.auth().verifyIdToken(token);
  } catch {
    return null;
  }
}
