"use client";

import React from "react";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { useTheme } from "@/context/ThemeContext";
import { Scale, CheckCircle, AlertCircle, FileText } from "lucide-react";

export default function TermsPage() {
    const { theme, isDark } = useTheme();

    return (
        <div className={`min-h-screen ${theme.bg} flex flex-col`}>
            <Header />

            <main className="flex-1 pt-32 pb-24 px-6 relative z-10">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-16">
                        <div className={`w-16 h-16 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6 border ${isDark ? 'border-amber-500/20' : 'border-amber-100'}`}>
                            <Scale className="w-8 h-8" />
                        </div>
                        <h1 className={`text-4xl font-bold ${theme.text} mb-4`}>Terms of Service</h1>
                        <p className={`${theme.textMuted} max-w-2xl mx-auto`}>
                            Please read these terms carefully before using Campaigo. By using our platform, you agree to comply with these guidelines.
                        </p>
                    </div>

                    <div className="space-y-12">
                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <CheckCircle className="w-5 h-5 text-amber-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Acceptance of Terms</h2>
                            </div>
                            <p className={`${theme.textSecondary} leading-relaxed`}>
                                By accessing or using the Campaigo website and services, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you may not access our services.
                            </p>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <FileText className="w-5 h-5 text-amber-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>User Conduct</h2>
                            </div>
                            <div className={`${theme.textSecondary} space-y-4 leading-relaxed`}>
                                <p>When using Campaigo, you agree not to:</p>
                                <ul className="list-disc pl-6 space-y-2">
                                    <li>Generate or share content that is illegal, harmful, or offensive.</li>
                                    <li>Impersonate any person or entity or misrepresent your affiliation.</li>
                                    <li>Attempt to gain unauthorized access to our systems or user data.</li>
                                    <li>Use the platform for any automated bulk image generation without authorization.</li>
                                </ul>
                            </div>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <AlertCircle className="w-5 h-5 text-amber-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Intellectual Property</h2>
                            </div>
                            <div className={`${theme.textSecondary} space-y-4 leading-relaxed`}>
                                <p>
                                    You retain ownership of the content you create on Campaigo. However, by using our platform, you grant us a license to host and display your content to fulfill your requests (such as sharing links).
                                </p>
                                <p>
                                    Campaigo&apos;s interface, branding, and underlying technology are the exclusive property of Techno Talim and its licensors.
                                </p>
                            </div>
                        </section>

                        <section>
                            <div className="flex items-center gap-3 mb-4">
                                <Scale className="w-5 h-5 text-amber-500" />
                                <h2 className={`text-2xl font-bold ${theme.text}`}>Limitation of Liability</h2>
                            </div>
                            <p className={`${theme.textSecondary} leading-relaxed`}>
                                Campaigo is provided &quot;as is&quot; without any warranties. We are not liable for any damages arising from your use of the platform, including lost data or service interruptions.
                            </p>
                        </section>

                        <div className={`mt-16 p-8 rounded-3xl border ${theme.border} ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                            <h3 className={`text-lg font-bold ${theme.text} mb-2`}>Updates to Terms</h3>
                            <p className={`${theme.textSecondary}`}>
                                We may update these terms from time to time. Your continued use of the platform after changes are posted constitutes acceptance of the new terms.
                            </p>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
