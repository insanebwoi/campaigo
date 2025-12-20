"use client";

import { useEffect } from "react";
import { useTheme } from "@/context/ThemeContext";

export default function ContactRedirect() {
    const { isDark } = useTheme();

    useEffect(() => {
        // Redirect to Techno Talim
        window.location.href = "https://www.technotalim.com";
    }, []);

    return (
        <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-[#0A0A0B]' : 'bg-[#FAFBFC]'}`}>
            <div className="text-center">
                <div className={`w-16 h-16 border-4 ${isDark ? 'border-white/10' : 'border-gray-100'} border-t-blue-500 rounded-full animate-spin mx-auto mb-6`}></div>
                <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'} mb-2`}>Redirecting to Techno Talim</h2>
                <p className="text-gray-500">Please wait while we take you to our contact page...</p>
            </div>
        </div>
    );
}
