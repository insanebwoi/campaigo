"use client";

import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { authErrorMessage } from "@/lib/authErrors";

export default function SignupPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { user, loading: authLoading, loginWithGoogle } = useAuth();

    // Already signed in (or just signed in): go to the dashboard
    useEffect(() => {
        if (!authLoading && user) router.replace("/dashboard");
    }, [user, authLoading, router]);

    const handleGoogleSignup = async () => {
        try {
            setLoading(true);
            await loginWithGoogle();
            toast.success("Welcome to Campaigo!");
            router.push("/dashboard");
        } catch (error: Error | unknown) {
            toast.error(authErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    const handleGithubSignup = () => {
        toast.error("GitHub Sign-Up is coming soon!", {
            icon: '🚧'
        });
    };

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 8) {
            toast.error("Password must be at least 8 characters.");
            return;
        }
        setLoading(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            // Put the name on the Auth profile too, so it shows everywhere (header, requests)
            await updateProfile(userCredential.user, { displayName: name.trim() || null }).catch(() => { });

            // Create user document
            await setDoc(doc(db, "users", userCredential.user.uid), {
                email: userCredential.user.email,
                displayName: name,
                createdAt: Date.now(),
                subscription: {
                    plan: 'free',
                    status: 'inactive',
                    expiry: 0
                }
            });

            toast.success("Welcome to Campaigo!");
            router.push("/dashboard");
        } catch (error: Error | unknown) {
            toast.error(authErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FAFBFC] flex">
            {/* Left Side - Sign Up Form */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    {/* Mobile Logo */}
                    <div className="lg:hidden flex items-center justify-center gap-2 mb-10">
                        <Image
                            src="/logo-light.png"
                            alt="Campaigo"
                            width={150}
                            height={45}
                            className="h-9 w-auto"
                        />
                    </div>

                    <div className="text-center mb-10">
                        <h2 className="text-3xl font-bold text-[#1A1D26] mb-2">Create an account</h2>
                        <p className="text-[#6B7280]">Start creating amazing campaigns today</p>
                    </div>

                    <form onSubmit={handleSignup} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-[#1A1D26] mb-2">Full name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="input-premium"
                                placeholder="Enter your name"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#1A1D26] mb-2">Email address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="input-premium"
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#1A1D26] mb-2">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="input-premium"
                                placeholder="Create a password"
                                required
                            />
                            <p className="mt-2 text-xs text-[#6B7280]">Must be at least 8 characters</p>
                        </div>

                        <div className="flex items-start gap-3 pt-2">
                            <input type="checkbox" className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#1A1D26] focus:ring-[#1A1D26]" required />
                            <p className="text-sm text-[#6B7280]">
                                I agree to the <Link href="/terms" className="text-[#1A1D26] font-medium cursor-pointer hover:text-amber-600">Terms of Service</Link> and <Link href="/privacy" className="text-[#1A1D26] font-medium cursor-pointer hover:text-amber-600">Privacy Policy</Link>
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#1A1D26] text-white py-4 rounded-xl font-semibold hover:bg-[#2A2D36] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Creating account...
                                </>
                            ) : (
                                "Create account"
                            )}
                        </button>
                    </form>

                    <div className="mt-8 flex items-center gap-4">
                        <div className="flex-1 h-px bg-gray-200"></div>
                        <span className="text-sm text-[#6B7280]">or sign up with</span>
                        <div className="flex-1 h-px bg-gray-200"></div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={handleGoogleSignup}
                            disabled={loading}
                            className="btn-secondary py-3 flex items-center justify-center gap-2 hover:border-gray-300 disabled:opacity-50"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                            Google
                        </button>
                        <button
                            type="button"
                            onClick={handleGithubSignup}
                            disabled={loading}
                            className="btn-secondary py-3 flex items-center justify-center gap-2 hover:border-gray-300 disabled:opacity-50"
                        >
                            <svg className="w-5 h-5" fill="#1A1D26" viewBox="0 0 24 24">
                                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                            </svg>
                            GitHub
                        </button>
                    </div>

                    <p className="mt-10 text-center text-[#6B7280]">
                        Already have an account?{" "}
                        <Link href="/auth/login" className="text-[#1A1D26] hover:text-amber-600 font-semibold transition-colors">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>

            {/* Right Side - Decorative */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0">
                    <div className="absolute top-20 right-20 w-64 h-64 border border-white/20 rounded-full"></div>
                    <div className="absolute bottom-40 left-10 w-96 h-96 border border-white/20 rounded-full"></div>
                    <div className="absolute top-1/2 right-1/3 w-48 h-48 border border-white/20 rounded-full"></div>
                </div>

                <div className="relative z-10 flex flex-col justify-center px-16">
                    <div className="mb-12">
                        <div className="flex items-center gap-3 mb-8">
                            <Image
                                src="/logo-light.png"
                                alt="Campaigo"
                                width={180}
                                height={50}
                                className="h-10 w-auto"
                                priority
                            />
                        </div>
                        <h1 className="text-5xl font-bold text-[#1A1D26] mb-6 leading-tight">
                            Start creating<br />today
                        </h1>
                        <p className="text-[#1A1D26]/70 text-lg leading-relaxed max-w-md">
                            Design professional campaigns with our intuitive builder. No design experience required.
                        </p>
                    </div>

                    {/* Stats */}
                    <div className="flex gap-12">
                        <div>
                            <p className="text-4xl font-bold text-[#1A1D26]">Fast</p>
                            <p className="text-[#1A1D26]/70 font-medium">Image Generation</p>
                        </div>
                        <div>
                            <p className="text-4xl font-bold text-[#1A1D26]">Easy</p>
                            <p className="text-[#1A1D26]/70 font-medium">Drag & Drop</p>
                        </div>
                        <div>
                            <p className="text-4xl font-bold text-[#1A1D26]">Free</p>
                            <p className="text-[#1A1D26]/70 font-medium">To Get Started</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
