"use client";

import React, { useEffect, useRef, useState } from "react";
import * as fabric from "fabric";
import { CampaignElement, ElementType } from "@/types";
import { uploadToStorage } from "@/lib/storage";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import toast from "react-hot-toast";
import AddElementModal from "./AddElementModal";
import { Trash2, Undo, Redo, Copy, ClipboardPaste, Type, Crop as CropIcon, X, Grid as GridIcon, ZoomIn, ZoomOut, Maximize, AlignLeft, AlignCenter, AlignRight, Plus, Save, Download, Layers } from "lucide-react";
import LayersPanel from "./LayersPanel";

import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getCroppedImg } from '@/lib/cropImage';

interface FabricCanvasProps {
    baseImageUrl: string;
    initialElements?: CampaignElement[];
    onSave: (elements: CampaignElement[], width: number, height: number, previewUrl?: string) => void;
    onExport: (dataUrl: string) => void;
    readOnly?: boolean;
}

export interface FabricCanvasHandle {
    download: () => void;
}

const FabricCanvas = React.forwardRef<FabricCanvasHandle, FabricCanvasProps>(({ baseImageUrl, initialElements = [], onSave, onExport, readOnly = false }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user } = useAuth();
    const { isDark, theme } = useTheme();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const originalSize = useRef<{ width: number; height: number } | null>(null);

    // History State
    const [history, setHistory] = useState<string[]>([]);
    const [historyStep, setHistoryStep] = useState<number>(-1);
    const [isHistoryProcessing, setIsHistoryProcessing] = useState(false);

    // Clipboard State
    const [clipboard, setClipboard] = useState<any>(null);

    // Layers State
    const [layersList, setLayersList] = useState<Array<{
        id: string;
        type: 'text' | 'number' | 'image' | 'sticker';
        name: string;
        visible: boolean;
        index: number;
    }>>([]);
    const [selectedLayerId, setSelectedLayerId] = useState<string | undefined>();
    const [showLayersPanel, setShowLayersPanel] = useState(false);

    // Helper to load images securely with CORS
    const loadImageSecurely = (url: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";

            // Only append timestamp if it's not a data URL or blob URL to avoid breaking them
            if (!url.startsWith('data:') && !url.startsWith('blob:')) {
                const timestamp = new Date().getTime();
                img.src = url.includes('?') ? `${url}&t=${timestamp}` : `${url}?t=${timestamp}`;
            } else {
                img.src = url;
            }

            img.onload = () => resolve(img);
            img.onerror = (e) => {
                console.error("Error loading image:", url, e);
                reject(e);
            };
        });
    };

    useEffect(() => {
        if (!canvasRef.current || !containerRef.current) return;

        let isDisposed = false;
        const canvas = new fabric.Canvas(canvasRef.current, {
            width: 800,
            height: 600,
            backgroundColor: "#f3f4f6",
            fireRightClick: true,
            stopContextMenu: true,
        });

        setFabricCanvas(canvas);

        const initCanvas = async () => {
            if (baseImageUrl) {
                try {
                    const imgElement = await loadImageSecurely(baseImageUrl);
                    if (isDisposed) return;

                    const img = new fabric.FabricImage(imgElement);

                    // Calculate dimensions
                    const maxWidth = 800;
                    const scale = (img.width && img.width > maxWidth) ? maxWidth / img.width : 1;
                    const width = (img.width || 800) * scale;
                    const height = (img.height || 600) * scale;

                    // Check if canvas is still valid before modifying
                    // @ts-ignore
                    if (canvas.destroyed) return;

                    // Store original dimensions
                    originalSize.current = { width, height };

                    canvas.setDimensions({ width, height });

                    img.set({
                        scaleX: scale,
                        scaleY: scale,
                        selectable: false,
                        evented: false,
                        left: 0,
                        top: 0,
                        originX: 'left',
                        originY: 'top'
                    });

                    canvas.backgroundImage = img;
                    canvas.renderAll();
                    saveHistory(canvas);
                } catch (error) {
                    console.error("Error initializing canvas:", error);
                    if (!isDisposed) toast.error("Failed to load image");
                }
            }
        };

        initCanvas();

        return () => {
            isDisposed = true;
            canvas.dispose();
            setFabricCanvas(null);
        };
    }, [baseImageUrl]);

    // Responsive Resize
    useEffect(() => {
        const handleResize = () => {
            if (!fabricCanvas || !originalSize.current) return;

            const { width: origW, height: origH } = originalSize.current;
            const containerWidth = window.innerWidth - 32; // 32px padding for mobile
            const scale = Math.min(1, containerWidth / origW);

            fabricCanvas.setDimensions({
                width: origW * scale,
                height: origH * scale
            });
            fabricCanvas.setZoom(scale);
            fabricCanvas.renderAll();
        };

        window.addEventListener('resize', handleResize);
        // Trigger once on mount/change
        handleResize();

        return () => window.removeEventListener('resize', handleResize);
    }, [fabricCanvas]);

    // History Management
    const saveHistory = (canvas: fabric.Canvas) => {
        if (isHistoryProcessing) return;

        try {
            // @ts-ignore
            const json = JSON.stringify(canvas.toJSON(['elementType', 'text', 'src', 'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'fill', 'fieldName', 'borderRadius', 'cropShape', 'textAlign']));
            setHistory(prev => {
                const newHistory = prev.slice(0, historyStep + 1);
                newHistory.push(json);
                return newHistory;
            });
            setHistoryStep(prev => prev + 1);
        } catch (e) {
            console.error("Failed to save history", e);
        }
    };

    const undo = () => {
        if (!fabricCanvas || historyStep <= 0) return;
        setIsHistoryProcessing(true);
        const prevStep = historyStep - 1;
        const json = history[prevStep];

        fabricCanvas.loadFromJSON(JSON.parse(json)).then(() => {
            fabricCanvas.renderAll();
            setHistoryStep(prevStep);
            setIsHistoryProcessing(false);
        });
    };

    const redo = () => {
        if (!fabricCanvas || historyStep >= history.length - 1) return;
        setIsHistoryProcessing(true);
        const nextStep = historyStep + 1;
        const json = history[nextStep];

        fabricCanvas.loadFromJSON(JSON.parse(json)).then(() => {
            fabricCanvas.renderAll();
            setHistoryStep(nextStep);
            setIsHistoryProcessing(false);
        });
    };

    // Copy & Paste
    const copy = () => {
        if (!fabricCanvas) return;
        const activeObject = fabricCanvas.getActiveObject();
        if (activeObject) {
            activeObject.clone().then((cloned: any) => {
                setClipboard(cloned);
                toast.success("Copied to clipboard");
            });
        }
    };

    const paste = () => {
        if (!fabricCanvas || !clipboard) return;
        clipboard.clone().then((clonedObj: any) => {
            fabricCanvas.discardActiveObject();
            clonedObj.set({
                left: clonedObj.left + 10,
                top: clonedObj.top + 10,
                evented: true,
            });
            if (clonedObj.type === 'activeSelection') {
                clonedObj.canvas = fabricCanvas;
                clonedObj.forEachObject((obj: any) => {
                    fabricCanvas.add(obj);
                });
                clonedObj.setCoords();
            } else {
                fabricCanvas.add(clonedObj);
            }
            // @ts-ignore
            clonedObj.elementType = clipboard.elementType; // Preserve custom type
            fabricCanvas.setActiveObject(clonedObj);
            fabricCanvas.requestRenderAll();
            saveHistory(fabricCanvas);
        });
    };

    // Layer Management Functions
    const syncLayersFromCanvas = () => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        const newLayers = objects.map((obj, index) => {
            // @ts-ignore
            const elementType = obj.elementType || 'text';
            // @ts-ignore
            const fieldName = obj.fieldName || '';
            // @ts-ignore
            const objText = obj.text || '';

            let name = fieldName || objText || `${elementType} ${index + 1}`;
            if (name.length > 25) name = name.substring(0, 25) + '...';

            return {
                // @ts-ignore
                id: obj.id || `obj-${index}`,
                type: elementType as any,
                name: name,
                visible: obj.visible !== false,
                index: index
            };
        });

        setLayersList(newLayers.reverse()); // Reverse so top layer appears first
    };

    // Sync layers whenever canvas changes
    useEffect(() => {
        if (!fabricCanvas) return;

        const handleChange = () => {
            syncLayersFromCanvas();
        };

        fabricCanvas.on('object:added', handleChange);
        fabricCanvas.on('object:removed', handleChange);
        fabricCanvas.on('object:modified', handleChange);
        fabricCanvas.on('selection:created', (e) => {
            // @ts-ignore
            const selected = e.selected?.[0];
            if (selected) {
                // @ts-ignore
                setSelectedLayerId(selected.id);
            }
        });
        fabricCanvas.on('selection:updated', (e) => {
            // @ts-ignore
            const selected = e.selected?.[0];
            if (selected) {
                // @ts-ignore
                setSelectedLayerId(selected.id);
            }
        });
        fabricCanvas.on('selection:cleared', () => {
            setSelectedLayerId(undefined);
        });

        // Initial sync
        syncLayersFromCanvas();

        return () => {
            fabricCanvas.off('object:added', handleChange);
            fabricCanvas.off('object:removed', handleChange);
            fabricCanvas.off('object:modified', handleChange);
        };
    }, [fabricCanvas]);

    const handleSelectLayer = (id: string) => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        // @ts-ignore
        const obj = objects.find(o => o.id === id);

        if (obj) {
            fabricCanvas.setActiveObject(obj);
            fabricCanvas.requestRenderAll();
            setSelectedLayerId(id);
        }
    };

    const handleMoveLayer = (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        // @ts-ignore
        const obj = objects.find(o => o.id === id);

        if (!obj) return;

        switch (direction) {
            case 'up':
                fabricCanvas.bringObjectForward(obj);
                break;
            case 'down':
                fabricCanvas.sendObjectBackwards(obj);
                break;
            case 'top':
                fabricCanvas.bringObjectToFront(obj);
                break;
            case 'bottom':
                fabricCanvas.sendObjectToBack(obj);
                break;
        }

        fabricCanvas.requestRenderAll();
        saveHistory(fabricCanvas);
        syncLayersFromCanvas();
    };

    const handleToggleLayerVisibility = (id: string) => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        // @ts-ignore
        const obj = objects.find(o => o.id === id);

        if (obj) {
            obj.set('visible', !obj.visible);
            fabricCanvas.requestRenderAll();
            syncLayersFromCanvas();
        }
    };

    const handleDeleteLayer = (id: string) => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        // @ts-ignore
        const obj = objects.find(o => o.id === id);

        if (obj) {
            fabricCanvas.remove(obj);
            fabricCanvas.requestRenderAll();
            toast.success("Layer deleted");
            saveHistory(fabricCanvas);
            syncLayersFromCanvas();
        }
    };

    // Event Listeners for History
    useEffect(() => {
        if (!fabricCanvas) return;

        const handleModification = () => saveHistory(fabricCanvas);

        fabricCanvas.on('object:modified', handleModification);
        fabricCanvas.on('object:added', handleModification);
        fabricCanvas.on('object:removed', handleModification);

        return () => {
            fabricCanvas.off('object:modified', handleModification);
            fabricCanvas.off('object:added', handleModification);
            fabricCanvas.off('object:removed', handleModification);
        };
    }, [fabricCanvas, historyStep]);

    const [modalInitialTab, setModalInitialTab] = useState<'text' | 'image'>('text');

    // Keyboard Shortcuts
    useEffect(() => {
        if (!fabricCanvas) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (readOnly) return;

            // Check if user is typing in an input field
            const activeElement = document.activeElement as HTMLElement;
            const isInputActive = activeElement && (
                activeElement.tagName === 'INPUT' ||
                activeElement.tagName === 'TEXTAREA' ||
                activeElement.isContentEditable
            );

            if (isInputActive) return;

            // Delete
            if (e.key === 'Delete' || e.key === 'Backspace') {
                // Check if we are editing text, if so, don't delete object
                // @ts-ignore
                if (fabricCanvas.getActiveObject() && !fabricCanvas.getActiveObject().isEditing) {
                    const activeObjects = fabricCanvas.getActiveObjects();
                    if (activeObjects.length) {
                        activeObjects.forEach((obj) => {
                            fabricCanvas.remove(obj);
                        });
                        fabricCanvas.discardActiveObject();
                        fabricCanvas.requestRenderAll();
                        saveHistory(fabricCanvas);
                    }
                }
            }

            // Undo: Ctrl+Z / Cmd+Z
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            }

            // Redo: Ctrl+Y / Cmd+Shift+Z
            if (((e.ctrlKey || e.metaKey) && e.key === 'y') || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z')) {
                e.preventDefault();
                redo();
            }

            // Copy: Ctrl+C / Cmd+C
            if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                e.preventDefault();
                copy();
            }

            // Paste: Ctrl+V / Cmd+V
            if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
                e.preventDefault();
                paste();
            }

            // 't' for Text
            if (e.key === 't' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                setModalInitialTab('text');
                setIsModalOpen(true);
            }

            // 'i' for Image
            if (e.key === 'i' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                setModalInitialTab('image');
                setIsModalOpen(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [fabricCanvas, history, historyStep, clipboard]);

    // Load initial elements
    useEffect(() => {
        if (!fabricCanvas || !initialElements || initialElements.length === 0) return;

        // If canvas has objects, we might be in an update cycle (e.g. public view form changing)
        // If readOnly is true, we allow updates to existing objects
        if (fabricCanvas.getObjects().length > 0) {
            if (readOnly) {
                initialElements.forEach(el => {
                    // @ts-ignore
                    const obj = fabricCanvas.getObjects().find(o => o.id === el.id);
                    if (obj) {
                        if (el.type === 'text' || el.type === 'number') {
                            // @ts-ignore
                            if (obj.text !== el.value) {
                                // @ts-ignore
                                obj.set('text', el.value || '');
                                fabricCanvas.requestRenderAll();
                            }
                        } else if (el.type === 'image' && el.src) {
                            // Update image src if changed - need to replace the entire image object
                            // @ts-ignore
                            if (obj.getSrc && obj.getSrc() !== el.src) {
                                loadImageSecurely(el.src).then(imgElement => {
                                    const newImg = new fabric.FabricImage(imgElement);

                                    // Get the target dimensions (the original element's rendered size)
                                    const targetWidth = el.width || (obj.width ? obj.width * (obj.scaleX || 1) : 100);
                                    const targetHeight = el.height || (obj.height ? obj.height * (obj.scaleY || 1) : 100);

                                    // Calculate scale to fit new image into target dimensions
                                    const newImgWidth = newImg.width || 100;
                                    const newImgHeight = newImg.height || 100;

                                    // Scale to fill the target area (cover mode)
                                    const scaleX = targetWidth / newImgWidth;
                                    const scaleY = targetHeight / newImgHeight;

                                    // Copy position from original and apply calculated scale
                                    newImg.set({
                                        left: obj.left,
                                        top: obj.top,
                                        scaleX: scaleX,
                                        scaleY: scaleY,
                                        angle: obj.angle,
                                        selectable: false,
                                        evented: false,
                                    });

                                    // @ts-ignore - Copy custom properties
                                    newImg.elementType = 'image';
                                    // @ts-ignore
                                    newImg.fieldName = el.fieldName;
                                    // @ts-ignore
                                    newImg.id = el.id;

                                    // Apply clip path for shaped images
                                    // @ts-ignore
                                    const cropShape = obj.cropShape || el.cropShape;
                                    // @ts-ignore
                                    const borderRadius = obj.borderRadius || el.borderRadius;

                                    if (cropShape && cropShape !== 'rectangle') {
                                        // Use scaled dimensions for clip path
                                        const scaledWidth = newImgWidth;
                                        const scaledHeight = newImgHeight;

                                        if (cropShape === 'circle') {
                                            const radius = Math.min(scaledWidth, scaledHeight) / 2;
                                            const clipPath = new fabric.Circle({
                                                radius: radius,
                                                originX: 'center',
                                                originY: 'center',
                                            });
                                            newImg.set({ clipPath });
                                        } else if (cropShape === 'star') {
                                            const outerRadius = Math.min(scaledWidth, scaledHeight) / 2;
                                            const innerRadius = outerRadius * 0.5;
                                            const points: { x: number; y: number }[] = [];

                                            for (let i = 0; i < 10; i++) {
                                                const r = i % 2 === 0 ? outerRadius : innerRadius;
                                                const angle = (i * Math.PI) / 5 - Math.PI / 2;
                                                points.push({
                                                    x: r * Math.cos(angle),
                                                    y: r * Math.sin(angle)
                                                });
                                            }

                                            const clipPath = new fabric.Polygon(points, {
                                                originX: 'center',
                                                originY: 'center',
                                            });
                                            newImg.set({ clipPath });
                                        }
                                        // @ts-ignore
                                        newImg.cropShape = cropShape;
                                    } else if (borderRadius && borderRadius > 0) {
                                        const scaledWidth = newImgWidth;
                                        const scaledHeight = newImgHeight;
                                        const radiusPixels = Math.min(scaledWidth, scaledHeight) * (borderRadius / 100);

                                        const clipPath = new fabric.Rect({
                                            width: scaledWidth,
                                            height: scaledHeight,
                                            rx: radiusPixels,
                                            ry: radiusPixels,
                                            originX: 'center',
                                            originY: 'center',
                                        });
                                        newImg.set({ clipPath });
                                        // @ts-ignore
                                        newImg.borderRadius = borderRadius;
                                    }

                                    // Remove old and add new
                                    fabricCanvas.remove(obj);
                                    fabricCanvas.add(newImg);
                                    fabricCanvas.requestRenderAll();
                                });
                            }
                        }
                    }
                });
            }
            return;
        }

        initialElements.forEach((el) => {
            if (el.type === 'text' || el.type === 'number') {
                // Load custom font if fontUrl is provided
                const loadFont = async () => {
                    if (el.fontUrl && el.fontFamily) {
                        try {
                            const fontFace = new FontFace(el.fontFamily, `url(${el.fontUrl})`);
                            await fontFace.load();
                            document.fonts.add(fontFace);
                        } catch (error) {
                            console.error('Error loading custom font:', error);
                        }
                    }

                    const textbox = new fabric.Textbox(el.value || '', {
                        left: el.x,
                        top: el.y,
                        width: el.width || 200,
                        fontSize: el.fontSize || 24,
                        fill: el.color || '#000000',
                        fontFamily: el.fontFamily || 'Roboto',
                        fontWeight: el.fontWeight || 'normal',
                        fontStyle: el.fontStyle || 'normal',
                        angle: el.rotation || 0,
                        selectable: !readOnly,
                        evented: !readOnly,
                        editable: !readOnly,
                    });

                    // Apply gradient if saved
                    if (el.gradient && el.gradient.enabled) {
                        const angleRad = (el.gradient.angle * Math.PI) / 180;
                        const coords = {
                            x1: 0,
                            y1: 0,
                            x2: Math.cos(angleRad) * (el.width || 200),
                            y2: Math.sin(angleRad) * (el.fontSize || 24),
                        };

                        const gradientFill = new fabric.Gradient({
                            type: 'linear',
                            coords: coords,
                            colorStops: [
                                { offset: 0, color: el.gradient.color1 },
                                { offset: 1, color: el.gradient.color2 }
                            ]
                        });

                        textbox.set('fill', gradientFill);
                    }

                    // @ts-ignore
                    textbox.elementType = el.type;
                    // @ts-ignore
                    textbox.fieldName = el.fieldName;
                    // @ts-ignore - Store font URL
                    if (el.fontUrl) {
                        // @ts-ignore
                        textbox.fontUrl = el.fontUrl;
                    }
                    // @ts-ignore - Store gradient data
                    if (el.gradient) {
                        // @ts-ignore
                        textbox.gradient = el.gradient;
                    }
                    // @ts-ignore
                    if (el.textAlign) {
                        textbox.textAlign = el.textAlign;
                    }
                    // @ts-ignore
                    if (el.textAlign) {
                        textbox.textAlign = el.textAlign;
                    }
                    // @ts-ignore
                    textbox.id = el.id;
                    fabricCanvas.add(textbox);
                };

                loadFont();
            } else if (el.type === 'image' && el.src) {
                loadImageSecurely(el.src).then(imgElement => {
                    const img = new fabric.FabricImage(imgElement);

                    // Calculate scale based on saved dimensions vs original dimensions
                    const scaleX = (el.width && img.width) ? el.width / img.width : 0.5;
                    const scaleY = (el.height && img.height) ? el.height / img.height : 0.5;

                    img.set({
                        left: el.x,
                        top: el.y,
                        angle: el.rotation || 0,
                        scaleX: scaleX,
                        scaleY: scaleY,
                        lockUniScaling: true, // Prevent stretching
                        selectable: !readOnly,
                        evented: !readOnly,
                    });

                    // Hide side controls to enforce uniform scaling
                    img.setControlsVisibility({
                        mt: false,
                        mb: false,
                        ml: false,
                        mr: false,
                    });

                    // @ts-ignore
                    img.elementType = 'image';
                    // @ts-ignore
                    img.fieldName = el.fieldName;
                    // @ts-ignore
                    if (el.cropShape) img.cropShape = el.cropShape;
                    // @ts-ignore
                    if (el.borderRadius) img.borderRadius = el.borderRadius;

                    // @ts-ignore
                    img.id = el.id;

                    // Apply clip path for shaped images
                    if (el.cropShape && el.cropShape !== 'rectangle') {
                        const imgWidth = img.width || 100;
                        const imgHeight = img.height || 100;

                        if (el.cropShape === 'circle') {
                            const radius = Math.min(imgWidth, imgHeight) / 2;
                            const clipPath = new fabric.Circle({
                                radius: radius,
                                originX: 'center',
                                originY: 'center',
                            });
                            img.set({ clipPath });
                        } else if (el.cropShape === 'star') {
                            // Create star polygon points
                            const centerX = 0;
                            const centerY = 0;
                            const outerRadius = Math.min(imgWidth, imgHeight) / 2;
                            const innerRadius = outerRadius * 0.5;
                            const points: { x: number; y: number }[] = [];

                            for (let i = 0; i < 10; i++) {
                                const radius = i % 2 === 0 ? outerRadius : innerRadius;
                                const angle = (i * Math.PI) / 5 - Math.PI / 2;
                                points.push({
                                    x: centerX + radius * Math.cos(angle),
                                    y: centerY + radius * Math.sin(angle)
                                });
                            }

                            const clipPath = new fabric.Polygon(points, {
                                originX: 'center',
                                originY: 'center',
                            });
                            img.set({ clipPath });
                        }
                    } else if (el.borderRadius && el.borderRadius > 0) {
                        // Apply rounded rectangle clip path
                        const imgWidth = img.width || 100;
                        const imgHeight = img.height || 100;
                        const radiusPixels = Math.min(imgWidth, imgHeight) * (el.borderRadius / 100);

                        const clipPath = new fabric.Rect({
                            width: imgWidth,
                            height: imgHeight,
                            rx: radiusPixels,
                            ry: radiusPixels,
                            originX: 'center',
                            originY: 'center',
                        });
                        img.set({ clipPath });
                    }

                    fabricCanvas.add(img);
                }).catch(err => console.error("Failed to load initial image element", err));
            }
        });

        fabricCanvas.renderAll();
        // Delay history save to ensure images are loaded
        setTimeout(() => saveHistory(fabricCanvas), 500);
    }, [fabricCanvas, initialElements]);

    const addText = async (
        text: string,
        color: string,
        fontSize: number,
        fontFamily: string,
        fontWeight: string,
        fontStyle: string,
        fieldName: string,
        fontUrl?: string,
        gradient?: { enabled: boolean; color1: string; color2: string; angle: number }
    ) => {
        if (!fabricCanvas) return;

        // Load custom font if URL is provided
        if (fontUrl) {
            try {
                const fontFace = new FontFace(fontFamily, `url(${fontUrl})`);
                await fontFace.load();
                document.fonts.add(fontFace);
            } catch (error) {
                console.error('Error loading custom font:', error);
                toast.error('Failed to load custom font');
            }
        }

        const textbox = new fabric.Textbox(text, {
            left: 50,
            top: 50,
            width: 200,
            fontSize: fontSize,
            fill: color, // Default fill, will be overridden if gradient
            fontFamily: fontFamily,
            fontWeight: fontWeight,
            fontStyle: fontStyle,
        });

        // Apply gradient if enabled
        if (gradient && gradient.enabled) {
            // Convert angle to radians and calculate coordinates
            const angleRad = (gradient.angle * Math.PI) / 180;
            const coords = {
                x1: 0,
                y1: 0,
                x2: Math.cos(angleRad) * textbox.width!,
                y2: Math.sin(angleRad) * textbox.height!,
            };

            const gradientFill = new fabric.Gradient({
                type: 'linear',
                coords: coords,
                colorStops: [
                    { offset: 0, color: gradient.color1 },
                    { offset: 1, color: gradient.color2 }
                ]
            });

            textbox.set('fill', gradientFill);
        }

        // @ts-ignore - Custom property
        textbox.elementType = isNaN(Number(text)) ? 'text' : 'number';
        // @ts-ignore
        textbox.fieldName = fieldName;
        // @ts-ignore - Store font URL for saving
        if (fontUrl) {
            // @ts-ignore
            textbox.fontUrl = fontUrl;
        }
        // @ts-ignore - Store gradient data for saving
        if (gradient && gradient.enabled) {
            // @ts-ignore
            textbox.gradient = gradient;
        }
        // @ts-ignore - Assign unique ID
        textbox.id = `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        fabricCanvas.add(textbox);
        fabricCanvas.setActiveObject(textbox);
        saveHistory(fabricCanvas);
    };

    const addImage = (url: string, fieldName: string) => {
        if (!fabricCanvas) return;

        loadImageSecurely(url).then((imgElement) => {
            const img = new fabric.FabricImage(imgElement);
            img.set({
                left: 100,
                top: 100,
                scaleX: 0.5,
                scaleY: 0.5,
                lockUniScaling: true, // Prevent stretching
            });

            // Hide side controls to enforce uniform scaling
            img.setControlsVisibility({
                mt: false,
                mb: false,
                ml: false,
                mr: false,
            });

            // @ts-ignore - Custom property
            img.elementType = 'image';
            // @ts-ignore
            img.fieldName = fieldName;
            // @ts-ignore - Assign unique ID
            img.id = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            fabricCanvas.add(img);
            fabricCanvas.setActiveObject(img);
            saveHistory(fabricCanvas);
        }).catch(err => {
            console.error("Failed to add image", err);
            toast.error("Failed to add image");
        });
    };

    const addSticker = (url: string) => {
        if (!fabricCanvas) return;

        loadImageSecurely(url).then((imgElement) => {
            const img = new fabric.FabricImage(imgElement);
            const scale = 0.3;
            img.set({
                left: (fabricCanvas.width || 800) / 2 - (img.width || 0) * scale / 2,
                top: (fabricCanvas.height || 600) / 2 - (img.height || 0) * scale / 2,
                scaleX: scale,
                scaleY: scale,
            });

            // @ts-ignore - Custom property
            img.elementType = 'sticker';
            // @ts-ignore - Assign unique ID
            img.id = `sticker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

            fabricCanvas.add(img);
            fabricCanvas.bringObjectToFront(img);
            fabricCanvas.setActiveObject(img);
            saveHistory(fabricCanvas);
        }).catch(err => {
            console.error("Failed to add sticker", err);
            toast.error("Failed to add sticker");
        });
    };

    const deleteSelectedElement = () => {
        if (!fabricCanvas) return;
        const activeObjects = fabricCanvas.getActiveObjects();
        if (activeObjects.length) {
            activeObjects.forEach((obj) => {
                fabricCanvas.remove(obj);
            });
            fabricCanvas.discardActiveObject();
            fabricCanvas.requestRenderAll();
            toast.success("Element deleted");
            saveHistory(fabricCanvas);
        } else {
            toast("Select an element to delete", { icon: 'ℹ️' });
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && user) {
            const file = e.target.files[0];
            const toastId = toast.loading("Uploading image...");
            try {
                const result = await uploadToStorage(file, `/user-uploads/${user.uid}/elements/`);
                // For direct upload via canvas (not modal), we might not have a field name. 
                // We can default it or ask for it. For now, let's default to empty or generic.
                addImage(result.url, "Uploaded Image");
                toast.success("Image added!", { id: toastId });
            } catch (error) {
                console.error("Upload error:", error);
                toast.error("Failed to upload image", { id: toastId });
            } finally {
                // Reset input
                if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
            }
        }
    };

    const handleSave = () => {
        if (!fabricCanvas) return;
        const objects = fabricCanvas.getObjects();
        const elements: CampaignElement[] = objects.map((obj, index) => {
            // @ts-ignore
            const type = obj.elementType || 'text'; // Default to text if missing

            // Helper to safely get values
            // @ts-ignore
            const textValue = obj.text || null;
            // @ts-ignore
            const srcValue = obj.getSrc ? obj.getSrc() : null;
            // @ts-ignore
            const fontSizeValue = obj.fontSize || 24;
            // @ts-ignore
            const colorValue = obj.fill ? (typeof obj.fill === 'string' ? obj.fill : '#000000') : '#000000';
            // @ts-ignore
            const fontFamilyValue = obj.fontFamily || 'Roboto';
            // @ts-ignore
            const fontWeightValue = obj.fontWeight || 'normal';
            // @ts-ignore
            const fontStyleValue = obj.fontStyle || 'normal';
            // @ts-ignore
            const fieldNameValue = obj.fieldName || '';
            // @ts-ignore
            const fontUrlValue = obj.fontUrl || null;
            // @ts-ignore
            const gradientValue = obj.gradient || null;

            // Normalize coordinates if origin is center (like stickers)
            let x = obj.left || 0;
            let y = obj.top || 0;
            if (obj.originX === 'center') {
                x = x - (obj.width ? obj.width * (obj.scaleX || 1) / 2 : 0);
            }
            if (obj.originY === 'center') {
                y = y - (obj.height ? obj.height * (obj.scaleY || 1) / 2 : 0);
            }

            const element: any = {
                id: `el-${Date.now()}-${index}`,
                type: type as ElementType,
                x: x,
                y: y,
                width: obj.width ? obj.width * (obj.scaleX || 1) : 0,
                height: obj.height ? obj.height * (obj.scaleY || 1) : 0,
                rotation: obj.angle || 0,
                fieldName: fieldNameValue,
            };

            // Only add optional fields if they exist (or are not null/undefined)
            // Firestore doesn't like undefined, so we either use null or don't include the key.
            // Here we will include them if they have meaningful values for the type.

            if (type === 'text' || type === 'number') {
                element.value = textValue;
                // Bake scale into font size for viewer consistency
                element.fontSize = (fontSizeValue || 24) * (obj.scaleY || 1);
                element.color = colorValue;
                element.textAlign = (obj as any).textAlign || 'left';
                // @ts-ignore
                element.lineHeight = obj.lineHeight || 1.16;
                element.fontFamily = fontFamilyValue;
                element.fontWeight = fontWeightValue;
                element.fontStyle = fontStyleValue;
                if (fontUrlValue) {
                    element.fontUrl = fontUrlValue;
                }
                if (gradientValue) {
                    element.gradient = gradientValue;
                }
                // Ensure font family etc if needed
            }

            if (type === 'image' || type === 'sticker') {
                element.src = srcValue;
                // @ts-ignore
                if (obj.cropShape) {
                    // @ts-ignore
                    element.cropShape = obj.cropShape;
                }
                // @ts-ignore
                if (obj.borderRadius) {
                    // @ts-ignore
                    element.borderRadius = obj.borderRadius;
                }
            }

            return element as CampaignElement;
        });

        // Generate Preview
        let previewUrl: string | undefined;
        const zoom = fabricCanvas.getZoom(); // Declare zoom here as it's used outside the try block
        try {
            previewUrl = fabricCanvas.toDataURL({
                format: 'png',
                quality: 0.8,
                multiplier: 0.5 / zoom // Adjust multiplier to account for zoom
            });
        } catch (error) {
            console.error("Failed to generate preview image (tainted canvas):", error);
            toast.error("Could not generate preview image due to security settings. Campaign will still be saved.");
        }

        // Double check for any undefined values in the whole array structure just in case
        const sanitizedElements = JSON.parse(JSON.stringify(elements));

        // Pass logical dimensions (unzoomed)
        const logicalWidth = (fabricCanvas.width || 800) / zoom;
        const logicalHeight = (fabricCanvas.height || 600) / zoom;

        onSave(sanitizedElements, logicalWidth, logicalHeight, previewUrl);
    };

    const handleExport = () => {
        if (!fabricCanvas) return;
        try {
            const zoom = fabricCanvas.getZoom();
            // Prevent extreme multipliers if zoom is very small
            const multiplier = zoom > 0.01 ? 2 / zoom : 1;

            const dataUrl = fabricCanvas.toDataURL({
                format: 'png',
                quality: 1,
                multiplier: multiplier // HD export, accounting for zoom
            });
            onExport(dataUrl);

            // Trigger download
            const link = document.createElement('a');
            link.download = 'campaign-image.png';
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error("Export failed:", error);
            toast.error("Failed to generate image. Please try again.");
        }
    }

    React.useImperativeHandle(ref, () => ({
        download: handleExport
    }));

    // Selection Handling
    const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
    const [selectedFieldName, setSelectedFieldName] = useState("");
    const [isToolbarVisible, setIsToolbarVisible] = useState(false);
    const [toolbarPos, setToolbarPos] = useState({ top: 0, left: 0 });

    // Canvas Zoom/Scale
    const [canvasZoom, setCanvasZoom] = useState(1);
    const MIN_ZOOM = 0.1;
    const MAX_ZOOM = 3;

    // Text Edit Modal
    const [isTextEditModalOpen, setIsTextEditModalOpen] = useState(false);
    const [editingTextObject, setEditingTextObject] = useState<fabric.Object | null>(null);

    useEffect(() => {
        if (!fabricCanvas) return;

        const handleSelection = () => {
            if (readOnly) return;
            const activeObject = fabricCanvas.getActiveObject() || null;
            setSelectedObject(activeObject);
            // @ts-ignore
            setSelectedFieldName(activeObject?.fieldName || "");
            // Do NOT automatically show toolbar on selection anymore
            // setIsToolbarVisible(true); 
        };

        const handleDeselection = () => {
            setSelectedObject(null);
            setSelectedFieldName("");
            setIsToolbarVisible(false);
        };

        const handleMouseDown = (opt: any) => {
            // Right click: opt.button === 3 (Fabric) or opt.e.button === 2 (Native)
            if (!readOnly && (opt.button === 3 || opt.e.button === 2)) {
                if (opt.target) {
                    // Select the object if not already selected
                    if (fabricCanvas.getActiveObject() !== opt.target) {
                        fabricCanvas.setActiveObject(opt.target);
                        fabricCanvas.renderAll();
                    }

                    const bound = opt.target.getBoundingRect();
                    setToolbarPos({
                        top: bound.top - 50,
                        left: bound.left + (bound.width / 2)
                    });
                    setIsToolbarVisible(true);
                }
            } else {
                // Hide toolbar on left click (start of drag, etc.)
                setIsToolbarVisible(false);
            }
        };

        fabricCanvas.on('selection:created', handleSelection);
        fabricCanvas.on('selection:updated', handleSelection);
        fabricCanvas.on('selection:cleared', handleDeselection);
        fabricCanvas.on('mouse:down', handleMouseDown);

        return () => {
            fabricCanvas.off('selection:created', handleSelection);
            fabricCanvas.off('selection:updated', handleSelection);
            fabricCanvas.off('selection:cleared', handleDeselection);
            fabricCanvas.off('mouse:down', handleMouseDown);
        };
    }, [fabricCanvas, readOnly]);

    const updateFieldName = (newName: string) => {
        if (!fabricCanvas || !selectedObject) return;

        // @ts-ignore
        selectedObject.fieldName = newName;
        setSelectedFieldName(newName);
        saveHistory(fabricCanvas);
    };

    // Crop Modal State
    const [isCropModalOpen, setIsCropModalOpen] = useState(false);
    const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
    const [crop, setCrop] = useState<Crop>({
        unit: '%',
        width: 90,
        height: 90,
        x: 5,
        y: 5
    });
    const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
    const [aspect, setAspect] = useState<number | undefined>(undefined);
    const [zoom, setZoom] = useState(1);
    const imgRef = useRef<HTMLImageElement>(null);

    // Crop Shape and Border Radius
    const [cropShape, setCropShape] = useState<'rectangle' | 'circle' | 'star'>('rectangle');
    const [borderRadius, setBorderRadius] = useState(0); // 0-50%

    // Label Edit State
    const [isLabelEditOpen, setIsLabelEditOpen] = useState(false);

    // Grid State
    const [showGrid, setShowGrid] = useState(false);

    const toggleGrid = () => {
        if (!fabricCanvas) return;

        if (!showGrid) {
            // Add Grid
            const gridSize = 50;
            const width = fabricCanvas.width || 800;
            const height = fabricCanvas.height || 600;
            const gridLines = [];

            for (let i = 0; i < (width / gridSize); i++) {
                gridLines.push(new fabric.Line([i * gridSize, 0, i * gridSize, height], {
                    stroke: '#ccc',
                    selectable: false,
                    evented: false,
                    excludeFromExport: true // Custom property to exclude from JSON/Export if needed
                }));
            }
            for (let i = 0; i < (height / gridSize); i++) {
                gridLines.push(new fabric.Line([0, i * gridSize, width, i * gridSize], {
                    stroke: '#ccc',
                    selectable: false,
                    evented: false,
                    excludeFromExport: true
                }));
            }

            const gridGroup = new fabric.Group(gridLines, {
                selectable: false,
                evented: false,
                // @ts-ignore
                isGrid: true
            });

            fabricCanvas.add(gridGroup);
            fabricCanvas.sendObjectToBack(gridGroup);
            setShowGrid(true);
        } else {
            // Remove Grid
            const objects = fabricCanvas.getObjects();
            // @ts-ignore
            const grid = objects.find(obj => obj.isGrid);
            if (grid) {
                fabricCanvas.remove(grid);
            }
            setShowGrid(false);
        }
        fabricCanvas.renderAll();
    };

    const handleCropClick = () => {
        if (!selectedObject || selectedObject.type !== 'image') return;
        // @ts-ignore
        const src = selectedObject.getSrc();
        setCropImageSrc(src);
        setIsCropModalOpen(true);
        setAspect(undefined); // Reset to free crop
        setZoom(1); // Reset zoom
        setCropShape('rectangle'); // Reset to rectangle
        setBorderRadius(0); // Reset border radius
    };

    const handleCropSave = async () => {
        if (!cropImageSrc || !selectedObject || !imgRef.current) {
            console.error("Missing required data for crop", { cropImageSrc, selectedObject, imgRef: imgRef.current });
            return;
        }

        let pixelCrop = completedCrop;
        const image = imgRef.current;

        // Fallback: Calculate pixel crop from percentage crop if completedCrop is missing
        if (!pixelCrop && crop.unit === '%') {
            pixelCrop = {
                x: (crop.x / 100) * image.width,
                y: (crop.y / 100) * image.height,
                width: (crop.width / 100) * image.width,
                height: (crop.height / 100) * image.height,
                unit: 'px'
            };
        } else if (!pixelCrop && crop.unit === 'px') {
            pixelCrop = crop as PixelCrop;
        }

        if (!pixelCrop) {
            console.error("Could not determine crop area");
            return;
        }

        // Removed loading toast for instant feel
        try {
            const scaleX = image.naturalWidth / image.width;
            const scaleY = image.naturalHeight / image.height;

            const naturalCrop = {
                x: pixelCrop.x * scaleX,
                y: pixelCrop.y * scaleY,
                width: pixelCrop.width * scaleX,
                height: pixelCrop.height * scaleY,
            };

            console.log("Cropping with:", naturalCrop);

            const croppedBlob = await getCroppedImg(cropImageSrc, naturalCrop, cropShape, borderRadius);

            // Determine file type based on shape
            const fileType = (cropShape !== 'rectangle' || borderRadius > 0) ? 'image/png' : 'image/jpeg';
            const fileExt = fileType === 'image/png' ? 'png' : 'jpg';

            // Optimistic update: Show cropped image immediately
            const blobUrl = URL.createObjectURL(croppedBlob);

            // Store original position and size
            // @ts-ignore
            const originalLeft = selectedObject.left;
            // @ts-ignore
            const originalTop = selectedObject.top;
            // @ts-ignore
            const originalScaleX = selectedObject.scaleX || 1;
            // @ts-ignore
            const originalScaleY = selectedObject.scaleY || 1;

            // Load the cropped image as a new Fabric image
            fabric.FabricImage.fromURL(blobUrl).then((newImg) => {
                if (!newImg || !fabricCanvas) return;

                // Copy properties from old object
                newImg.set({
                    left: originalLeft,
                    top: originalTop,
                    scaleX: originalScaleX,
                    scaleY: originalScaleY,
                });

                // @ts-ignore - Copy custom properties
                newImg.elementType = selectedObject.elementType;
                // @ts-ignore
                newImg.fieldName = selectedObject.fieldName;
                // @ts-ignore - Store crop shape information
                newImg.cropShape = cropShape;
                // @ts-ignore
                newImg.borderRadius = borderRadius;

                // Remove old object and add new one
                fabricCanvas.remove(selectedObject);
                fabricCanvas.add(newImg);
                fabricCanvas.setActiveObject(newImg);
                fabricCanvas.renderAll();

                // Update selectedObject reference
                setSelectedObject(newImg);

                toast.success("Cropped!");
                setIsCropModalOpen(false);

                // Upload in background
                const croppedFile = new File([croppedBlob], `cropped-${Date.now()}.${fileExt}`, { type: fileType });
                uploadToStorage(croppedFile, `/user-uploads/${user?.uid}/elements/`)
                    .then((result) => {
                        // Update to permanent URL
                        if (fabricCanvas && fabricCanvas.getObjects().includes(newImg)) {
                            fabric.FabricImage.fromURL(result.url).then((permanentImg) => {
                                if (!permanentImg || !fabricCanvas) return;

                                // Copy all properties
                                permanentImg.set({
                                    left: newImg.left,
                                    top: newImg.top,
                                    scaleX: newImg.scaleX,
                                    scaleY: newImg.scaleY,
                                    angle: newImg.angle,
                                });

                                // @ts-ignore - Copy custom properties
                                permanentImg.elementType = newImg.elementType;
                                // @ts-ignore
                                permanentImg.fieldName = newImg.fieldName;
                                // @ts-ignore - Copy crop shape information
                                permanentImg.cropShape = newImg.cropShape;
                                // @ts-ignore
                                permanentImg.borderRadius = newImg.borderRadius;

                                // Replace with permanent URL version
                                fabricCanvas.remove(newImg);
                                fabricCanvas.add(permanentImg);
                                fabricCanvas.setActiveObject(permanentImg);
                                fabricCanvas.renderAll();
                                saveHistory(fabricCanvas);

                                // Update reference
                                setSelectedObject(permanentImg);

                                console.log("Background upload complete, image updated");
                            });
                        }
                    })
                    .catch(err => {
                        console.error("Background upload failed", err);
                        // Still save history with blob URL
                        saveHistory(fabricCanvas);
                    });
            }).catch((err) => {
                console.error("Failed to load cropped image:", err);
                toast.error("Failed to apply crop");
            });

        } catch (e) {
            console.error("Crop failed:", e);
            toast.error("Failed to crop image");
        }
    };

    // Text Edit Handler
    const handleEditText = () => {
        if (!selectedObject) return;
        // @ts-ignore
        const elementType = selectedObject.elementType;
        if (elementType === 'text' || elementType === 'number') {
            setEditingTextObject(selectedObject);
            setIsTextEditModalOpen(true);
            setIsToolbarVisible(false);
        }
    };

    const handleTextUpdate = async (
        text: string,
        color: string,
        fontSize: number,
        fontFamily: string,
        fontWeight: string,
        fontStyle: string,
        fieldName: string, // Added to match interface
        fontUrl?: string,
        gradient?: { enabled: boolean; color1: string; color2: string; angle: number }
    ) => {
        if (!editingTextObject || !fabricCanvas) return;

        // Load custom font if URL is provided
        if (fontUrl) {
            try {
                const fontFace = new FontFace(fontFamily, `url(${fontUrl})`);
                await fontFace.load();
                document.fonts.add(fontFace);
            } catch (error) {
                console.error('Error loading custom font:', error);
            }
        }

        // Update text properties
        // @ts-ignore
        editingTextObject.set({
            text: text,
            fontSize: fontSize,
            fill: color,
            fontFamily: fontFamily,
            fontWeight: fontWeight,
            fontStyle: fontStyle,
        });

        // Apply gradient if enabled
        if (gradient && gradient.enabled) {
            const angleRad = (gradient.angle * Math.PI) / 180;
            // @ts-ignore
            const width = editingTextObject.width || 200;
            // @ts-ignore
            const height = editingTextObject.height || fontSize;

            const coords = {
                x1: 0,
                y1: 0,
                x2: Math.cos(angleRad) * width,
                y2: Math.sin(angleRad) * height,
            };

            const gradientFill = new fabric.Gradient({
                type: 'linear',
                coords: coords,
                colorStops: [
                    { offset: 0, color: gradient.color1 },
                    { offset: 1, color: gradient.color2 }
                ]
            });

            editingTextObject.set('fill', gradientFill);
        }

        // Update custom properties
        // @ts-ignore
        if (fontUrl) editingTextObject.fontUrl = fontUrl;
        // @ts-ignore
        if (gradient && gradient.enabled) editingTextObject.gradient = gradient;
        // @ts-ignore
        else editingTextObject.gradient = null;

        fabricCanvas.renderAll();
        saveHistory(fabricCanvas);
        setIsTextEditModalOpen(false);
        setEditingTextObject(null);
    };

    // Zoom Handlers
    const handleZoomIn = () => {
        if (!fabricCanvas) return;
        const newZoom = Math.min(canvasZoom * 1.2, MAX_ZOOM);
        setCanvasZoom(newZoom);
        fabricCanvas.setZoom(newZoom);
        fabricCanvas.renderAll();
    };

    const handleZoomOut = () => {
        if (!fabricCanvas) return;
        const newZoom = Math.max(canvasZoom / 1.2, MIN_ZOOM);
        setCanvasZoom(newZoom);
        fabricCanvas.setZoom(newZoom);
        fabricCanvas.renderAll();
    };

    const handleZoomReset = () => {
        if (!fabricCanvas) return;
        setCanvasZoom(1);
        fabricCanvas.setZoom(1);
        fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
        fabricCanvas.renderAll();
    };

    const handleZoomToFit = () => {
        if (!fabricCanvas) return;
        const canvasWidth = fabricCanvas.getWidth();
        const canvasHeight = fabricCanvas.getHeight();
        const objects = fabricCanvas.getObjects();

        if (objects.length === 0) {
            handleZoomReset();
            return;
        }

        const group = new fabric.Group(objects);
        const groupWidth = group.width || 1;
        const groupHeight = group.height || 1;

        const zoomX = canvasWidth / groupWidth;
        const zoomY = canvasHeight / groupHeight;
        const zoom = Math.min(zoomX, zoomY) * 0.9; // 90% to add padding

        setCanvasZoom(zoom);
        fabricCanvas.setZoom(zoom);
        fabricCanvas.renderAll();
    };

    // Calculate toolbar position - Removed as we calculate it on click now

    return (
        <div className="flex flex-col md:flex-row gap-4 relative w-full max-w-6xl mx-auto">
            {/* Left Sidebar - Elements Panel (Bottom on mobile, Left on desktop) */}
            <div className={`w-full md:w-56 flex-shrink-0 ${theme.cardSolid} rounded-2xl border ${theme.border} p-4 h-fit order-2 md:order-1`}>
                <h3 className={`hidden md:flex text-sm font-semibold ${theme.text} mb-4 items-center gap-2`}>
                    <Layers className="w-4 h-4" />
                    Elements
                </h3>
                {/* Desktop Layout - Full with labels */}
                <div className="hidden md:block space-y-2">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className={`w-full flex items-center gap-3 px-4 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition shadow-sm`}
                    >
                        <Plus className="w-5 h-5" />
                        Add Element
                    </button>

                    {/* Layers Toggle Button */}
                    <button
                        onClick={() => setShowLayersPanel(!showLayersPanel)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 ${showLayersPanel ? (isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-xl transition`}
                    >
                        <Layers className="w-4 h-4" />
                        <span className="text-sm font-medium">Layers</span>
                        <span className={`ml-auto text-xs ${theme.textMuted}`}>({layersList.length})</span>
                    </button>

                    <div className={`h-px ${theme.divider} my-3`}></div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={undo}
                            disabled={historyStep <= 0}
                            className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition disabled:opacity-30 flex items-center justify-center`}
                            title="Undo"
                        >
                            <Undo className="w-4 h-4" />
                        </button>
                        <button
                            onClick={redo}
                            disabled={historyStep >= history.length - 1}
                            className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition disabled:opacity-30 flex items-center justify-center`}
                            title="Redo"
                        >
                            <Redo className="w-4 h-4" />
                        </button>
                        <button
                            onClick={copy}
                            className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition flex items-center justify-center`}
                            title="Copy"
                        >
                            <Copy className="w-4 h-4" />
                        </button>
                        <button
                            onClick={paste}
                            disabled={!clipboard}
                            className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition disabled:opacity-30 flex items-center justify-center`}
                            title="Paste"
                        >
                            <ClipboardPaste className="w-4 h-4" />
                        </button>
                    </div>

                    <div className={`h-px ${theme.divider} my-3`}></div>

                    {/* View Controls */}
                    <div className="space-y-2">
                        <button
                            onClick={toggleGrid}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 ${showGrid ? (isDark ? 'bg-white/10 text-white' : 'bg-blue-50 text-blue-600') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-xl transition`}
                        >
                            <GridIcon className="w-4 h-4" />
                            <span className="text-sm font-medium">Toggle Grid</span>
                        </button>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleZoomOut}
                                className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition flex-1 flex items-center justify-center`}
                            >
                                <ZoomOut className="w-4 h-4" />
                            </button>
                            <span className={`text-xs font-medium ${theme.textSecondary} w-12 text-center`}>
                                {Math.round(canvasZoom * 100)}%
                            </span>
                            <button
                                onClick={handleZoomIn}
                                className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-xl transition flex-1 flex items-center justify-center`}
                            >
                                <ZoomIn className="w-4 h-4" />
                            </button>
                        </div>

                        <button
                            onClick={handleZoomToFit}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-xl transition`}
                        >
                            <Maximize className="w-4 h-4" />
                            <span className="text-sm font-medium">Fit to View</span>
                        </button>
                    </div>

                    <div className={`h-px ${theme.divider} my-3`}></div>

                    {/* Actions */}
                    <div className="space-y-2">
                        <button
                            onClick={handleSave}
                            className={`w-full flex items-center gap-3 px-4 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition shadow-sm`}
                        >
                            <Save className="w-4 h-4" />
                            Save Campaign
                        </button>
                        <button
                            onClick={handleExport}
                            className={`w-full flex items-center gap-3 px-4 py-3 ${isDark ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-emerald-600 text-white hover:bg-emerald-700'} rounded-xl font-medium transition`}
                        >
                            <Download className="w-4 h-4" />
                            Export PNG
                        </button>
                        <button
                            onClick={deleteSelectedElement}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 ${isDark ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'} border ${isDark ? 'border-red-500/20' : 'border-red-200'} rounded-xl transition`}
                        >
                            <Trash2 className="w-4 h-4" />
                            <span className="text-sm font-medium">Delete Selected</span>
                        </button>
                    </div>
                </div>

                {/* Mobile Layout - Compact icon grid (2 rows max) */}
                <div className="md:hidden grid grid-cols-6 gap-2">
                    {/* Row 1: Main actions */}
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className={`p-3 ${theme.button} ${theme.buttonHover} rounded-lg transition shadow-sm flex items-center justify-center`}
                        title="Add Element"
                    >
                        <Plus className="w-5 h-5" />
                    </button>

                    <button
                        onClick={() => setShowLayersPanel(!showLayersPanel)}
                        className={`p-3 ${showLayersPanel ? (isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-lg transition flex items-center justify-center relative`}
                        title="Layers"
                    >
                        <Layers className="w-5 h-5" />
                        {layersList.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                {layersList.length}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={undo}
                        disabled={historyStep <= 0}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Undo"
                    >
                        <Undo className="w-5 h-5" />
                    </button>

                    <button
                        onClick={redo}
                        disabled={historyStep >= history.length - 1}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Redo"
                    >
                        <Redo className="w-5 h-5" />
                    </button>

                    <button
                        onClick={copy}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Copy"
                    >
                        <Copy className="w-5 h-5" />
                    </button>

                    <button
                        onClick={paste}
                        disabled={!clipboard}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Paste"
                    >
                        <ClipboardPaste className="w-5 h-5" />
                    </button>

                    {/* Row 2: View and zoom controls */}
                    <button
                        onClick={toggleGrid}
                        className={`p-3 ${showGrid ? (isDark ? 'bg-white/10 text-white' : 'bg-blue-50 text-blue-600') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-lg transition flex items-center justify-center`}
                        title="Toggle Grid"
                    >
                        <GridIcon className="w-5 h-5" />
                    </button>

                    <button
                        onClick={handleZoomOut}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Zoom Out"
                    >
                        <ZoomOut className="w-5 h-5" />
                    </button>

                    <button
                        onClick={handleZoomIn}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Zoom In"
                    >
                        <ZoomIn className="w-5 h-5" />
                    </button>

                    <button
                        onClick={handleZoomToFit}
                        className={`p-3 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-lg transition flex items-center justify-center`}
                        title="Fit to View"
                    >
                        <Maximize className="w-5 h-5" />
                    </button>

                    <button
                        onClick={handleSave}
                        className={`p-3 ${theme.button} ${theme.buttonHover} rounded-lg transition shadow-sm flex items-center justify-center`}
                        title="Save"
                    >
                        <Save className="w-5 h-5" />
                    </button>

                    <button
                        onClick={handleExport}
                        className={`p-3 ${isDark ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-emerald-600 text-white hover:bg-emerald-700'} rounded-lg transition flex items-center justify-center`}
                        title="Export"
                    >
                        <Download className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Canvas Area (Top on mobile, Right on desktop) */}
            <div className="flex-1 relative order-1 md:order-2">
                <div className={`${theme.cardSolid} rounded-2xl border ${theme.border} p-6 flex items-center justify-center min-h-[500px]`}>
                    <div
                        ref={containerRef}
                        className={`border ${theme.border} shadow-xl rounded-lg ${isDark ? 'bg-gray-900' : 'bg-white'} inline-block overflow-hidden`}
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        <canvas ref={canvasRef} />
                    </div>

                    {/* Floating Toolbar */}
                    {selectedObject && isToolbarVisible && (
                        <div
                            className="absolute z-10 flex gap-2 bg-white p-2 rounded-lg shadow-xl border border-gray-200 transform -translate-x-1/2 transition-all duration-200"
                            style={{
                                top: Math.max(10, toolbarPos.top), // Prevent going off top
                                left: toolbarPos.left
                            }}
                        >
                            <div className="relative">
                                <button
                                    onClick={() => setIsLabelEditOpen(!isLabelEditOpen)}
                                    className="p-2 hover:bg-gray-100 rounded text-gray-900 flex items-center gap-2 text-sm font-medium"
                                    title="Edit Label"
                                >
                                    <Type className="w-4 h-4" />
                                    {selectedFieldName || "Label"}
                                </button>

                                {/* Label Edit Popover */}
                                {isLabelEditOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-48 bg-white p-3 rounded-lg shadow-xl border border-gray-200 z-20">
                                        <label className="block text-xs font-semibold text-gray-700 mb-1">Field Name</label>
                                        <input
                                            type="text"
                                            value={selectedFieldName}
                                            onChange={(e) => updateFieldName(e.target.value)}
                                            className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                            autoFocus
                                        />
                                    </div>
                                )}
                            </div>

                            {/* @ts-ignore */}
                            {(selectedObject.elementType === 'text' || selectedObject.elementType === 'number') && (
                                <>
                                    <button
                                        onClick={handleEditText}
                                        className="p-2 hover:bg-gray-100 rounded text-gray-900 flex items-center gap-2 text-sm font-medium"
                                        title="Edit Text"
                                    >
                                        <Type className="w-4 h-4" />
                                        Edit Text
                                    </button>
                                    <div className="w-px bg-gray-200 h-6 mx-1"></div>
                                    <button
                                        // @ts-ignore
                                        onClick={() => { selectedObject.set('textAlign', 'left'); fabricCanvas.renderAll(); saveHistory(fabricCanvas); }}
                                        // @ts-ignore
                                        className={`p-2 rounded hover:bg-gray-100 ${selectedObject.textAlign === 'left' ? 'bg-gray-100 text-blue-600' : 'text-gray-600'}`}
                                        title="Align Left"
                                    >
                                        <AlignLeft className="w-4 h-4" />
                                    </button>
                                    <button
                                        // @ts-ignore
                                        onClick={() => { selectedObject.set('textAlign', 'center'); fabricCanvas.renderAll(); saveHistory(fabricCanvas); }}
                                        // @ts-ignore
                                        className={`p-2 rounded hover:bg-gray-100 ${selectedObject.textAlign === 'center' ? 'bg-gray-100 text-blue-600' : 'text-gray-600'}`}
                                        title="Align Center"
                                    >
                                        <AlignCenter className="w-4 h-4" />
                                    </button>
                                    <button
                                        // @ts-ignore
                                        onClick={() => { selectedObject.set('textAlign', 'right'); fabricCanvas.renderAll(); saveHistory(fabricCanvas); }}
                                        // @ts-ignore
                                        className={`p-2 rounded hover:bg-gray-100 ${selectedObject.textAlign === 'right' ? 'bg-gray-100 text-blue-600' : 'text-gray-600'}`}
                                        title="Align Right"
                                    >
                                        <AlignRight className="w-4 h-4" />
                                    </button>
                                </>
                            )}

                            {/* @ts-ignore */}
                            {selectedObject.type === 'image' && (
                                <button
                                    onClick={handleCropClick}
                                    className="p-2 hover:bg-gray-100 rounded text-gray-900 flex items-center gap-2 text-sm font-medium"
                                    title="Crop Image"
                                >
                                    <CropIcon className="w-4 h-4" />
                                    Crop
                                </button>
                            )}

                            <button
                                onClick={deleteSelectedElement}
                                className="p-2 hover:bg-red-50 text-red-600 rounded"
                                title="Delete"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Crop Modal for Existing Images */}
                {isCropModalOpen && cropImageSrc && (
                    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
                        <div className="bg-white rounded-xl w-full max-w-2xl my-8 flex flex-col shadow-2xl">
                            <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-white z-20 rounded-t-xl">
                                <h3 className="font-bold text-lg">Crop Image</h3>
                                <button onClick={() => setIsCropModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="relative bg-gray-900 flex items-center justify-center p-4 min-h-[300px]">
                                <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center', transition: 'transform 0.1s', minWidth: 'min-content', minHeight: 'min-content' }}>
                                    <div className="relative">
                                        <ReactCrop
                                            crop={crop}
                                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                                            onComplete={(c) => setCompletedCrop(c)}
                                            aspect={aspect}
                                        >
                                            <img
                                                ref={imgRef}
                                                src={cropImageSrc}
                                                alt="Crop me"
                                                className="max-h-[70vh] object-contain"
                                                crossOrigin="anonymous"
                                                style={{ maxWidth: '100%' }}
                                            />
                                        </ReactCrop>

                                        {/* Shape Preview Overlay */}
                                        {completedCrop && imgRef.current && cropShape !== 'rectangle' && (
                                            <svg
                                                style={{
                                                    position: 'absolute',
                                                    left: `${completedCrop.x}px`,
                                                    top: `${completedCrop.y}px`,
                                                    width: `${completedCrop.width}px`,
                                                    height: `${completedCrop.height}px`,
                                                    pointerEvents: 'none',
                                                    zIndex: 10
                                                }}
                                            >
                                                <defs>
                                                    <mask id="shapeMask">
                                                        <rect width="100%" height="100%" fill="white" />
                                                        {cropShape === 'circle' && (
                                                            <circle
                                                                cx={completedCrop.width / 2}
                                                                cy={completedCrop.height / 2}
                                                                r={Math.min(completedCrop.width, completedCrop.height) / 2}
                                                                fill="black"
                                                            />
                                                        )}
                                                        {cropShape === 'star' && (() => {
                                                            const centerX = completedCrop.width / 2;
                                                            const centerY = completedCrop.height / 2;
                                                            const outerRadius = Math.min(completedCrop.width, completedCrop.height) / 2;
                                                            const innerRadius = outerRadius * 0.5;
                                                            const points = 5;
                                                            let pathData = '';
                                                            for (let i = 0; i < points * 2; i++) {
                                                                const radius = i % 2 === 0 ? outerRadius : innerRadius;
                                                                const angle = (i * Math.PI) / points - Math.PI / 2;
                                                                const x = centerX + radius * Math.cos(angle);
                                                                const y = centerY + radius * Math.sin(angle);
                                                                pathData += `${i === 0 ? 'M' : 'L'} ${x} ${y} `;
                                                            }
                                                            pathData += 'Z';
                                                            return <path d={pathData} fill="black" />;
                                                        })()}
                                                    </mask>
                                                </defs>
                                                <rect
                                                    width="100%"
                                                    height="100%"
                                                    fill="rgba(0, 0, 0, 0.5)"
                                                    mask="url(#shapeMask)"
                                                />
                                                {cropShape === 'circle' && (
                                                    <circle
                                                        cx={completedCrop.width / 2}
                                                        cy={completedCrop.height / 2}
                                                        r={Math.min(completedCrop.width, completedCrop.height) / 2}
                                                        fill="none"
                                                        stroke="#3b82f6"
                                                        strokeWidth="2"
                                                        strokeDasharray="5,5"
                                                    />
                                                )}
                                                {cropShape === 'star' && (() => {
                                                    const centerX = completedCrop.width / 2;
                                                    const centerY = completedCrop.height / 2;
                                                    const outerRadius = Math.min(completedCrop.width, completedCrop.height) / 2;
                                                    const innerRadius = outerRadius * 0.5;
                                                    const points = 5;
                                                    let pathData = '';
                                                    for (let i = 0; i < points * 2; i++) {
                                                        const radius = i % 2 === 0 ? outerRadius : innerRadius;
                                                        const angle = (i * Math.PI) / points - Math.PI / 2;
                                                        const x = centerX + radius * Math.cos(angle);
                                                        const y = centerY + radius * Math.sin(angle);
                                                        pathData += `${i === 0 ? 'M' : 'L'} ${x} ${y} `;
                                                    }
                                                    pathData += 'Z';
                                                    return (
                                                        <path
                                                            d={pathData}
                                                            fill="none"
                                                            stroke="#3b82f6"
                                                            strokeWidth="2"
                                                            strokeDasharray="5,5"
                                                        />
                                                    );
                                                })()}
                                            </svg>
                                        )}

                                        {/* Border Radius Preview for Rectangle */}
                                        {completedCrop && imgRef.current && cropShape === 'rectangle' && borderRadius > 0 && (
                                            <svg
                                                style={{
                                                    position: 'absolute',
                                                    left: `${completedCrop.x}px`,
                                                    top: `${completedCrop.y}px`,
                                                    width: `${completedCrop.width}px`,
                                                    height: `${completedCrop.height}px`,
                                                    pointerEvents: 'none',
                                                    zIndex: 10
                                                }}
                                            >
                                                <rect
                                                    width="100%"
                                                    height="100%"
                                                    rx={`${borderRadius}%`}
                                                    ry={`${borderRadius}%`}
                                                    fill="none"
                                                    stroke="#3b82f6"
                                                    strokeWidth="2"
                                                    strokeDasharray="5,5"
                                                />
                                            </svg>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border-t flex flex-col gap-4 bg-white z-10 rounded-b-xl">
                                {/* Zoom Control */}
                                <div className="flex items-center gap-4">
                                    <span className="text-sm font-medium text-gray-700">Zoom:</span>
                                    <input
                                        type="range"
                                        min="0.5"
                                        max="3"
                                        step="0.1"
                                        value={zoom}
                                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                    />
                                    <span className="text-sm text-gray-500 w-12 text-right">{Math.round(zoom * 100)}%</span>
                                    <button
                                        onClick={() => setZoom(1)}
                                        className="text-xs text-blue-600 hover:text-blue-800"
                                    >
                                        Reset
                                    </button>
                                </div>

                                {/* Shape Selection */}
                                <div className="flex flex-col gap-2">
                                    <span className="text-sm font-medium text-gray-700">Crop Shape:</span>
                                    <div className="flex gap-2">
                                        {[
                                            { label: 'Rectangle', value: 'rectangle' as const, icon: '▭' },
                                            { label: 'Circle', value: 'circle' as const, icon: '●' },
                                            { label: 'Star', value: 'star' as const, icon: '★' },
                                        ].map((shape) => (
                                            <button
                                                key={shape.value}
                                                onClick={() => setCropShape(shape.value)}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${cropShape === shape.value
                                                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                                                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                                                    }`}
                                            >
                                                <span className="text-lg">{shape.icon}</span>
                                                {shape.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Border Radius Control (only for rectangle) */}
                                {cropShape === 'rectangle' && (
                                    <div className="flex items-center gap-4">
                                        <span className="text-sm font-medium text-gray-700">Border Radius:</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="50"
                                            step="1"
                                            value={borderRadius}
                                            onChange={(e) => setBorderRadius(parseInt(e.target.value))}
                                            className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                        <span className="text-sm text-gray-500 w-12 text-right">{borderRadius}%</span>
                                        <button
                                            onClick={() => setBorderRadius(0)}
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            Reset
                                        </button>
                                    </div>
                                )}

                                {/* Aspect Ratio Controls */}
                                <div className="flex gap-2 overflow-x-auto pb-2">
                                    {[
                                        { label: 'Free', value: undefined },
                                        { label: '1:1', value: 1 },
                                        { label: '4:3', value: 4 / 3 },
                                        { label: '3:4', value: 3 / 4 },
                                        { label: '16:9', value: 16 / 9 },
                                        { label: '9:16', value: 9 / 16 },
                                    ].map((ratio) => (
                                        <button
                                            key={ratio.label}
                                            onClick={(e) => { e.preventDefault(); setAspect(ratio.value); }}
                                            className={`px-3 py-1 rounded-full text-xs font-medium border ${aspect === ratio.value
                                                ? 'bg-blue-100 border-blue-500 text-blue-700'
                                                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                                                }`}
                                        >
                                            {ratio.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex justify-end gap-2">
                                    <button
                                        onClick={() => setIsCropModalOpen(false)}
                                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleCropSave}
                                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    >
                                        Apply Crop
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <AddElementModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAddText={addText}
                onAddImage={addImage}
                onAddSticker={addSticker}
                initialTab={isTextEditModalOpen ? 'text' : 'text'}
            />

            {/* Text Edit Modal */}
            {isTextEditModalOpen && editingTextObject && (
                <AddElementModal
                    isOpen={isTextEditModalOpen}
                    onClose={() => {
                        setIsTextEditModalOpen(false);
                        setEditingTextObject(null);
                    }}
                    onAddText={handleTextUpdate}
                    onAddImage={() => { }} // Not used in edit mode
                    onAddSticker={() => { }} // Not used in edit mode
                    initialTab="text"
                    initialValues={{
                        // @ts-ignore
                        text: editingTextObject.text,
                        // @ts-ignore
                        color: typeof editingTextObject.fill === 'string' ? editingTextObject.fill : '#000000', // Handle gradient objects later if needed
                        // @ts-ignore
                        fontSize: editingTextObject.fontSize,
                        // @ts-ignore
                        fontFamily: editingTextObject.fontFamily,
                        // @ts-ignore
                        fontWeight: editingTextObject.fontWeight,
                        // @ts-ignore
                        fontStyle: editingTextObject.fontStyle,
                        // @ts-ignore
                        fieldName: editingTextObject.fieldName,
                        // @ts-ignore
                        fontUrl: editingTextObject.fontUrl,
                        // @ts-ignore
                        gradient: editingTextObject.gradient,
                    }}
                />
            )}

            {/* Floating Layers Panel Overlay */}
            {showLayersPanel && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-start p-4 pointer-events-none">
                    <div className="pointer-events-auto">
                        <LayersPanel
                            layers={layersList}
                            selectedLayerId={selectedLayerId}
                            onSelectLayer={handleSelectLayer}
                            onMoveLayer={handleMoveLayer}
                            onToggleVisibility={handleToggleLayerVisibility}
                            onDeleteLayer={handleDeleteLayer}
                            onClose={() => setShowLayersPanel(false)}
                            isOpen={showLayersPanel}
                        />
                    </div>
                </div>
            )}
        </div>
    );
});

export default FabricCanvas;
