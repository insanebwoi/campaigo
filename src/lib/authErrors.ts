/** Turns Firebase Auth error codes into messages people can act on. */
export function authErrorMessage(error: unknown): string {
    const code = (error as { code?: string })?.code || '';
    switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
        case 'auth/invalid-login-credentials':
            return 'Incorrect email or password.';
        case 'auth/invalid-email':
            return 'Please enter a valid email address.';
        case 'auth/email-already-in-use':
            return 'An account with this email already exists. Try signing in instead.';
        case 'auth/weak-password':
            return 'Password is too weak. Use at least 8 characters.';
        case 'auth/too-many-requests':
            return 'Too many attempts. Please wait a moment and try again.';
        case 'auth/network-request-failed':
            return 'Network error. Check your connection and try again.';
        case 'auth/popup-closed-by-user':
        case 'auth/cancelled-popup-request':
            return 'Sign-in was cancelled.';
        case 'auth/popup-blocked':
            return 'Your browser blocked the sign-in popup. Allow popups and try again.';
        case 'auth/account-exists-with-different-credential':
            return 'This email is already registered with a different sign-in method.';
        default:
            return 'Something went wrong. Please try again.';
    }
}
