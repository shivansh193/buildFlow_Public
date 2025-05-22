// lib/firebase.ts (or utils/firebase.ts)

// Import the functions you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Your Firebase configuration
export const firebaseConfig = {
    apiKey: "AIzaSyCYQN5ZDa1-vuK0X0q-x0B-InfOBkr5Rzg",
    authDomain: "buildflow-cf9b2.firebaseapp.com",
    projectId: "buildflow-cf9b2",
    storageBucket: "buildflow-cf9b2.firebasestorage.app",
    messagingSenderId: "162369299123",
    appId: "1:162369299123:web:7076293e6375fc586406c6",
    measurementId: "G-45BYENN8X3"
  };

// Prevent re-initialization in Next.js dev mode
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Export your services
const db = getFirestore(app);                 // Firestore
const auth = getAuth(app);                    // Firebase Auth
const rtdb = getDatabase(app);                // Realtime Database
let analytics: any = null;

isSupported().then((yes) => {
  if (yes) analytics = getAnalytics(app);
});

export { app, db, auth, rtdb, analytics };
