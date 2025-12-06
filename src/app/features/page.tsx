import Link from "next/link";
import { Sparkles, Zap, Image, Share2, Palette, Layers, Users, Clock, Shield, ArrowRight } from "lucide-react";

export default function FeaturesPage() {
    const mainFeatures = [
        {
            icon: Palette,
            title: "Drag & Drop Builder",
            description: "Intuitive canvas editor with powerful tools. Add text, images, shapes, and more with simple drag and drop interactions.",
            color: "bg-blue-100 text-blue-600"
        },
        {
            icon: Layers,
            title: "Premium Templates",
            description: "Access hundreds of professionally designed templates. Start with stunning designs ready for your content.",
            color: "bg-purple-100 text-purple-600"
        },
        {
            icon: Share2,
            title: "Instant Sharing",
            description: "Generate unique public links for every campaign. Share with your audience instantly on any platform.",
            color: "bg-amber-100 text-amber-600"
        },
        {
            icon: Image,
            title: "Dynamic Fields",
            description: "Create reusable templates with dynamic text, numbers, and image fields. Let users personalize their own versions.",
            color: "bg-emerald-100 text-emerald-600"
        },
        {
            icon: Zap,
            title: "High-Quality Export",
            description: "Export your campaigns in high resolution. Perfect for print, social media, and digital advertising.",
            color: "bg-rose-100 text-rose-600"
        },
        {
            icon: Users,
            title: "Team Collaboration",
            description: "Work together with your team. Share campaigns, templates, and collaborate in real-time.",
            color: "bg-indigo-100 text-indigo-600"
        },
    ];

    const additionalFeatures = [
        { icon: Clock, text: "Save hours of design time" },
        { icon: Shield, text: "Secure cloud storage" },
        { icon: Sparkles, text: "AI-powered suggestions" },
        { icon: Layers, text: "Version history" },
    ];

    return (
        <div className="min-h-screen bg-[#FAFBFC]">
            {/* Navigation */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-[#1A1D26] rounded-lg flex items-center justify-center">
                                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                                </svg>
                            </div>
                            <span className="text-xl font-bold text-[#1A1D26]">Campaigo</span>
                        </Link>

                        <div className="hidden md:flex items-center gap-1">
                            <Link href="/features" className="nav-pill active">Features</Link>
                            <Link href="/#templates" className="nav-pill">Templates</Link>
                            <Link href="/subscription" className="nav-pill">Pricing</Link>
                        </div>

                        <div className="flex items-center gap-3">
                            <Link href="/auth/login" className="text-[#6B7280] hover:text-[#1A1D26] font-medium transition-colors">
                                Log in
                            </Link>
                            <Link href="/auth/signup" className="btn-primary text-sm">
                                Sign up
                            </Link>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="relative overflow-hidden">
                <div className="absolute top-20 left-20 w-72 h-72 bg-gradient-to-br from-amber-100 to-yellow-50 rounded-full blur-3xl opacity-60"></div>
                <div className="absolute top-40 right-20 w-96 h-96 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full blur-3xl opacity-40"></div>

                <div className="max-w-7xl mx-auto px-6 pt-20 pb-16 relative">
                    <div className="text-center max-w-3xl mx-auto">
                        <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                            <Sparkles className="w-4 h-4" />
                            Powerful Features
                        </div>
                        <h1 className="text-5xl md:text-6xl font-extrabold text-[#1A1D26] mb-6 tracking-tight leading-tight">
                            Everything You Need to Create
                        </h1>
                        <p className="text-lg text-[#6B7280] max-w-2xl mx-auto leading-relaxed">
                            Professional campaign creation tools that help you design stunning visuals without any design experience. From templates to sharing, we've got you covered.
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Features Grid */}
            <section className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {mainFeatures.map((feature, index) => (
                            <div
                                key={index}
                                className="group bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-xl hover:border-gray-200 transition-all duration-300"
                            >
                                <div className={`w-14 h-14 ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                                    <feature.icon className="w-7 h-7" />
                                </div>
                                <h3 className="text-xl font-bold text-[#1A1D26] mb-3">{feature.title}</h3>
                                <p className="text-[#6B7280] leading-relaxed">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-24 bg-[#FAFBFC]">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-[#1A1D26] mb-4">How It Works</h2>
                        <p className="text-[#6B7280] max-w-xl mx-auto">Create professional campaigns in just three simple steps</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { step: "01", title: "Choose a Template", description: "Browse our library of professionally designed templates or upload your own base image." },
                            { step: "02", title: "Customize Your Design", description: "Add text, images, and dynamic fields using our intuitive drag-and-drop builder." },
                            { step: "03", title: "Share & Download", description: "Generate a public link to share or download your campaign in high resolution." },
                        ].map((item, index) => (
                            <div key={index} className="relative">
                                <div className="bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-lg transition-shadow">
                                    <span className="text-6xl font-bold text-gray-100">{item.step}</span>
                                    <h3 className="text-xl font-bold text-[#1A1D26] mt-4 mb-3">{item.title}</h3>
                                    <p className="text-[#6B7280]">{item.description}</p>
                                </div>
                                {index < 2 && (
                                    <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                                        <ArrowRight className="w-8 h-8 text-gray-300" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Additional Features */}
            <section className="py-24 bg-[#1A1D26]">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">And So Much More</h2>
                        <p className="text-gray-400 max-w-xl mx-auto">Packed with features to make your workflow seamless</p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {additionalFeatures.map((feature, index) => (
                            <div key={index} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:bg-white/10 transition-colors">
                                <div className="w-12 h-12 bg-amber-400/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                                    <feature.icon className="w-6 h-6 text-amber-400" />
                                </div>
                                <p className="text-white font-medium">{feature.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24 bg-white">
                <div className="max-w-4xl mx-auto px-6 text-center">
                    <h2 className="text-3xl md:text-4xl font-bold text-[#1A1D26] mb-6">Ready to Start Creating?</h2>
                    <p className="text-[#6B7280] mb-10 text-lg max-w-2xl mx-auto">
                        Join thousands of creators who use Campaigo to create stunning campaign visuals. Get started for free today.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/auth/signup" className="bg-[#1A1D26] text-white px-8 py-4 rounded-xl font-semibold hover:bg-[#2A2D36] transition-all shadow-lg hover:shadow-xl flex items-center gap-2">
                            Get Started Free
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link href="/subscription" className="text-[#6B7280] hover:text-[#1A1D26] font-medium transition-colors">
                            View Pricing →
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-[#FAFBFC] py-12 border-t border-gray-100">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-[#1A1D26] rounded-lg flex items-center justify-center">
                                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                                </svg>
                            </div>
                            <span className="text-lg font-bold text-[#1A1D26]">Campaigo</span>
                        </div>
                        <p className="text-[#6B7280] text-sm">© 2025 Campaigo. All rights reserved.</p>
                        <div className="flex items-center gap-6 text-sm text-[#6B7280]">
                            <Link href="/features" className="hover:text-[#1A1D26] transition-colors">Features</Link>
                            <Link href="/subscription" className="hover:text-[#1A1D26] transition-colors">Pricing</Link>
                            <span className="hover:text-[#1A1D26] cursor-pointer transition-colors">Contact</span>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
