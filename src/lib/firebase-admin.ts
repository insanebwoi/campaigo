import * as admin from 'firebase-admin';

if (!admin.apps.length) {
    try {
        const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

        if (serviceAccountKey) {
            const serviceAccount = JSON.parse(serviceAccountKey);
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        } else {
            console.warn(
                'FIREBASE_SERVICE_ACCOUNT_KEY is not defined in environment variables. ' +
                'Firebase Admin features (e.g., token verification) will not work until this is provided.'
            );
            // Initialize without credentials (will fail on restricted operations, but allows app to start)
            admin.initializeApp();
        }
    } catch (error) {
        console.error('Firebase admin initialization error', error);
    }
}

export const adminAuth = admin.apps.length ? admin.auth() : null;
export const adminDb = admin.apps.length ? admin.firestore() : null;
