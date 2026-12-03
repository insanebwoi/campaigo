"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
    onAuthStateChanged,
    User as FirebaseUser,
    signOut,
    GoogleAuthProvider,
    signInWithPopup
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile, Subscription } from "@/types";
import { ADMIN_EMAILS } from "@/lib/plans";

interface AuthContextType {
    user: UserProfile | null;
    loading: boolean;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
    loginWithGoogle: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    logout: async () => { },
    refreshUser: async () => { },
    loginWithGoogle: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchUserData = async (firebaseUser: FirebaseUser) => {
        try {
            const userDocRef = doc(db, "users", firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);

            let subscription: Subscription | undefined;
            let role: 'user' | 'admin' = 'user';
            let plan: UserProfile['plan'];
            let profileName: string | undefined;

            if (userDoc.exists()) {
                const data = userDoc.data();
                profileName = data.displayName;
                subscription = data.subscription;
                role = data.role || 'user';
                plan = data.plan;
            } else {
                // Create user doc if it doesn't exist (e.g. first login)
                // For admin, we might want to manually set this in DB, but for regular users:
                await setDoc(userDocRef, {
                    email: firebaseUser.email,
                    createdAt: Date.now(),
                }, { merge: true });
            }

            // Bootstrap admins by email — only when the email is verified, matching firestore.rules.
            // (Anyone can sign up with email/password using an address they don't own.)
            if (firebaseUser.email && firebaseUser.emailVerified && ADMIN_EMAILS.includes(firebaseUser.email)) {
                role = 'admin';
            }

            setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                // Email sign-ups store their name in Firestore, not on the Auth profile
                displayName: firebaseUser.displayName || profileName || null,
                photoURL: firebaseUser.photoURL,
                subscription,
                role,
                plan,
            });
        } catch (error) {
            console.error("Error fetching user data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                // Stay in "loading" until the profile is read, so guarded pages don't
                // briefly see "no user" and bounce a just-signed-in user to /auth/login
                setLoading(true);
                await fetchUserData(firebaseUser);
            } else {
                setUser(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const logout = async () => {
        await signOut(auth);
        setUser(null);
    };

    const refreshUser = async () => {
        if (auth.currentUser) {
            await fetchUserData(auth.currentUser);
        }
    };

    const loginWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            // fetchUserData is automatically called by onAuthStateChanged
            // but we can ensure the document exists if they are new.
            const userDocRef = doc(db, "users", result.user.uid);
            const userDoc = await getDoc(userDocRef);

            if (!userDoc.exists()) {
                await setDoc(userDocRef, {
                    email: result.user.email,
                    displayName: result.user.displayName,
                    photoURL: result.user.photoURL,
                    createdAt: Date.now(),
                    subscription: {
                        plan: 'free',
                        status: 'inactive',
                        expiry: 0
                    }
                }, { merge: true });
            }
        } catch (error) {
            console.error("Error signing in with Google:", error);
            throw error;
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, logout, refreshUser, loginWithGoogle }}>
            {children}
        </AuthContext.Provider>
    );
};
