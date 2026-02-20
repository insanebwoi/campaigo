"use client";

import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { MapPin, Phone, Send, Instagram, Github } from "lucide-react";

export default function ContactPage() {
    const { isDark, theme } = useTheme();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        subject: "",
        message: ""
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [id]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Construct WhatsApp message
        const text = `*New Contact Form Submission*%0A%0A*Name:* ${formData.firstName} ${formData.lastName}%0A*Subject:* ${formData.subject}%0A*Message:* ${formData.message}`;

        // Open WhatsApp URL
        window.open(`https://wa.me/919746222320?text=${text}`, '_blank');

        setIsSubmitting(false);
        setFormData({ firstName: "", lastName: "", subject: "", message: "" });
    };

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} flex flex-col transition-colors duration-300`}>
            <Header />

            <main className="flex-grow pt-32 pb-24 px-6 relative overflow-hidden">
                {/* Background elements */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
                    <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] ${theme.glow1} rounded-full blur-[150px]`}></div>
                    <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] ${theme.glow2} rounded-full blur-[120px]`}></div>
                </div>

                <div className="max-w-7xl mx-auto relative z-10 w-full">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold mb-6 tracking-tight">
                            Get in Touch
                        </h1>
                        <p className={`text-lg md:text-xl ${theme.textSecondary} leading-relaxed`}>
                            Have questions about Campaigo? Want to discuss enterprise pricing? Our team is here to help you power your campaigns.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-5 gap-12 max-w-5xl mx-auto">
                        {/* Contact Info */}
                        <div className="md:col-span-2 space-y-8">
                            <div className={`p-8 ${theme.card} border ${theme.border} rounded-2xl h-full backdrop-blur-sm`}>
                                <h3 className={`text-xl font-semibold mb-6 ${theme.text}`}>Contact Information</h3>

                                <div className="space-y-6">
                                    <div className="flex items-start gap-4">
                                        <div className={`mt-1 p-3 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-xl`}>
                                            <MapPin className={`w-5 h-5 ${theme.textSecondary}`} />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-medium ${theme.text} mb-1`}>Visit Us</p>
                                            <p className={`text-sm ${theme.text} font-medium mt-2`}>Thrissur<br />Kerala, India</p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4">
                                        <div className={`mt-1 p-3 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-xl`}>
                                            <Phone className={`w-5 h-5 ${theme.textSecondary}`} />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-medium ${theme.text} mb-1`}>Call / WhatsApp</p>
                                            <p className={`text-sm ${theme.textSecondary}`}>Available on WhatsApp and phone.</p>
                                            <a href="tel:+919746222320" className={`text-sm ${theme.text} font-medium mt-2 inline-block hover:opacity-80`}>+91 97462 22320</a>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4">
                                        <div className={`mt-1 p-3 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-xl`}>
                                            <Instagram className={`w-5 h-5 ${theme.textSecondary}`} />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-medium ${theme.text} mb-1`}>Instagram</p>
                                            <p className={`text-sm ${theme.textSecondary}`}>Follow for updates and edits.</p>
                                            <a href="https://instagram.com/insaneboy.edits" target="_blank" rel="noopener noreferrer" className={`text-sm ${theme.text} font-medium mt-2 inline-block hover:opacity-80`}>@insaneboy.edits</a>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4">
                                        <div className={`mt-1 p-3 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-xl`}>
                                            <Github className={`w-5 h-5 ${theme.textSecondary}`} />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-medium ${theme.text} mb-1`}>GitHub</p>
                                            <p className={`text-sm ${theme.textSecondary}`}>Check out my open source work.</p>
                                            <a href="https://github.com/insanebwoi" target="_blank" rel="noopener noreferrer" className={`text-sm ${theme.text} font-medium mt-2 inline-block hover:opacity-80`}>insanebwoi</a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Contact Form */}
                        <div className={`md:col-span-3 p-8 ${theme.card} border ${theme.border} rounded-2xl backdrop-blur-sm`}>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label htmlFor="firstName" className={`text-sm font-medium ${theme.text}`}>First Name</label>
                                        <input
                                            type="text"
                                            id="firstName"
                                            value={formData.firstName}
                                            onChange={handleInputChange}
                                            required
                                            className={`w-full px-4 py-3 rounded-xl border ${theme.border} bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${theme.text} placeholder:${theme.textMuted}`}
                                            placeholder="Your name here"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="lastName" className={`text-sm font-medium ${theme.text}`}>Last Name</label>
                                        <input
                                            type="text"
                                            id="lastName"
                                            value={formData.lastName}
                                            onChange={handleInputChange}
                                            required
                                            className={`w-full px-4 py-3 rounded-xl border ${theme.border} bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${theme.text} placeholder:${theme.textMuted}`}
                                            placeholder="Your name here"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="subject" className={`text-sm font-medium ${theme.text}`}>Subject</label>
                                    <input
                                        type="text"
                                        id="subject"
                                        value={formData.subject}
                                        onChange={handleInputChange}
                                        required
                                        className={`w-full px-4 py-3 rounded-xl border ${theme.border} bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${theme.text} placeholder:${theme.textMuted}`}
                                        placeholder="How can we help?"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="message" className={`text-sm font-medium ${theme.text}`}>Message</label>
                                    <textarea
                                        id="message"
                                        value={formData.message}
                                        onChange={handleInputChange}
                                        required
                                        rows={5}
                                        className={`w-full px-4 py-3 rounded-xl border ${theme.border} bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${theme.text} placeholder:${theme.textMuted} resize-none`}
                                        placeholder="Tell us a little more about your needs..."
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`w-full py-4 px-6 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${isSubmitting ? 'opacity-70 cursor-not-allowed ' + theme.buttonSecondary : theme.button + ' ' + theme.buttonHover
                                        }`}
                                >
                                    {isSubmitting ? (
                                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <>
                                            <Send className="w-5 h-5" />
                                            Send to WhatsApp
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
