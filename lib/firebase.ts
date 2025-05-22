// lib/firebase.ts (or utils/firebase.ts)

// Import the functions you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAkZGF-j7P-GIRW50yOKPs6iyogCRugcvg",
  authDomain: "product-roadmap-a57fa.firebaseapp.com",
  projectId: "product-roadmap-a57fa",
  storageBucket: "product-roadmap-a57fa.firebasestorage.app",
  messagingSenderId: "736314893259",
  appId: "1:736314893259:web:d56794e3198ae020350c4e",
  measurementId: "G-Z5CEV33NVB"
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
