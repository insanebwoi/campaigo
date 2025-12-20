"use client";

import Link from "next/link";
import { useTheme } from "@/context/ThemeContext";
import Header from "@/components/common/Header";
import { Sparkles, Zap, Image, Share2, Palette, Layers, Users, Clock, Shield, ArrowRight } from "lucide-react";

export default function FeaturesPage() {
    const { isDark, theme } = useTheme();

    const mainFeatures = [
        {
            icon: Palette,
            title: "Drag & Drop Builder",
            description: "Intuitive canvas editor with powerful tools. Add text, images, shapes, and more with simple drag and drop interactions.",
        },
        {
            icon: Layers,
            title: "Premium Templates",
            description: "Access hundreds of professionally designed templates. Start with stunning designs ready for your content.",
        },
        {
            icon: Share2,
            title: "Instant Sharing",
            description: "Generate unique public links for every campaign. Share with your audience instantly on any platform.",
        },
        {
            icon: Image,
            title: "Dynamic Fields",
            description: "Create reusable templates with dynamic text, numbers, and image fields. Let users personalize their own versions.",
        },
        {
            icon: Zap,
            title: "High-Quality Export",
            description: "Export your campaigns in high resolution. Perfect for print, social media, and digital advertising.",
        },
        {
            icon: Users,
            title: "Team Collaboration",
            description: "Work together with your team. Share campaigns, templates, and collaborate in real-time.",
        },
    ];

    const additionalFeatures = [
        { icon: Clock, text: "Save hours of design time" },
        { icon: Shield, text: "Secure cloud storage" },
        { icon: Sparkles, text: "AI-powered suggestions" },
        { icon: Layers, text: "Version history" },
    ];

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
                <div className={`absolute top-20 left-20 w-72 h-72 ${isDark ? "bg-purple-500/10" : "bg-purple-500/5"} rounded-full blur-3xl`}></div>
                <div className={`absolute top-40 right-20 w-96 h-96 ${isDark ? "bg-blue-500/10" : "bg-blue-500/5"} rounded-full blur-3xl`}></div>
            </div>

            <Header />

            {/* Hero Section */}
            <section className="relative pt-32 pb-16 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-3xl mx-auto">
                        <div className={`inline-flex items-center gap-2 ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'} px-4 py-2 rounded-full text-sm font-medium mb-6`}>
                            <Sparkles className="w-4 h-4" />
                            Powerful Features
                        </div>
                        <h1 className={`text-5xl md:text-6xl font-bold ${theme.text} mb-6 tracking-tight leading-tight`}>
                            Everything You Need to Create
                        </h1>
                        <p className={`text-lg ${theme.textSecondary} max-w-2xl mx-auto leading-relaxed`}>
                            Professional campaign creation tools that help you design stunning visuals without any design experience. From templates to sharing, we've got you covered.
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Features Grid */}
            <section className="relative py-20 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {mainFeatures.map((feature, index) => (
                            <div
                                key={index}
                                className={`group ${theme.cardSolid} rounded-2xl border ${theme.border} p-8 transition-all duration-300 hover:scale-[1.02]`}
                            >
                                <div className={`w-14 h-14 ${isDark ? 'bg-white/10' : 'bg-gray-100'} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                    <feature.icon className={`w-7 h-7 ${isDark ? 'text-white' : 'text-gray-900'}`} />
                                </div>
                                <h3 className={`text-xl font-bold ${theme.text} mb-3`}>{feature.title}</h3>
                                <p className={`${theme.textSecondary} leading-relaxed`}>{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="relative py-24 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className={`text-3xl md:text-4xl font-bold ${theme.text} mb-4`}>How It Works</h2>
                        <p className={`${theme.textSecondary} max-w-xl mx-auto`}>Create professional campaigns in just three simple steps</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { step: "01", title: "Choose a Template", description: "Browse our library of professionally designed templates or upload your own base image." },
                            { step: "02", title: "Customize Your Design", description: "Add text, images, and dynamic fields using our intuitive drag-and-drop builder." },
                            { step: "03", title: "Share & Download", description: "Generate a public link to share or download your campaign in high resolution." },
                        ].map((item, index) => (
                            <div key={index} className="relative">
                                <div className={`${theme.cardSolid} rounded-2xl border ${theme.border} p-8 hover:scale-[1.02] transition-transform`}>
                                    <span className={`text-6xl font-bold ${isDark ? 'text-white/10' : 'text-gray-100'}`}>{item.step}</span>
                                    <h3 className={`text-xl font-bold ${theme.text} mt-4 mb-3`}>{item.title}</h3>
                                    <p className={theme.textSecondary}>{item.description}</p>
                                </div>
                                {index < 2 && (
                                    <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                                        <ArrowRight className={`w-8 h-8 ${theme.textMuted}`} />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Additional Features */}
            <section className={`py-24 px-6 ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'}`}>
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className={`text-3xl md:text-4xl font-bold ${theme.text} mb-4`}>And So Much More</h2>
                        <p className={`${theme.textSecondary} max-w-xl mx-auto`}>Packed with features to make your workflow seamless</p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {additionalFeatures.map((feature, index) => (
                            <div key={index} className={`${theme.cardSolid} border ${theme.border} rounded-2xl p-6 text-center ${theme.cardHover} transition-colors`}>
                                <div className={`w-12 h-12 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} rounded-xl flex items-center justify-center mx-auto mb-4`}>
                                    <feature.icon className="w-6 h-6 text-amber-500" />
                                </div>
                                <p className={`font-medium ${theme.text}`}>{feature.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24 px-6">
                <div className="max-w-4xl mx-auto text-center">
                    <h2 className={`text-3xl md:text-4xl font-bold ${theme.text} mb-6`}>Ready to Start Creating?</h2>
                    <p className={`${theme.textSecondary} mb-10 text-lg max-w-2xl mx-auto`}>
                        Join thousands of creators who use Campaigo to create stunning campaign visuals. Get started for free today.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/auth/signup" className={`${theme.button} ${theme.buttonHover} px-8 py-4 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl flex items-center gap-2`}>
                            Get Started Free
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link href="/subscription" className={`${theme.textSecondary} hover:${theme.text} font-medium transition-colors`}>
                            View Pricing →
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className={`py-12 px-6 border-t ${theme.border}`}>
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 ${isDark ? 'bg-white' : 'bg-gray-900'} rounded-lg flex items-center justify-center`}>
                                <Layers className={`w-4 h-4 ${isDark ? 'text-gray-900' : 'text-white'}`} />
                            </div>
                            <span className={`text-base font-semibold ${theme.text}`}>Campaigo</span>
                        </div>
                        <p className={`${theme.textMuted} text-sm`}>© 2025 Campaigo. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
