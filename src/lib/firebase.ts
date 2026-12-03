import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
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

// Local testing only: NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npm run dev
// points Firestore at the emulator (which runs firestore.rules). Never set this in production.
const emulatorHost = process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST;
// Track per Firestore instance: Next bundles pages and API routes separately, each with its own instance.
const emulatorFlags = globalThis as { __campaigoEmulatorDbs?: WeakSet<object> };
const connectedDbs = (emulatorFlags.__campaigoEmulatorDbs ??= new WeakSet());
if (emulatorHost && !connectedDbs.has(db)) {
  const [host, port] = emulatorHost.split(":");
  connectFirestoreEmulator(db, host, Number(port));
  connectedDbs.add(db);
}

// Local testing only: NEXT_PUBLIC_AUTH_EMULATOR_HOST=127.0.0.1:9199 uses the Auth emulator
// so sign-up/sign-in can be tested with throwaway accounts.
const authEmulatorHost = process.env.NEXT_PUBLIC_AUTH_EMULATOR_HOST;
if (authEmulatorHost && !connectedDbs.has(auth)) {
  connectAuthEmulator(auth, `http://${authEmulatorHost}`, { disableWarnings: true });
  connectedDbs.add(auth);
}

export { app, auth, db, functions };
