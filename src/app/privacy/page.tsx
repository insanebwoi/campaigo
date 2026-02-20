"use client";

import React from "react";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { useTheme } from "@/context/ThemeContext";
import { Shield, Lock, Eye, FileText } from "lucide-react";

export default function PrivacyPage() {
    const { theme, isDark } = useTheme();

    return (
        <div className={`min-h-screen ${theme.bg} flex flex-col`}>
            <Header />

            <main className="flex-1 pt-32 pb-24 px-6 relative z-10">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-16">
                        <div className={`w-16 h-16 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 border ${isDark ? 'border-blue-500/20' : 'border-blue-100'}`}>
                            <Shield className="w-8 h-8" />
                        </div>
                        <h1 className={`text-4xl font-bold ${theme.text} mb-4`}>Privacy Policy</h1>
                        <p className={`${theme.textMuted} max-w-2xl mx-auto`}>
                            At Campaigo, we take your privacy seriously. This policy outlines how we handle your data and ensure your information remains secure.
                        </p>
                    </div>

                    <div className="space-y-12">
                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Eye className="w-5 h-5 text-blue-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Information We Collect</h2>
                            </div>
                            <div className={`${theme.textSecondary} space-y-4 leading-relaxed`}>
                                <p>We collect information that you provide directly to us when you create an account, use our builder, or contact us for support. This may include:</p>
                                <ul className="list-disc pl-6 space-y-2">
                                    <li>Account information (name, email address, profile picture)</li>
                                    <li>Campaign data (images, text elements, and templates you create)</li>
                                    <li>Usage information (how you interact with our platform)</li>
                                </ul>
                            </div>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Lock className="w-5 h-5 text-blue-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>How We Use Your Data</h2>
                            </div>
                            <div className={`${theme.textSecondary} space-y-4 leading-relaxed`}>
                                <p>Campaigo uses your information to provide and improve our services, including:</p>
                                <ul className="list-disc pl-6 space-y-2">
                                    <li>Facilitating the creation and sharing of campaign images</li>
                                    <li>Personalizing your experience on our platform</li>
                                    <li>Sending technical notices and support messages</li>
                                    <li>Processing transactions and sending related information</li>
                                </ul>
                            </div>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Shield className="w-5 h-5 text-blue-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Data Security</h2>
                            </div>
                            <p className={`${theme.textSecondary} leading-relaxed`}>
                                We implement a variety of security measures to maintain the safety of your personal information. Your data is stored on secure servers (Firebase) and sensitive information is encrypted. However, no method of transmission over the internet is 100% secure, so we cannot guarantee absolute security.
                            </p>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <FileText className="w-5 h-5 text-blue-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Third-Party Services</h2>
                            </div>
                            <p className={`${theme.textSecondary} leading-relaxed`}>
                                We use third-party services like Firebase (Google) for database and authentication. These services have their own privacy policies regarding how they handle data. We do not sell your personal information to third parties.
                            </p>
                        </section>

                        <div className={`mt-16 p-8 rounded-3xl border ${theme.border} ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                            <h3 className={`text-lg font-bold ${theme.text} mb-2`}>Questions?</h3>
                            <p className={`${theme.textSecondary} mb-4`}>
                                If you have any questions about this Privacy Policy, please contact us.
                            </p>
                            <a
                                href="/contact"
                                className="inline-flex items-center text-blue-500 font-semibold hover:underline"
                            >
                                Contact Support →
                            </a>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
