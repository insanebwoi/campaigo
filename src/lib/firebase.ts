import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyAQioXOYXxVGMmEvbMlaJDPJx0K2-vKZjA",
  authDomain: "campaign-c.firebaseapp.com",
  projectId: "campaign-c",
  storageBucket: "campaign-c.firebasestorage.app",
  messagingSenderId: "10100354251",
  appId: "1:10100354251:web:38512d4124455c24917f4e",
  measurementId: "G-CH90XNWJYQ"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);

export { app, auth, db, functions };
