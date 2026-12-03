"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

type ThemeMode = "light" | "dark";

interface ThemeContextType {
    isDark: boolean;
    theme: typeof darkTheme;
    toggleTheme: () => void;
    setTheme: (mode: ThemeMode) => void;
}

const darkTheme = {
    bg: "bg-[#0A0A0B]",
    bgSecondary: "bg-[#111113]",
    bgTertiary: "bg-[#1A1D26]",
    text: "text-white",
    textSecondary: "text-gray-400",
    textMuted: "text-gray-500",
    border: "border-white/10",
    borderHover: "border-white/20",
    card: "bg-white/[0.03]",
    cardHover: "hover:bg-white/[0.06]",
    cardSolid: "bg-[#111113]",
    nav: "bg-[#0A0A0B]/95",
    button: "bg-white text-[#0A0A0B]",
    buttonHover: "hover:bg-gray-100",
    buttonSecondary: "bg-white/5 border-white/10",
    buttonSecondaryHover: "hover:bg-white/10",
    input: "bg-white/5 border-white/10 text-white placeholder-gray-500",
    inputFocus: "focus:ring-white/20 focus:border-white/30",
    modal: "bg-[#111113]",
    modalHeader: "bg-[#0A0A0B]",
    divider: "bg-white/10",
    success: "text-emerald-400",
    error: "text-red-400",
    accent: "bg-blue-500",
    accentHover: "hover:bg-blue-600",
    glow1: "bg-purple-500/10",
    glow2: "bg-blue-500/10",
    glow3: "bg-amber-500/5",
};

const lightTheme = {
    bg: "bg-[#F5F5F7]",
    bgSecondary: "bg-white",
    bgTertiary: "bg-gray-100",
    text: "text-gray-900",
    textSecondary: "text-gray-600",
    textMuted: "text-gray-500",
    border: "border-gray-200",
    borderHover: "border-gray-300",
    card: "bg-white",
    cardHover: "hover:bg-gray-50",
    cardSolid: "bg-white",
    nav: "bg-white/95",
    button: "bg-gray-900 text-white",
    buttonHover: "hover:bg-gray-800",
    buttonSecondary: "bg-gray-100 border-gray-200",
    buttonSecondaryHover: "hover:bg-gray-200",
    input: "bg-white border-gray-200 text-gray-900 placeholder-gray-400",
    inputFocus: "focus:ring-blue-500/20 focus:border-blue-400",
    modal: "bg-white",
    modalHeader: "bg-gray-50",
    divider: "bg-gray-200",
    success: "text-emerald-600",
    error: "text-red-600",
    accent: "bg-blue-600",
    accentHover: "hover:bg-blue-700",
    glow1: "bg-purple-500/5",
    glow2: "bg-blue-500/5",
    glow3: "bg-amber-500/3",
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [isDark, setIsDark] = useState(true);

    useEffect(() => {
        // Check for saved preference
        const saved = localStorage.getItem("campaigo-theme");
        if (saved) {
            setIsDark(saved === "dark");
        } else {
            // Check system preference
            const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
            setIsDark(prefersDark);
        }
    }, []);

    useEffect(() => {
        // Update document class for global styles
        if (isDark) {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
    }, [isDark]);

    // Only persist an explicit choice. Writing on every change saved the initial "dark"
    // before the stored preference was read, overwriting a user's "light" setting.
    const persist = (dark: boolean) => localStorage.setItem("campaigo-theme", dark ? "dark" : "light");
    const toggleTheme = () => setIsDark(prev => {
        persist(!prev);
        return !prev;
    });
    const setTheme = (mode: ThemeMode) => {
        persist(mode === "dark");
        setIsDark(mode === "dark");
    };

    const theme = isDark ? darkTheme : lightTheme;

    return (
        <ThemeContext.Provider value={{ isDark, theme, toggleTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}

// Export themes for direct use
export { darkTheme, lightTheme };
