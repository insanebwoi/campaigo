"use client";

import Link from "next/link";
import NextImage from "next/image";
import { useState, useEffect, useRef } from "react";
import {
  Link2,
  Crop,
  Zap,
  Target,
  Download,
  Award,
  Share2,
  CreditCard,
  Mail,
  Gift,
  UserCircle,
  ArrowRight,
  Code2,
  Star,
  Sparkles,
  Palette,
  Moon,
  Sun,
  Timer,
  MousePointerClick,
  Shapes,
  Puzzle,
  LayoutGrid,
  Globe,
  Layers,
  CheckCircle2,
  Image
} from "lucide-react";

// Custom hook for scroll reveal animations
function useScrollReveal() {
  useEffect(() => {
    const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    revealElements.forEach((el) => observer.observe(el));
    return () => revealElements.forEach((el) => observer.unobserve(el));
  }, []);
}

export default function Home() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [isDark, setIsDark] = useState(true);

  // Initialize scroll reveal
  useScrollReveal();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const stats = [
    { label: "Lightning Fast", desc: "Generate images in seconds", icon: Timer, color: "text-amber-500" },
    { label: "Easy Builder", desc: "Intuitive drag & drop", icon: MousePointerClick, color: "text-blue-500" },
    { label: "Unlimited Shapes", desc: "Creative freedom", icon: Shapes, color: "text-purple-500" },
    { label: "API Ready", desc: "Developer friendly", icon: Puzzle, color: "text-emerald-500" },
  ];

  const features = [
    {
      icon: Palette,
      title: "Visual Canvas Editor",
      description: "Drag, drop, resize, and customize elements with our intuitive Fabric.js-powered editor.",
    },
    {
      icon: Link2,
      title: "Shareable Links",
      description: "Generate unique public links for each campaign. Users fill forms and get personalized images instantly.",
    },
    {
      icon: Crop,
      title: "Smart Image Cropping",
      description: "Circle, star, rounded corners - crop images in any shape with pixel-perfect precision.",
    },
    {
      icon: Zap,
      title: "API Integration",
      description: "RESTful API for programmatic access. Generate images at scale from your apps.",
    },
    {
      icon: Target,
      title: "Dynamic Fields",
      description: "Define text, number, and image placeholders that users can customize.",
    },
    {
      icon: Download,
      title: "Instant Export",
      description: "Download high-quality PNG images or share directly to social media.",
    },
  ];

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Marketing Director",
      company: "TechFlow Inc.",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
      quote: "Campaigo transformed our social media workflow. We create personalized campaign images in seconds now.",
    },
    {
      name: "Marcus Johnson",
      role: "Founder & CEO",
      company: "CreativeHub",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      quote: "The API integration is fantastic. We've automated our entire certificate generation process.",
    },
    {
      name: "Emily Rodriguez",
      role: "Social Media Manager",
      company: "BrandX Agency",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
      quote: "Best campaign tool I've used. The drag-and-drop builder is incredibly intuitive.",
    },
  ];

  const useCases = [
    { icon: Award, title: "Certificates", desc: "Generate personalized certificates" },
    { icon: Share2, title: "Social Media", desc: "Create shareable graphics" },
    { icon: CreditCard, title: "Event Badges", desc: "Design event credentials" },
    { icon: Mail, title: "Email Graphics", desc: "Personalized email headers" },
    { icon: Gift, title: "Promotions", desc: "Custom promo materials" },
    { icon: UserCircle, title: "ID Cards", desc: "Digital ID cards" },
  ];

  const trustedBy = ["TechFlow", "CreativeHub", "BrandX", "DesignCo", "MediaPro"];

  // Theme colors
  const theme = {
    bg: isDark ? "bg-[#0A0A0B]" : "bg-white",
    bgSecondary: isDark ? "bg-[#111113]" : "bg-gray-50",
    bgTertiary: isDark ? "bg-[#0D0D0F]" : "bg-gray-100",
    text: isDark ? "text-white" : "text-gray-900",
    textSecondary: isDark ? "text-gray-400" : "text-gray-600",
    textMuted: isDark ? "text-gray-500" : "text-gray-500",
    border: isDark ? "border-white/5" : "border-gray-200",
    borderHover: isDark ? "border-white/10" : "border-gray-300",
    card: isDark ? "bg-white/[0.02]" : "bg-white",
    cardHover: isDark ? "bg-white/[0.04]" : "bg-gray-50",
    nav: isDark ? "bg-[#0A0A0B]/95" : "bg-white/95",
    logoBox: isDark ? "bg-white" : "bg-gray-900",
    logoIcon: isDark ? "text-[#0A0A0B]" : "text-white",
    button: isDark ? "bg-white text-[#0A0A0B]" : "bg-gray-900 text-white",
    buttonHover: isDark ? "hover:bg-gray-100" : "hover:bg-gray-800",
    buttonSecondary: isDark ? "bg-white/5 border-white/10" : "bg-gray-100 border-gray-200",
    grid: isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]",
    glow1: isDark ? "bg-purple-500/10" : "bg-purple-500/5",
    glow2: isDark ? "bg-blue-500/10" : "bg-blue-500/5",
  };

  return (
    <div className={`min-h-screen ${theme.bg} ${theme.text} overflow-hidden transition-colors duration-300`}>
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className={`absolute inset-0 ${theme.grid} bg-[size:60px_60px]`}></div>
        <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] ${theme.glow1} rounded-full blur-[150px]`}></div>
        <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] ${theme.glow2} rounded-full blur-[120px]`}></div>
      </div>

      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? `${theme.nav} backdrop-blur-xl border-b ${theme.border}` : ""}`}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center group">
              <NextImage
                src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                alt="Campaigo"
                width={140}
                height={40}
                className="h-8 w-auto group-hover:opacity-80 transition-opacity"
                priority
              />
            </Link>

            {/* Nav Links */}
            <div className="hidden md:flex items-center gap-1">
              {[
                { href: "/features", label: "Features" },
                { href: "/api-docs", label: "Developers" },
                { href: "/subscription", label: "Pricing" },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 ${theme.textSecondary} hover:${theme.text} rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm font-medium`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Theme Toggle & Auth */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsDark(!isDark)}
                className={`p-2.5 rounded-lg ${theme.buttonSecondary} border transition-colors`}
                aria-label="Toggle theme"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <Link href="/auth/login" className={`${theme.textSecondary} hover:${theme.text} font-medium transition-colors text-sm`}>
                Sign in
              </Link>
              <Link href="/auth/signup" className={`px-5 py-2.5 ${theme.button} ${theme.buttonHover} rounded-lg font-medium transition-all text-sm`}>
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto mb-20">
            {/* Badge */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 ${theme.card} border ${theme.border} rounded-full text-sm mb-8`}>
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className={theme.textSecondary}>Launch Week: New API Features Available</span>
            </div>

            {/* Hero Title */}
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-semibold mb-8 leading-[1.1] tracking-tight">
              <span className={theme.text}>Dynamic Image</span>
              <br />
              <span className={theme.text}>Generation Platform</span>
            </h1>

            {/* Subtitle */}
            <p className={`text-lg md:text-xl ${theme.textSecondary} mb-12 max-w-2xl mx-auto leading-relaxed`}>
              Create customizable image templates, share via unique links, and let users generate personalized visuals. Start building your campaigns today.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link href="/builder" className={`group px-8 py-4 ${theme.button} ${theme.buttonHover} rounded-xl font-semibold text-base transition-all flex items-center gap-2`}>
                Start Building
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/api-docs" className={`px-8 py-4 ${theme.buttonSecondary} border rounded-xl font-medium text-base hover:opacity-80 transition-all flex items-center gap-2`}>
                <Code2 className="w-4 h-4" />
                View API
              </Link>
            </div>

            {/* Trusted By */}
            <div className="flex flex-col items-center gap-4">
              <p className={`text-xs ${theme.textMuted} uppercase tracking-wider`}>Trusted by industry leaders</p>
              <div className="flex items-center gap-8">
                {trustedBy.map((company, i) => (
                  <span key={i} className={`${theme.textMuted} font-medium text-sm`}>{company}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto mb-20">
            {stats.map((stat, i) => (
              <div key={i} className={`reveal delay-${(i + 1) * 100} text-center p-6 ${theme.card} border ${theme.border} rounded-2xl hover:scale-105 transition-transform duration-300`}>
                <div className={`w-12 h-12 mx-auto mb-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className={`font-semibold ${theme.text} mb-1`}>{stat.label}</div>
                <div className={`text-sm ${theme.textMuted}`}>{stat.desc}</div>
              </div>
            ))}
          </div>

          {/* Hero Image/Preview */}
          <div className="relative max-w-5xl mx-auto">
            <div className={`absolute inset-0 ${isDark ? "bg-gradient-to-r from-purple-500/10 to-blue-500/10" : "bg-gradient-to-r from-purple-500/5 to-blue-500/5"} rounded-3xl blur-3xl`}></div>
            <div className={`relative ${theme.bgSecondary} rounded-2xl border ${theme.border} overflow-hidden shadow-2xl`}>
              <div className={`flex items-center gap-2 px-4 py-3 border-b ${theme.border} ${theme.bg}`}>
                <div className="flex gap-1.5">
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                </div>
                <div className={`flex-1 text-center text-xs ${theme.textMuted} font-medium`}>Campaign Builder</div>
              </div>
              <div className={`aspect-[16/9] ${theme.bgTertiary} flex items-center justify-center p-8`}>
                <div className="grid grid-cols-4 gap-4 w-full max-w-4xl">
                  {/* Sidebar */}
                  <div className={`${theme.bgSecondary} rounded-xl p-4 border ${theme.border}`}>
                    <div className={`text-xs ${theme.textMuted} font-medium mb-4`}>Elements</div>
                    <div className="space-y-2">
                      {[{ icon: LayoutGrid, label: "Template" }, { icon: Target, label: "Text Field" }, { icon: Image, label: "Image" }, { icon: Globe, label: "Publish" }].map((item, i) => (
                        <div key={i} className={`flex items-center gap-2 p-2 rounded-lg hover:${theme.cardHover} cursor-pointer transition-colors`}>
                          <item.icon className={`w-4 h-4 ${theme.textMuted}`} />
                          <span className={`text-xs ${theme.textSecondary}`}>{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Canvas */}
                  <div className={`col-span-3 ${theme.bg} rounded-xl border ${theme.border} aspect-[4/3] flex items-center justify-center`}>
                    <div className="text-center space-y-4">
                      <div className={`w-16 h-16 ${theme.card} border ${theme.border} rounded-2xl mx-auto flex items-center justify-center`}>
                        <Layers className={`w-7 h-7 ${theme.textMuted}`} />
                      </div>
                      <div>
                        <div className={`text-sm font-medium ${theme.text} mb-1`}>Campaign Canvas</div>
                        <div className={`text-xs ${theme.textMuted}`}>Drag elements to design</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20 reveal">
            <p className={`text-sm ${theme.textMuted} uppercase tracking-wider mb-4`}>Platform Features</p>
            <h2 className={`text-4xl md:text-5xl font-semibold mb-6 ${theme.text}`}>
              Everything you need to create
            </h2>
            <p className={`text-lg ${theme.textSecondary} max-w-2xl mx-auto`}>
              Professional-grade tools designed for enterprises and developers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, i) => (
              <div
                key={i}
                className={`reveal delay-${(i % 3 + 1) * 100} group p-8 ${theme.card} border ${theme.border} rounded-2xl hover:${theme.cardHover} hover:${theme.borderHover} transition-all hover:scale-[1.02]`}
              >
                <div className={`w-12 h-12 ${isDark ? 'bg-white/10' : 'bg-gray-100'} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-6 h-6 ${isDark ? 'text-white' : 'text-gray-900'}`} />
                </div>
                <h3 className={`text-lg font-semibold ${theme.text} mb-2`}>{feature.title}</h3>
                <p className={`${theme.textSecondary} text-sm leading-relaxed`}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section id="use-cases" className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 reveal">
            <p className={`text-sm ${theme.textMuted} uppercase tracking-wider mb-4`}>Use Cases</p>
            <h2 className={`text-4xl md:text-5xl font-semibold mb-6 ${theme.text}`}>
              Built for every industry
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {useCases.map((useCase, i) => (
              <div key={i} className={`group p-6 ${theme.card} border ${theme.border} rounded-2xl text-center hover:${theme.cardHover} hover:${theme.borderHover} transition-all cursor-pointer`}>
                <div className={`w-10 h-10 ${theme.card} border ${theme.border} rounded-xl mx-auto mb-4 flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <useCase.icon className={`w-5 h-5 ${theme.textSecondary}`} />
                </div>
                <h3 className={`font-medium ${theme.text} text-sm mb-1`}>{useCase.title}</h3>
                <p className={`text-xs ${theme.textMuted}`}>{useCase.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-32 px-6 relative">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className={`text-sm ${theme.textMuted} uppercase tracking-wider mb-4`}>Testimonials</p>
            <h2 className={`text-4xl md:text-5xl font-semibold ${theme.text}`}>
              Trusted by teams worldwide
            </h2>
          </div>

          <div className="relative min-h-[300px]">
            {testimonials.map((testimonial, i) => (
              <div
                key={i}
                className={`transition-all duration-500 ${i === activeTestimonial ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 absolute inset-0 pointer-events-none"
                  }`}
              >
                <div className={`${theme.card} border ${theme.border} rounded-2xl p-10 text-center`}>
                  <img
                    src={testimonial.image}
                    alt={testimonial.name}
                    className={`w-16 h-16 rounded-full mx-auto mb-6 border-2 ${theme.border}`}
                  />
                  <p className={`text-xl md:text-2xl ${theme.text} mb-8 leading-relaxed font-light`}>"{testimonial.quote}"</p>
                  <div>
                    <p className={`font-medium ${theme.text}`}>{testimonial.name}</p>
                    <p className={`${theme.textMuted} text-sm`}>{testimonial.role}, {testimonial.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Dots */}
          <div className="flex justify-center gap-2 mt-8">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveTestimonial(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === activeTestimonial ? `${isDark ? "bg-white" : "bg-gray-900"} w-6` : `${isDark ? "bg-white/20" : "bg-gray-300"}`
                  }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* API Section */}
      <section className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <p className={`text-sm ${theme.textMuted} uppercase tracking-wider mb-4`}>For Developers</p>
              <h2 className={`text-4xl md:text-5xl font-semibold mb-6 ${theme.text}`}>
                Powerful REST API
              </h2>
              <p className={`text-lg ${theme.textSecondary} mb-8 leading-relaxed`}>
                Integrate image generation into your applications. Create campaigns programmatically and generate images at scale.
              </p>
              <ul className="space-y-4 mb-8">
                {["RESTful endpoints", "API key authentication", "Webhook support", "Rate limiting included"].map((item, i) => (
                  <li key={i} className={`flex items-center gap-3 ${theme.textSecondary}`}>
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="flex gap-4">
                <Link href="/api-docs" className={`px-6 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition-all`}>
                  Read Documentation
                </Link>
              </div>
            </div>
            <div className={`${theme.bgSecondary} rounded-2xl border ${theme.border} overflow-hidden`}>
              <div className={`flex items-center gap-2 px-4 py-3 border-b ${theme.border} ${theme.bg}`}>
                <div className="flex gap-1.5">
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                  <div className={`w-3 h-3 rounded-full ${isDark ? "bg-white/10" : "bg-gray-300"}`}></div>
                </div>
                <div className={`text-xs ${theme.textMuted} font-medium ml-2`}>Terminal</div>
              </div>
              <pre className={`p-6 text-sm ${theme.textSecondary} font-mono overflow-x-auto`}>
                {`curl -X POST /api/campaigns/{id}/generate \\
  -H "x-api-key: cpg_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "fields": {
      "name": "John Doe",
      "photo": "https://..."
    }
  }'`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 relative">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className={`text-4xl md:text-5xl font-semibold mb-6 ${theme.text}`}>
            Ready to get started?
          </h2>
          <p className={`text-lg ${theme.textSecondary} mb-12 max-w-xl mx-auto`}>
            Join thousands of teams creating dynamic campaign images with Campaigo.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth/signup" className={`group px-8 py-4 ${theme.button} ${theme.buttonHover} rounded-xl font-semibold text-base transition-all flex items-center gap-2`}>
              Start for Free
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/subscription" className={`px-8 py-4 ${theme.textSecondary} hover:${theme.text} font-medium transition-colors`}>
              View pricing →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`py-12 px-6 border-t ${theme.border}`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Logo & Description */}
            <div className="md:col-span-2">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <NextImage
                  src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                  alt="Campaigo"
                  width={140}
                  height={40}
                  className="h-8 w-auto"
                />
              </Link>
              <p className={`${theme.textSecondary} text-sm max-w-sm`}>
                Create dynamic, personalized campaign images with our powerful visual editor.
              </p>
            </div>

            {/* Product */}
            <div>
              <h4 className={`font-semibold ${theme.text} mb-4`}>Product</h4>
              <ul className={`space-y-2 text-sm ${theme.textSecondary}`}>
                <li><Link href="/features" className={`hover:${theme.text} transition-colors`}>Features</Link></li>
                <li><Link href="/subscription" className={`hover:${theme.text} transition-colors`}>Pricing</Link></li>
                <li><Link href="/builder" className={`hover:${theme.text} transition-colors`}>Builder</Link></li>
              </ul>
            </div>

            {/* Developers */}
            <div>
              <h4 className={`font-semibold ${theme.text} mb-4`}>Developers</h4>
              <ul className={`space-y-2 text-sm ${theme.textSecondary}`}>
                <li><Link href="/api-docs" className={`hover:${theme.text} transition-colors`}>API Docs</Link></li>
                <li><Link href="/dashboard/api" className={`hover:${theme.text} transition-colors`}>Manage API</Link></li>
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
    </div>
  );
}
