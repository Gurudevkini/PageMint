import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

let cachedApp = null;

/**
 * Lazily initializes and returns the Firebase Admin app instance using
 * environment-configured credentials or project ID.
 */
function getFirebaseAdminApp() {
    if (cachedApp) {
        return cachedApp;
    }

    const existingApps = getApps();
    if (existingApps.length > 0) {
        cachedApp = existingApps[0];
        return cachedApp;
    }

    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (serviceAccountJson) {
        const parsed = JSON.parse(serviceAccountJson);
        cachedApp = initializeApp({
            credential: cert(parsed),
            projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID,
        });
        return cachedApp;
    }

    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (projectId && clientEmail && privateKey) {
        cachedApp = initializeApp({
            credential: cert({ projectId, clientEmail, privateKey }),
            projectId,
        });
        return cachedApp;
    }

    if (projectId) {
        // verifyIdToken validates signatures against Google's public x509 certs
        // and enforces aud/iss against the configured Firebase projectId.
        cachedApp = initializeApp({ projectId });
        return cachedApp;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        cachedApp = initializeApp({
            credential: applicationDefault(),
        });
        return cachedApp;
    }

    const err = new Error("Firebase Admin is not configured");
    err.code = "FIREBASE_NOT_CONFIGURED";
    throw err;
}

/**
 * Verifies a Firebase ID token and returns its decoded claims.
 */
export async function verifyFirebaseIdToken(idToken) {
    const app = getFirebaseAdminApp();
    return getAuth(app).verifyIdToken(idToken);
}
