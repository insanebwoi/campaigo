"use client";

import Link from "next/link";
import Image from "next/image";
import { useTheme } from "@/context/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function MinimalHeader() {
    const { isDark, theme, toggleTheme } = useTheme();

    return (
        <header className={`py-4 px-4 sm:px-6 ${theme.bg}`}>
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                {/* Logo */}
                <Link href="/" className="flex items-center">
                    <Image
                        src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                        alt="Campaigo"
                        width={120}
                        height={35}
                        className="h-6 sm:h-7 w-auto"
                        priority
                    />
                </Link>

                {/* Theme Toggle */}
                <button
                    onClick={toggleTheme}
                    className={`p-2 rounded-lg ${theme.buttonSecondary} border ${theme.border} ${theme.text} transition-colors`}
                    aria-label="Toggle theme"
                >
                    {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
            </div>
        </header>
    );
}
