import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyBUlcESRKfBWRi95kyjG0jxMaB3x5-iA88",
  authDomain: "campaigo.firebaseapp.com",
  projectId: "campaigo",
  storageBucket: "campaigo.firebasestorage.app",
  messagingSenderId: "728306329784",
  appId: "1:728306329784:web:310dfee0540c5bc6b52c4d",
  measurementId: "G-8SS15YJVVY"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);

export { app, auth, db, functions };
