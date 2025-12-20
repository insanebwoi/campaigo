"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Moon, Sun, Menu, X, Shield } from "lucide-react";

export default function Header() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { user, logout } = useAuth();
    const { isDark, theme, toggleTheme } = useTheme();

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const navLinks = [
        { href: "/", label: "Home" },
        { href: "/features", label: "Features" },
        { href: "/api-docs", label: "Api" },
        { href: "/subscription", label: "Pricing" },
    ];

    return (
        <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isDark ? 'bg-[#0A0A0B]/80' : 'bg-white/80'} backdrop-blur-xl border-b ${theme.border}`}>
            <div className="max-w-7xl mx-auto px-6 py-4">
                <div className="flex items-center justify-between">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 group">
                        <Image
                            src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                            alt="Campaigo"
                            width={140}
                            height={40}
                            className="h-8 w-auto group-hover:opacity-80 transition-opacity"
                            priority
                        />
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isDark ? 'bg-amber-500/20 text-amber-500' : 'bg-amber-100 text-amber-700'} border ${isDark ? 'border-amber-500/30' : 'border-amber-200'}`}>
                            Beta
                        </span>
                    </Link>

                    {/* Desktop Nav Links - Centered */}
                    <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-1">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`px-4 py-2 ${theme.textSecondary} hover:${theme.text} rounded-lg ${theme.cardHover} transition-all text-sm font-medium`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>

                    {/* Right Actions */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={toggleTheme}
                            className={`p-2.5 rounded-lg ${theme.buttonSecondary} border ${theme.border} ${theme.text} transition-colors`}
                            aria-label="Toggle theme"
                        >
                            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>

                        {user ? (
                            <div className="hidden md:flex items-center gap-3">
                                {user.role === 'admin' && (
                                    <Link
                                        href="/admin"
                                        className={`flex items-center gap-2 px-4 py-2 ${isDark ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-amber-50 text-amber-700 border-amber-200'} border rounded-lg text-sm font-medium`}
                                    >
                                        <Shield className="w-4 h-4" />
                                        Admin
                                    </Link>
                                )}
                                <Link href="/dashboard" className={`px-4 py-2 ${theme.textSecondary} hover:${theme.text} font-medium transition-colors text-sm`}>
                                    Dashboard
                                </Link>
                                <button
                                    onClick={logout}
                                    className={`px-5 py-2.5 ${theme.buttonSecondary} border ${theme.border} rounded-lg font-medium transition-all text-sm`}
                                >
                                    Sign out
                                </button>
                            </div>
                        ) : (
                            <div className="hidden md:flex items-center gap-3">
                                <Link href="/auth/login" className={`${theme.textSecondary} hover:${theme.text} font-medium transition-colors text-sm`}>
                                    Sign in
                                </Link>
                                <Link href="/auth/signup" className={`px-5 py-2.5 ${theme.button} ${theme.buttonHover} rounded-lg font-medium transition-all text-sm`}>
                                    Get Started
                                </Link>
                            </div>
                        )}

                        {/* Mobile Menu Toggle */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className={`md:hidden p-2.5 rounded-lg ${theme.buttonSecondary} border ${theme.border} ${theme.text}`}
                        >
                            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu */}
                {isMobileMenuOpen && (
                    <div className={`md:hidden mt-4 pb-4 border-t ${theme.border} pt-4 space-y-2`}>
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`block px-4 py-3 ${theme.textSecondary} hover:${theme.text} rounded-lg ${theme.cardHover} transition-all text-sm font-medium`}
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <div className={`border-t ${theme.border} pt-4 mt-4 space-y-2`}>
                            {user ? (
                                <>
                                    {user.role === 'admin' && (
                                        <Link
                                            href="/admin"
                                            className={`flex items-center gap-2 px-4 py-3 ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'} rounded-lg text-sm font-medium`}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                        >
                                            <Shield className="w-4 h-4" />
                                            Admin Panel
                                        </Link>
                                    )}
                                    <Link
                                        href="/dashboard"
                                        className={`block px-4 py-3 ${theme.textSecondary} hover:${theme.text} rounded-lg ${theme.cardHover} text-sm font-medium`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        Dashboard
                                    </Link>
                                    <button
                                        onClick={() => {
                                            logout();
                                            setIsMobileMenuOpen(false);
                                        }}
                                        className={`w-full text-left px-4 py-3 ${theme.textSecondary} rounded-lg ${theme.cardHover} text-sm font-medium`}
                                    >
                                        Sign out
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        href="/auth/login"
                                        className={`block px-4 py-3 ${theme.textSecondary} hover:${theme.text} rounded-lg ${theme.cardHover} text-sm font-medium`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        href="/auth/signup"
                                        className={`block px-4 py-3 ${theme.button} rounded-lg text-sm font-medium text-center`}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        Get Started
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
}
