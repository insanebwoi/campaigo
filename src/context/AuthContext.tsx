"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
    onAuthStateChanged,
    User as FirebaseUser,
    signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile, Subscription } from "@/types";

interface AuthContextType {
    user: UserProfile | null;
    loading: boolean;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    logout: async () => { },
    refreshUser: async () => { },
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

            if (userDoc.exists()) {
                const data = userDoc.data();
                subscription = data.subscription;
                role = data.role || 'user';
            } else {
                // Create user doc if it doesn't exist (e.g. first login)
                // For admin, we might want to manually set this in DB, but for regular users:
                await setDoc(userDocRef, {
                    email: firebaseUser.email,
                    createdAt: Date.now(),
                }, { merge: true });
            }

            // Check if admin based on email (simple hardcoded check for safety + DB role)
            // You can add your admin email here
            const adminEmails = ["admin@campaigo.com"];
            if (firebaseUser.email && adminEmails.includes(firebaseUser.email)) {
                role = 'admin';
            }

            setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                subscription,
                role,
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

    return (
        <AuthContext.Provider value={{ user, loading, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};
