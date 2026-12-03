"use client";

import { X } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { ReactNode, useEffect } from "react";

interface StandardModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    maxWidth?: string; // Default: 65vw
    maxHeight?: string; // Default: 70vh
}

// Callers pass Tailwind names like "max-w-lg"; inside min() those are invalid CSS and were
// silently dropped, so modals stretched to full width.
const TAILWIND_MAX_W: Record<string, string> = {
    'max-w-sm': '24rem', 'max-w-md': '28rem', 'max-w-lg': '32rem', 'max-w-xl': '36rem',
    'max-w-2xl': '42rem', 'max-w-3xl': '48rem', 'max-w-4xl': '56rem', 'max-w-5xl': '64rem',
    'max-w-6xl': '72rem', 'max-w-7xl': '80rem',
};
const toCssLength = (value: string) => TAILWIND_MAX_W[value] ?? value;

export default function StandardModal({
    isOpen,
    onClose,
    title,
    children,
    maxWidth = "65vw",
    maxHeight = "70vh",
}: StandardModalProps) {
    const { theme, isDark } = useTheme();

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    // Close on Escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                onClose();
            }
        };
        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className={`relative w-full ${theme.cardSolid} rounded-2xl shadow-2xl border ${theme.border} flex flex-col`}
                style={{
                    maxWidth: `min(${toCssLength(maxWidth)}, calc(100vw - 2rem))`,
                    maxHeight: `min(${maxHeight}, calc(100vh - 2rem))`,
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                {title && (
                    <div className={`flex items-center justify-between p-6 border-b ${theme.border} flex-shrink-0`}>
                        <h2 className={`text-2xl font-semibold ${theme.text}`}>{title}</h2>
                        <button
                            onClick={onClose}
                            className={`p-2 ${theme.buttonSecondary} hover:${theme.bgSecondary} border ${theme.border} rounded-xl transition-colors ${theme.text}`}
                            aria-label="Close modal"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                )}

                {/* Close button without title */}
                {!title && (
                    <button
                        onClick={onClose}
                        className={`absolute top-4 right-4 z-10 p-2 ${theme.buttonSecondary} hover:${theme.bgSecondary} border ${theme.border} rounded-xl transition-colors ${theme.text}`}
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                )}

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}
