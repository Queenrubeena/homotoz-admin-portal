import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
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

// Initialize single Firebase App instance
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore on "(default)" database
export const db = getFirestore(app, (firebaseConfigJson as any).firestoreDatabaseId || '(default)');

// Initialize Firebase Cloud Storage
export const storage = getStorage(app);

// Initialize Firebase Authentication from the same instance
export const auth = getAuth(app);

export const isFirebaseConfigured = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);


