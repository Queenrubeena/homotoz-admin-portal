import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, initializeFirestore, Firestore, memoryLocalCache } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getAuth, Auth } from 'firebase/auth';
import firebaseConfigJson from '../../firebase-applet-config.json';

// Firebase configuration using official project 'homotoz' config
export const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain || 'homotoz.firebaseapp.com',
  projectId: firebaseConfigJson.projectId || 'homotoz',
  storageBucket: firebaseConfigJson.storageBucket || 'homotoz.firebasestorage.app',
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
  measurementId: firebaseConfigJson.measurementId || ''
};

export const isFirebaseConfigured = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);

// Initialize single Firebase App instance safely
let firebaseAppInstance: FirebaseApp;
try {
  firebaseAppInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  console.log('[Firebase Init]: App initialized successfully for project:', firebaseConfig.projectId);
} catch (appErr) {
  console.error('[Firebase Init Error]: Failed to initialize Firebase App:', appErr);
  throw appErr;
}
export const app = firebaseAppInstance;

// Initialize Firestore on "(default)" database with resilient in-memory caching
const databaseId = (firebaseConfigJson as any).firestoreDatabaseId || '(default)';
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    localCache: memoryLocalCache()
  }, databaseId);
  console.log(`[Firebase Init]: Firestore initialized with in-memory cache on database "${databaseId}"`);
} catch (fsErr: any) {
  try {
    firestoreInstance = getFirestore(app, databaseId);
    console.log(`[Firebase Init]: Firestore instance retrieved for database "${databaseId}"`);
  } catch (fallbackErr) {
    console.error('[Firebase Init Error]: Fatal error initializing Firestore:', fallbackErr);
    throw fallbackErr;
  }
}
export const db = firestoreInstance;

// Initialize Firebase Cloud Storage safely
let storageInstance: FirebaseStorage;
try {
  storageInstance = getStorage(app);
  console.log('[Firebase Init]: Storage initialized successfully');
} catch (storageErr) {
  console.warn('[Firebase Init Warning]: Failed to initialize Firebase Storage:', storageErr);
  storageInstance = null as any;
}
export const storage = storageInstance;

// Initialize Firebase Authentication safely
let authInstance: Auth;
try {
  authInstance = getAuth(app);
  console.log('[Firebase Init]: Auth initialized successfully');
} catch (authErr) {
  console.error('[Firebase Init Error]: Failed to initialize Firebase Auth:', authErr);
  authInstance = null as any;
}
export const auth = authInstance;



