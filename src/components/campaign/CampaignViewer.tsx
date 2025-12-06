import React, { useRef, useState, useEffect } from "react";
import { Campaign, CampaignElement } from "@/types";
import html2canvas from "html2canvas";
import { uploadToStorage } from "@/lib/storage";
import toast from "react-hot-toast";
import CampaignInputModal from "./CampaignInputModal";
import CampaignResultModal from "./CampaignResultModal";
import { Download, Edit } from "lucide-react";

interface CampaignViewerProps {
    campaign: Campaign;
}

export default function CampaignViewer({ campaign }: CampaignViewerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [elements, setElements] = useState<CampaignElement[]>(campaign.elements || []);
    const [generating, setGenerating] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [scale, setScale] = useState(1);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isResultModalOpen, setIsResultModalOpen] = useState(false);

    // Load custom fonts on mount
    useEffect(() => {
        if (!campaign.elements) return;
        const loadCustomFonts = async () => {
            const fontsToLoad = campaign.elements
                .filter(el => (el.type === 'text' || el.type === 'number') && el.fontUrl && el.fontFamily)
                .map(el => ({ fontFamily: el.fontFamily!, fontUrl: el.fontUrl! }));


            // Remove duplicates
            const uniqueFonts = fontsToLoad.filter((font, index, self) =>
                index === self.findIndex(f => f.fontFamily === font.fontFamily)
            );

            for (const font of uniqueFonts) {
                try {
                    const fontFace = new FontFace(font.fontFamily, `url(${font.fontUrl})`);
                    await fontFace.load();
                    document.fonts.add(fontFace);
                    console.log(`Loaded custom font: ${font.fontFamily}`);
                } catch (error) {
                    console.error(`Error loading custom font ${font.fontFamily}:`, error);
                }
            }
        };

        loadCustomFonts();
    }, [campaign.elements]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsModalOpen(true);
        }, 2000);
        return () => clearTimeout(timer);
    }, []);

    // Responsive Scaling
    useEffect(() => {
        const handleResize = () => {
            if (!wrapperRef.current) return;
            const wrapperWidth = wrapperRef.current.offsetWidth;
            const campaignWidth = campaign.canvasWidth || 800;

            // Calculate scale to fit, with some padding
            const newScale = Math.min(1, (wrapperWidth - 32) / campaignWidth);
            setScale(newScale);
        };

        window.addEventListener('resize', handleResize);
        handleResize(); // Initial call

        return () => window.removeEventListener('resize', handleResize);
    }, [campaign.canvasWidth]);

    // This is now handled by the modal, but we keep the state update for the view
    const handleModalGenerate = (updatedElements: CampaignElement[]) => {
        setElements(updatedElements);
        // Wait for state to update and images to load before generating?
        // We can trigger generation immediately after a short delay to ensure DOM update
        setTimeout(() => {
            handleGenerate();
        }, 500);
    };

    const handleGenerate = async () => {
        if (!containerRef.current) return;
        setGenerating(true);
        const toastId = toast.loading("Generating image...");

        try {
            // Wait for images to load? They should be loaded.
            const canvas = await html2canvas(containerRef.current, {
                useCORS: true, // Important for external images
                scale: 2, // HD
                backgroundColor: null, // Transparent background if needed, or white
            });

            const dataUrl = canvas.toDataURL("image/png");
            setGeneratedImage(dataUrl);
            setIsResultModalOpen(true);
            toast.success("Image generated!", { id: toastId });

            // Optional: Upload in background if needed
            // const res = await fetch(dataUrl);
            // const blob = await res.blob();
            // uploadToStorage(blob, `/campaign-outputs/${campaign.id}-${Date.now()}.png`);

        } catch (error) {
            console.error("Generation error:", error);
            toast.error("Failed to generate image.", { id: toastId });
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="flex flex-col items-center gap-8">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 w-full max-w-4xl flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">{campaign.name || "Campaign Preview"}</h1>
                    <p className="text-sm text-gray-500">Customize the fields below to generate your unique image.</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg shadow transition flex items-center gap-2"
                >
                    <Edit className="w-4 h-4" />
                    Customize & Download
                </button>
            </div>

            <div
                ref={wrapperRef}
                className="w-full flex justify-center overflow-hidden"
                style={{ minHeight: (campaign.canvasHeight || 600) * scale }}
            >
                <div
                    ref={containerRef}
                    className="relative bg-white shadow-2xl overflow-hidden rounded-lg origin-top"
                    style={{
                        width: campaign.canvasWidth || 800,
                        height: campaign.canvasHeight || 600,
                        transform: `scale(${scale})`,
                    }}
                >
                    {/* Base Image */}
                    <img
                        src={`${campaign.baseImageUrl}${campaign.baseImageUrl.includes('?') ? '&' : '?'}t=${Date.now()}`}
                        alt="Campaign Base"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    />

                    {/* Elements */}
                    {elements.map((el) => {
                        // Prepare gradient styles if applicable
                        const gradientStyles = el.gradient && el.gradient.enabled ? {
                            color: 'transparent',
                            backgroundImage: `linear-gradient(${el.gradient.angle}deg, ${el.gradient.color1}, ${el.gradient.color2})`,
                            WebkitBackgroundClip: 'text',
                            backgroundClip: 'text',
                        } : {};

                        return (
                            <div
                                key={el.id}
                                style={{
                                    position: "absolute",
                                    left: el.x,
                                    top: el.y,
                                    width: el.width || 'auto',
                                    height: el.height || 'auto',
                                    transform: `rotate(${el.rotation || 0}deg)`,
                                    fontSize: el.fontSize || 24,
                                    color: el.color || "black",
                                    fontWeight: el.fontWeight || "normal",
                                    fontStyle: el.fontStyle || "normal",
                                    fontFamily: el.fontFamily || "Roboto",
                                    whiteSpace: "pre-wrap",
                                    textAlign: el.textAlign || 'left',
                                    lineHeight: el.lineHeight || 1.16,
                                    pointerEvents: "none",
                                    ...gradientStyles,
                                }}
                            >
                                {(el.type === "image" || el.type === "sticker") && el.src ? (
                                    <img
                                        src={`${el.src}${el.src.includes('?') ? '&' : '?'}t=${Date.now()}`}
                                        alt="Campaign element"
                                        style={{
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            borderRadius: el.borderRadius ? `${el.borderRadius}%` : undefined,
                                            clipPath: el.cropShape === 'circle'
                                                ? 'circle(50% at 50% 50%)'
                                                : el.cropShape === 'star'
                                                    ? 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
                                                    : undefined
                                        }}
                                    />
                                ) : (
                                    <span>{el.value || "Your Text Here"}</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <CampaignInputModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                campaign={{ ...campaign, elements }} // Pass current elements state
                onGenerate={handleModalGenerate}
            />

            <CampaignResultModal
                isOpen={isResultModalOpen}
                onClose={() => setIsResultModalOpen(false)}
                imageUrl={generatedImage}
            />
        </div>
    );
}
