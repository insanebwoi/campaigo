"use client";

import Link from "next/link";
import Image from "next/image";
import { useTheme } from "@/context/ThemeContext";

export default function Footer() {
    const { isDark, theme } = useTheme();

    return (
        <footer className={`py-12 px-6 border-t ${theme.border} ${theme.bg}`}>
            <div className="max-w-7xl mx-auto">
                <div className="grid md:grid-cols-4 gap-8 mb-8">
                    {/* Logo & Description */}
                    <div className="md:col-span-2">
                        <Link href="/" className="flex items-center gap-3 mb-4">
                            <Image
                                src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                                alt="Campaigo"
                                width={140}
                                height={40}
                                className="h-8 w-auto"
                            />
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isDark ? 'bg-amber-500/20 text-amber-500' : 'bg-amber-100 text-amber-700'} border ${isDark ? 'border-amber-500/30' : 'border-amber-200'}`}>
                                Beta
                            </span>
                        </Link>
                        <p className={`${theme.textSecondary} text-sm max-w-sm`}>
                            Create dynamic, personalized campaign images with our powerful visual editor. Share via unique links and let your audience generate custom graphics instantly.
                        </p>
                    </div>

                    {/* Product */}
                    <div>
                        <h4 className={`font-semibold ${theme.text} mb-4`}>Product</h4>
                        <ul className={`space-y-2 text-sm ${theme.textSecondary}`}>
                            <li><Link href="/features" className={`hover:${theme.text} transition-colors`}>Features</Link></li>
                            <li><Link href="/subscription" className={`hover:${theme.text} transition-colors`}>Pricing</Link></li>
                            <li><Link href="/builder" className={`hover:${theme.text} transition-colors`}>Builder</Link></li>
                            <li><Link href="/dashboard" className={`hover:${theme.text} transition-colors`}>Dashboard</Link></li>
                        </ul>
                    </div>

                    {/* Api */}
                    <div>
                        <h4 className={`font-semibold ${theme.text} mb-4`}>Api</h4>
                        <ul className={`space-y-2 text-sm ${theme.textSecondary}`}>
                            <li><Link href="/api-docs" className={`hover:${theme.text} transition-colors`}>API Documentation</Link></li>
                            <li><Link href="/dashboard/api" className={`hover:${theme.text} transition-colors`}>Manage API Keys</Link></li>
                        </ul>
                    </div>
                </div>

                {/* Bottom */}
                <div className={`pt-8 border-t ${theme.border} flex flex-col md:flex-row items-center justify-between gap-4`}>
                    <p className={`${theme.textMuted} text-sm`}>© 2025 Campaigo. All rights reserved.</p>
                    <div className={`flex items-center gap-6 text-sm ${theme.textMuted}`}>
                        <Link href="/privacy" className={`hover:${theme.text} transition-colors`}>Privacy Policy</Link>
                        <Link href="/terms" className={`hover:${theme.text} transition-colors`}>Terms of Service</Link>
                        <Link href="/contact" className={`hover:${theme.text} transition-colors`}>Contact</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
