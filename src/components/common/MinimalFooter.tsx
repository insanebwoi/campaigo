"use client";

import Link from "next/link";
import Image from "next/image";
import { useTheme } from "@/context/ThemeContext";

export default function MinimalFooter() {
    const { isDark, theme } = useTheme();

    return (
        <footer className={`py-6 px-4 sm:px-6 border-t ${theme.border} ${theme.bg}`}>
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Logo + Copyright */}
                    <div className="flex items-center gap-3">
                        <Link href="/" className="flex items-center gap-2">
                            <Image
                                src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                                alt="Campaigo"
                                width={100}
                                height={30}
                                className="h-5 w-auto"
                            />
                            <span className={`px-1 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${isDark ? 'bg-amber-500/20 text-amber-500' : 'bg-amber-100 text-amber-700'} border ${isDark ? 'border-amber-500/30' : 'border-amber-200'}`}>
                                Beta
                            </span>
                        </Link>
                        <span className={`${theme.textMuted} text-sm hidden sm:inline`}>|</span>
                        <p className={`${theme.textMuted} text-xs sm:text-sm`}>
                            © 2025 Campaigo. All rights reserved.
                        </p>
                    </div>

                    {/* Links */}
                    <div className={`flex items-center gap-4 sm:gap-6 text-xs sm:text-sm ${theme.textMuted}`}>
                        <Link href="/privacy" className={`hover:${theme.text} transition-colors`}>
                            Privacy Policy
                        </Link>
                        <Link href="/terms" className={`hover:${theme.text} transition-colors`}>
                            Terms of Service
                        </Link>
                        <Link href="/contact" className={`hover:${theme.text} transition-colors`}>
                            Contact
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
