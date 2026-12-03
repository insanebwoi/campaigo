"use client";

import React, { useEffect, useRef, useState } from "react";
import * as fabric from "fabric";
import { CampaignElement, ElementType } from "@/types";
import { uploadToStorage } from "@/lib/storage";
import { handleImageWithFallback, validateImage, formatBytes, IMAGE_CONFIG } from "@/lib/imageHandler";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import toast from "react-hot-toast";
import AddElementModal from "./AddElementModal";
import { Trash2, Undo, Redo, Copy, ClipboardPaste, Type, Crop as CropIcon, X, Grid as GridIcon, ZoomIn, ZoomOut, Maximize, AlignLeft, AlignCenter, AlignRight, Plus, Save, Download, Layers, Edit, Square, Circle, Star, Settings, Share2 } from "lucide-react";

/**
 * Resolves once a web font is ready to draw on a canvas (or after a 3s timeout).
 * Canvas text doesn't trigger font downloads or re-render when fonts arrive,
 * so text drawn too early sticks in a fallback font — including in exported PNGs.
 */
const ensureFontLoaded = async (family: string, weight: string = 'normal', style: string = 'normal') => {
    if (typeof document === 'undefined' || !document.fonts) return;
    try {
        await Promise.race([
            document.fonts.load(`${style} ${weight} 32px "${family}"`),
            new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
        fabric.cache.clearFontCache(family);
    } catch {
        // Unknown font: Fabric falls back to the browser default
    }
};
import LayersPanel from "./LayersPanel";
import StandardModal from "../common/StandardModal";

import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getCroppedImg } from '@/lib/cropImage';
import { BASE_WIDTH, BASE_HEIGHT, normalizeElement, denormalizeElement, needsMigration } from '@/lib/canvasCoordinates';

// Custom (non-Fabric) properties we hang on canvas objects. Fabric's clone()/toJSON() drop
// anything not listed explicitly, so every clone and history snapshot must include these.
const CUSTOM_PROPS = ['elementType', 'fieldName', 'id', 'fontUrl', 'gradient', 'cropShape', 'borderRadius'];
const HISTORY_PROPS = [...CUSTOM_PROPS, 'text', 'src', 'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'fill', 'textAlign', 'lockUniScaling'];

const newElementId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// The grid overlay is a helper object: never saved, listed as a layer or exported.
// @ts-ignore - custom property
const isGridObject = (obj: fabric.Object) => !!obj.isGrid;

/**
 * Clip path for shaped images. Fabric positions an object's clipPath relative to the
 * object's CENTRE, so shapes are centred at (0,0).
 */
const buildClipPath = (cropShape: string | undefined, borderRadius: number | undefined, width: number, height: number): fabric.Object | null => {
    if (cropShape === 'circle') {
        return new fabric.Circle({
            radius: Math.min(width, height) / 2,
            left: 0,
            top: 0,
            originX: 'center',
            originY: 'center',
        });
    }
    if (cropShape === 'star') {
        const outerRadius = Math.min(width, height) / 2;
        const innerRadius = outerRadius * 0.5;
        const points: { x: number; y: number }[] = [];
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / 5 - Math.PI / 2;
            points.push({ x: r * Math.cos(angle), y: r * Math.sin(angle) });
        }
        return new fabric.Polygon(points, {
            left: 0,
            top: 0,
            originX: 'center',
            originY: 'center',
        });
    }
    if ((!cropShape || cropShape === 'rectangle') && borderRadius && borderRadius > 0) {
        const radiusPixels = Math.min(width, height) * (borderRadius / 100);
        return new fabric.Rect({
            width,
            height,
            rx: radiusPixels,
            ry: radiusPixels,
            left: 0,
            top: 0,
            originX: 'center',
            originY: 'center',
        });
    }
    return null;
};

interface FabricCanvasProps {
    baseImageUrl: string;
    initialElements?: CampaignElement[];
    onSave: (elements: CampaignElement[], width: number, height: number, previewUrl?: string, silent?: boolean) => void;
    onExport: (dataUrl: string) => void;
    onSettings?: () => void;
    onShare?: () => void;
    onBaseImageChange?: (url: string) => void;
    readOnly?: boolean;
    isAutoSaving?: boolean;
    canvasWidth?: number;
    canvasHeight?: number;
}

export interface FabricCanvasHandle {
    download: () => void;
    getDataUrl: () => string | null;
    getCanvas: () => fabric.Canvas | null;
    save: (silent?: boolean) => void;
    isReady: () => boolean;
}

const FabricCanvas = React.forwardRef<FabricCanvasHandle, FabricCanvasProps>(({ baseImageUrl, initialElements = [], onSave, onExport, onSettings, onShare, onBaseImageChange, readOnly = false, canvasWidth, canvasHeight }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user } = useAuth();
    const { isDark, theme } = useTheme();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const originalSize = useRef<{ width: number; height: number } | null>(null);
    const baseScale = useRef(1); // Scale factor between original image and builder canvas

    // History State
    const [history, setHistory] = useState<string[]>([]);
    const [historyStep, setHistoryStep] = useState<number>(-1);
    // Refs are the source of truth so back-to-back saveHistory calls (and Fabric events fired
    // during loadFromJSON) never read a stale step/flag from a render closure.
    const historyRef = useRef<string[]>([]);
    const historyStepRef = useRef(-1);
    const isHistoryProcessingRef = useRef(false);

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
    const [isSaving, setIsSaving] = useState(false);
    const [showSaveSuccess, setShowSaveSuccess] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    // Track pending image loads for readOnly mode
    const pendingImageLoads = useRef<number>(0);
    const [imagesReady, setImagesReady] = useState(true);

    // Base image loaded and originalSize known: element layout must wait for this,
    // otherwise normalised (0-1) coordinates are expanded against the 800x600 placeholder canvas.
    const [baseReady, setBaseReady] = useState(false);
    const baseReadyRef = useRef(false);
    // Canvas instance whose initial elements have been laid out (prevents duplicate creation)
    const layoutDoneRef = useRef<fabric.Canvas | null>(null);
    // Async element creations (text awaiting fonts, images) still in flight from the initial layout
    const pendingLayoutRef = useRef(0);
    // Latest elements prop, read by async creations that finish after the prop has changed
    const latestElementsRef = useRef<CampaignElement[]>(initialElements);
    latestElementsRef.current = initialElements;
    // Per-element token so only the most recent image swap for an element is applied
    const imageLoadTokens = useRef<Record<string, { token: number; src: string; pending: boolean }>>({});

    // Check for mobile on mount
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Helper to load images securely with CORS
    const loadImageSecurely = (url: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
            const img = new Image();

            // Only set crossOrigin for remote URLs, NOT for blob: or data: URLs
            // Blob and data URLs don't need CORS and can fail if crossOrigin is set
            const isLocalUrl = url.startsWith('blob:') || url.startsWith('data:');
            if (!isLocalUrl) {
                img.crossOrigin = "anonymous";
            }

            img.onload = () => resolve(img);
            img.onerror = (e) => {
                console.error("Error loading image:", url.substring(0, 100), e);
                reject(e);
            };

            // Set src AFTER setting crossOrigin and event handlers
            img.src = url;
        });
    };

    useEffect(() => {
        if (!canvasRef.current || !containerRef.current) return;

        let isDisposed = false;
        baseReadyRef.current = false;
        setBaseReady(false);
        const markBaseReady = () => {
            if (isDisposed) return;
            baseReadyRef.current = true;
            setBaseReady(true);
        };
        const canvas = new fabric.Canvas(canvasRef.current, {
            width: canvasWidth || 800,
            height: canvasHeight || 600,
            backgroundColor: "#f3f4f6",
            fireRightClick: true,
            stopContextMenu: true,
        });

        if (canvasWidth && canvasHeight) {
            originalSize.current = { width: canvasWidth, height: canvasHeight };
        }

        setFabricCanvas(canvas);

        const initCanvas = async () => {
            if (baseImageUrl) {
                try {
                    const imgElement = await loadImageSecurely(baseImageUrl);
                    if (isDisposed) return;

                    const img = new fabric.FabricImage(imgElement);

                    // Get natural image dimensions
                    const naturalWidth = imgElement.naturalWidth || 1200;
                    const naturalHeight = imgElement.naturalHeight || 800;

                    // Calculate scale and final canvas dimensions
                    // Canvas will exactly match the scaled image size
                    let scale;

                    if (canvasWidth && canvasHeight) {
                        // Calculate a scale that fits image within the provided dimensions
                        const scaleX = Number(canvasWidth) / naturalWidth;
                        const scaleY = Number(canvasHeight) / naturalHeight;
                        scale = Math.min(scaleX, scaleY);
                    } else {
                        // New project - limit max width
                        const maxWidth = 1200;
                        scale = (naturalWidth > maxWidth) ? maxWidth / naturalWidth : 1;
                    }

                    // Set canvas dimensions to EXACTLY match the scaled image
                    const width = naturalWidth * scale;
                    const height = naturalHeight * scale;

                    baseScale.current = scale;
                    originalSize.current = { width, height };

                    // @ts-ignore
                    if (canvas.destroyed) return;

                    canvas.setDimensions({ width, height });

                    // Image fills the entire canvas (no offset since canvas = image size)
                    img.set({
                        scaleX: scale,
                        scaleY: scale,
                        selectable: false,
                        evented: false,
                        left: 0,
                        top: 0,
                        originX: 'left',
                        originY: 'top',
                        // @ts-ignore
                        isBackground: true
                    });

                    // In Fabric 6, we should set the background image this way for reliability
                    canvas.set({ backgroundImage: img });
                    canvas.requestRenderAll();
                    saveHistory(canvas);
                    markBaseReady();
                } catch (error) {
                    console.error("Error initializing canvas:", error);
                    if (!isDisposed) toast.error("Failed to load image");
                    // Still lay out elements (against the current canvas size) so nothing is lost
                    markBaseReady();
                }
            } else {
                markBaseReady();
            }
        };

        initCanvas();

        return () => {
            isDisposed = true;
            canvas.dispose();
            setFabricCanvas(null);
        };
    }, [baseImageUrl]);

    // Redraw text whenever a web font finishes loading (covers newly added elements and font changes)
    useEffect(() => {
        if (!fabricCanvas || typeof document === 'undefined' || !document.fonts) return;
        const handleFontsLoaded = () => {
            fabric.cache.clearFontCache();
            fabricCanvas.getObjects().forEach((obj) => {
                if (obj instanceof fabric.Textbox) {
                    obj.initDimensions();
                    obj.setCoords();
                }
            });
            fabricCanvas.requestRenderAll();
        };
        document.fonts.addEventListener('loadingdone', handleFontsLoaded);
        return () => document.fonts.removeEventListener('loadingdone', handleFontsLoaded);
    }, [fabricCanvas]);

    // Responsive Resize
    useEffect(() => {
        const handleResize = () => {
            if (!fabricCanvas || !originalSize.current || readOnly) return;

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
        if (isHistoryProcessingRef.current) return;

        try {
            // toObject, not toJSON: Fabric v6's toJSON() ignores the property list, which dropped
            // fieldName/id/etc. from snapshots so Undo wiped field names (and autosave saved that)
            const json = JSON.stringify(canvas.toObject(HISTORY_PROPS));
            const step = historyStepRef.current;
            // Explicit saveHistory calls and the object:added/removed listener often record the
            // same state back to back; keep one entry so a single Undo always does something.
            if (historyRef.current[step] === json) return;
            const newHistory = historyRef.current.slice(0, step + 1);
            newHistory.push(json);
            historyRef.current = newHistory;
            historyStepRef.current = step + 1;
            setHistory(newHistory);
            setHistoryStep(step + 1);
        } catch (e) {
            console.error("Failed to save history", e);
        }
    };

    // Run several canvas mutations (e.g. remove + add) and record them as ONE history step
    const batchHistory = (fn: () => void) => {
        const wasProcessing = isHistoryProcessingRef.current;
        isHistoryProcessingRef.current = true;
        try {
            fn();
        } finally {
            isHistoryProcessingRef.current = wasProcessing;
        }
        if (fabricCanvas) saveHistory(fabricCanvas);
    };

    const restoreHistory = (targetStep: number) => {
        if (!fabricCanvas || isHistoryProcessingRef.current) return;
        const json = historyRef.current[targetStep];

        // Safety check - ensure json exists before parsing
        if (!json) {
            console.warn('No history state found for step:', targetStep);
            return;
        }

        isHistoryProcessingRef.current = true;
        fabricCanvas.loadFromJSON(JSON.parse(json)).then(() => {
            fabricCanvas.renderAll();
            historyStepRef.current = targetStep;
            setHistoryStep(targetStep);
            // The grid is excluded from snapshots, so loadFromJSON removed it
            setShowGrid(false);
            syncLayersFromCanvas();
        }).catch((err) => {
            console.error('Failed to load history state:', err);
        }).finally(() => {
            isHistoryProcessingRef.current = false;
        });
    };

    const undo = () => {
        if (historyStepRef.current <= 0) return;
        restoreHistory(historyStepRef.current - 1);
    };

    const redo = () => {
        if (historyStepRef.current >= historyRef.current.length - 1) return;
        restoreHistory(historyStepRef.current + 1);
    };

    // Copy & Paste
    const copy = () => {
        if (!fabricCanvas) return;
        const activeObject = fabricCanvas.getActiveObject();
        if (activeObject) {
            // Include our custom props, otherwise the copy loses elementType/src mapping, fieldName, shape...
            activeObject.clone(CUSTOM_PROPS).then((cloned: any) => {
                setClipboard(cloned);
                toast.success("Copied to clipboard");
            });
        }
    };

    const paste = () => {
        if (!fabricCanvas || !clipboard) return;
        clipboard.clone(CUSTOM_PROPS).then((clonedObj: any) => {
            fabricCanvas.discardActiveObject();
            clonedObj.set({
                left: clonedObj.left + 10,
                top: clonedObj.top + 10,
                evented: true,
            });
            // Fabric 6 reports ActiveSelection's type as 'activeselection'
            batchHistory(() => {
                if (clonedObj.type === 'activeselection') {
                    clonedObj.canvas = fabricCanvas;
                    clonedObj.forEachObject((obj: any) => {
                        obj.id = newElementId(obj.elementType || 'el');
                        fabricCanvas.add(obj);
                    });
                    clonedObj.setCoords();
                } else {
                    clonedObj.id = newElementId(clonedObj.elementType || 'el');
                    fabricCanvas.add(clonedObj);
                }
                fabricCanvas.setActiveObject(clonedObj);
            });
            fabricCanvas.requestRenderAll();
        });
    };

    // Layer Management Functions
    const syncLayersFromCanvas = () => {
        if (!fabricCanvas) return;

        const objects = fabricCanvas.getObjects();
        const newLayers = objects.map((obj, index) => ({ obj, index })).filter(({ obj }) => !isGridObject(obj)).map(({ obj, index }) => {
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
            // Hidden objects are skipped on save, so record the change to trigger an auto-save
            saveHistory(fabricCanvas);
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
            // The builder is hidden behind the "Desktop Only" notice on narrow screens
            if (window.innerWidth < 768) return;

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
                        // One history step for the whole deletion
                        batchHistory(() => {
                            activeObjects.forEach((obj) => {
                                fabricCanvas.remove(obj);
                            });
                            fabricCanvas.discardActiveObject();
                        });
                        fabricCanvas.requestRenderAll();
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

    // Find the canvas object for an element: by id, falling back to fieldName (image placeholders)
    const findElementObject = (canvas: fabric.Canvas, el: CampaignElement) => {
        const objects = canvas.getObjects();
        // @ts-ignore
        let obj = objects.find(o => o.id === el.id);
        if (!obj && el.fieldName) {
            obj = objects.find(o => (o as any).fieldName === el.fieldName);
        }
        return obj;
    };

    // readOnly: replace an image field's placeholder (or previous image) with el.src.
    // Only the most recent request per element is applied, and the target object is looked up
    // when the load finishes, so overlapping uploads can't leave a stale image on the canvas.
    const swapFieldImage = (canvas: fabric.Canvas, el: CampaignElement) => {
        const src = el.src;
        if (!src) return;
        const inFlight = imageLoadTokens.current[el.id];
        const current = findElementObject(canvas, el);
        // @ts-ignore
        const currentSrc = current && current.getSrc ? current.getSrc() : null;
        if (currentSrc && currentSrc === src) {
            // Already showing this image (e.g. visitor switched back): cancel any newer load in flight
            if (inFlight?.pending) imageLoadTokens.current[el.id] = { token: inFlight.token + 1, src, pending: false };
            return;
        }
        if (inFlight && inFlight.pending && inFlight.src === src) return; // already loading this src
        const token = (inFlight?.token || 0) + 1;
        imageLoadTokens.current[el.id] = { token, src, pending: true };

        pendingImageLoads.current++;
        setImagesReady(false);
        const finish = () => {
            pendingImageLoads.current--;
            if (pendingImageLoads.current <= 0) {
                pendingImageLoads.current = 0;
                setImagesReady(true);
            }
        };

        loadImageSecurely(src).then(imgElement => {
            const latest = imageLoadTokens.current[el.id];
            if (!latest || latest.token !== token) return; // superseded by a newer upload
            latest.pending = false;
            // @ts-ignore
            if (canvas.destroyed) return;
            const obj = findElementObject(canvas, el);
            if (!obj) return;

            const newImg = new fabric.FabricImage(imgElement);

            // Target dimensions come from the current object (placeholder or previous image), already in pixels
            // @ts-ignore
            const isCircle = obj.radius !== undefined;
            let targetWidth, targetHeight;

            if (isCircle) {
                // @ts-ignore
                targetWidth = (obj.radius || 75) * 2;
                // @ts-ignore
                targetHeight = (obj.radius || 75) * 2;
            } else {
                targetWidth = obj.width ? obj.width * (obj.scaleX || 1) : 150;
                targetHeight = obj.height ? obj.height * (obj.scaleY || 1) : 150;
            }

            const sourceWidth = newImg.width || 100;
            const sourceHeight = newImg.height || 100;

            // "Cover" fit: scale uniformly and crop the overflow from the centre, so photos of any
            // aspect ratio fill the slot without being stretched (and circles stay circles)
            const scale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
            const newImgWidth = Math.min(sourceWidth, targetWidth / scale);
            const newImgHeight = Math.min(sourceHeight, targetHeight / scale);
            const scaleX = scale;
            const scaleY = scale;

            // Circle placeholders use a centre origin
            let posLeft = obj.left || 0;
            let posTop = obj.top || 0;
            if (isCircle) {
                // @ts-ignore
                posLeft = (obj.left || 0) - (obj.radius || 0);
                // @ts-ignore
                posTop = (obj.top || 0) - (obj.radius || 0);
            }

            newImg.set({
                left: posLeft,
                top: posTop,
                originX: 'left',
                originY: 'top',
                cropX: (sourceWidth - newImgWidth) / 2,
                cropY: (sourceHeight - newImgHeight) / 2,
                width: newImgWidth,
                height: newImgHeight,
                scaleX: scaleX,
                scaleY: scaleY,
                angle: obj.angle,
                selectable: false,
                evented: false,
            });

            // @ts-ignore - Copy custom properties
            newImg.elementType = el.type;
            // @ts-ignore
            newImg.fieldName = el.fieldName;
            // @ts-ignore
            newImg.id = el.id;
            // @ts-ignore - keep the saved stacking order for elements still being created
            newImg.__layoutOrder = obj.__layoutOrder;

            // @ts-ignore
            const cropShape = obj.cropShape || el.cropShape;
            // @ts-ignore
            const borderRadius = obj.borderRadius || el.borderRadius;
            const clipPath = buildClipPath(cropShape, borderRadius, newImgWidth, newImgHeight);
            if (clipPath) newImg.set({ clipPath });
            // @ts-ignore
            if (cropShape) newImg.cropShape = cropShape;
            // @ts-ignore
            if (borderRadius) newImg.borderRadius = borderRadius;

            // Keep the same stacking position as the object being replaced
            const index = canvas.getObjects().indexOf(obj);
            canvas.remove(obj);
            if (index >= 0) canvas.insertAt(index, newImg);
            else canvas.add(newImg);
            canvas.requestRenderAll();
        }).catch(err => {
            console.error('Failed to load image for canvas update:', err);
            const latest = imageLoadTokens.current[el.id];
            if (latest && latest.token === token) latest.pending = false;
        }).finally(finish);
    };

    // Load initial elements
    useEffect(() => {
        if (!fabricCanvas || !baseReady || !initialElements || initialElements.length === 0) return;

        // Elements already laid out on this canvas: in readOnly mode apply form updates to the existing objects
        if (layoutDoneRef.current === fabricCanvas) {
            if (readOnly) {
                initialElements.forEach(el => {
                    const obj = findElementObject(fabricCanvas, el);
                    if (!obj) return; // still being created; creation reads latestElementsRef
                    if (el.type === 'text' || el.type === 'number') {
                        // @ts-ignore
                        if (obj.text !== el.value) {
                            // @ts-ignore
                            obj.set('text', el.value || '');
                            fabricCanvas.requestRenderAll();
                        }
                    } else if ((el.type === 'image' || el.type === 'sticker') && el.src) {
                        // No-op when the object already shows el.src
                        swapFieldImage(fabricCanvas, el);
                    }
                });
            }
            return;
        }
        layoutDoneRef.current = fabricCanvas;

        // Get current canvas dimensions for denormalization
        // Normalized values are percentages (0-1) that should be applied to current canvas size
        const currentWidth = originalSize.current?.width || fabricCanvas.width || BASE_WIDTH;
        const currentHeight = originalSize.current?.height || fabricCanvas.height || BASE_HEIGHT;

        // Check if elements are in normalized format (values between 0 and ~2)
        // Legacy pixel format would have values > 2 for x, y positions
        const isNormalizedData = initialElements.length > 0 &&
            initialElements.every(el => {
                // If x or y is less than 2, it's likely normalized (percentage)
                // Pixel values would typically be > 10
                return (el.x !== undefined && el.x < 2) && (el.y !== undefined && el.y < 2);
            });

        // Helper function to convert normalized value to pixels
        const toPixels = (value: number, dimension: 'width' | 'height') => {
            if (!isNormalizedData) return value; // Legacy data, use as-is
            return dimension === 'width'
                ? value * currentWidth
                : value * currentHeight;
        };

        // Elements are created asynchronously (fonts, images), so insert each one at its saved
        // stacking position instead of in load-completion order.
        const addInOrder = (obj: fabric.Object, order: number) => {
            if (initialElements[order]?.hidden) obj.set('visible', false);
            // @ts-ignore
            obj.__layoutOrder = order;
            // @ts-ignore
            const index = fabricCanvas.getObjects().findIndex(o => typeof o.__layoutOrder === 'number' && o.__layoutOrder > order);
            if (index >= 0) fabricCanvas.insertAt(index, obj);
            else fabricCanvas.add(obj);
        };

        initialElements.forEach((el, order) => {
            // Layers hidden in the editor never appear on the public page or in visitors' images
            if (readOnly && el.hidden) return;
            // Denormalize element coordinates if necessary
            const pixelX = toPixels(el.x || 0, 'width');
            const pixelY = toPixels(el.y || 0, 'height');
            const pixelWidth = toPixels(el.width || 0, 'width');
            const pixelHeight = toPixels(el.height || 0, 'height');
            const pixelFontSize = isNormalizedData && el.fontSize
                ? el.fontSize * currentHeight
                : el.fontSize || 24;

            if (el.type === 'text' || el.type === 'number') {
                // Load custom font if fontUrl is provided
                pendingLayoutRef.current++;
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

                    // Wait for the web font so text isn't drawn (and exported) in a fallback font
                    await ensureFontLoaded(el.fontFamily || 'Roboto', el.fontWeight, el.fontStyle);

                    // @ts-ignore
                    if (fabricCanvas.destroyed) return;

                    // In readOnly mode the visitor may have typed while fonts were loading
                    const latestValue = readOnly
                        ? (latestElementsRef.current.find(e => e.id === el.id)?.value ?? el.value)
                        : el.value;

                    const textbox = new fabric.Textbox(latestValue || '', {
                        left: pixelX,
                        top: pixelY,
                        width: pixelWidth || 200,
                        fontSize: pixelFontSize,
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
                            x2: Math.cos(angleRad) * (pixelWidth || 200),
                            y2: Math.sin(angleRad) * pixelFontSize,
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
                    textbox.id = el.id;
                    addInOrder(textbox, order);
                    fabricCanvas.requestRenderAll();
                };

                loadFont()
                    .catch(err => console.error('Failed to create text element', err))
                    .finally(() => { pendingLayoutRef.current--; });
            } else if (readOnly && el.type === 'image' && el.fieldName) {
                // readOnly (public page) image field: draw a placeholder immediately, then swap in
                // el.src (visitor upload / URL prefill / sample) once it loads. On failure the placeholder stays.
                {
                    // Use exact saved dimensions from the element
                    const placeholderWidth = pixelWidth || 150;
                    const placeholderHeight = pixelHeight || 150;

                    // Calculate border radius in pixels (same formula as used for actual images)
                    const radiusPixels = el.borderRadius
                        ? Math.min(placeholderWidth, placeholderHeight) * (el.borderRadius / 100)
                        : 0;

                    // Use circle for circle cropShape
                    if (el.cropShape === 'circle') {
                        const radius = Math.min(placeholderWidth, placeholderHeight) / 2;
                        const placeholder = new fabric.Circle({
                            left: pixelX + placeholderWidth / 2,
                            top: pixelY + placeholderHeight / 2,
                            radius: radius,
                            fill: '#e5e7eb', // Full opacity light gray
                            stroke: '#9ca3af',
                            strokeWidth: 2,
                            strokeDashArray: [6, 4],
                            originX: 'center',
                            originY: 'center',
                            selectable: false,
                            evented: false,
                        });
                        // @ts-ignore
                        placeholder.elementType = 'image';
                        // @ts-ignore
                        placeholder.fieldName = el.fieldName;
                        // @ts-ignore
                        placeholder.id = el.id;
                        // @ts-ignore
                        placeholder.cropShape = el.cropShape;
                        // @ts-ignore
                        placeholder.borderRadius = el.borderRadius;
                        fabricCanvas.add(placeholder);
                    } else {
                        // Rectangle or rounded rectangle
                        const placeholder = new fabric.Rect({
                            left: pixelX,
                            top: pixelY,
                            width: placeholderWidth,
                            height: placeholderHeight,
                            fill: '#e5e7eb', // Full opacity light gray
                            stroke: '#9ca3af',
                            strokeWidth: 2,
                            strokeDashArray: [6, 4],
                            rx: radiusPixels,
                            ry: radiusPixels,
                            selectable: false,
                            evented: false,
                        });
                        // @ts-ignore
                        placeholder.elementType = 'image';
                        // @ts-ignore
                        placeholder.fieldName = el.fieldName;
                        // @ts-ignore
                        placeholder.id = el.id;
                        // @ts-ignore
                        placeholder.cropShape = el.cropShape;
                        // @ts-ignore
                        placeholder.borderRadius = el.borderRadius;
                        addInOrder(placeholder, order);
                    }
                    if (el.src) swapFieldImage(fabricCanvas, el);
                }
            } else if ((el.type === 'image' || el.type === 'sticker') && el.src) {
                {
                    // Normal loading for builder or stickers without fieldName
                    pendingLayoutRef.current++;
                    loadImageSecurely(el.src).then(imgElement => {
                        // @ts-ignore
                        if (fabricCanvas.destroyed) return;
                        const img = new fabric.FabricImage(imgElement);

                        // Calculate scale based on saved dimensions vs original dimensions
                        const scaleX = (pixelWidth && img.width) ? pixelWidth / img.width : 0.5;
                        const scaleY = (pixelHeight && img.height) ? pixelHeight / img.height : 0.5;

                        img.set({
                            left: pixelX,
                            top: pixelY,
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
                        img.elementType = el.type;
                        // @ts-ignore
                        img.fieldName = el.fieldName;
                        // @ts-ignore
                        if (el.cropShape) img.cropShape = el.cropShape;
                        // @ts-ignore
                        if (el.borderRadius) img.borderRadius = el.borderRadius;

                        // @ts-ignore
                        img.id = el.id;

                        // Apply clip path for shaped images
                        const clipPath = buildClipPath(el.cropShape, el.borderRadius, img.width || 100, img.height || 100);
                        if (clipPath) img.set({ clipPath, originX: 'left', originY: 'top', left: pixelX, top: pixelY });

                        addInOrder(img, order);
                    }).catch(err => console.error("Failed to load initial image element", err))
                        .finally(() => { pendingLayoutRef.current--; });
                }
            }
        });

        fabricCanvas.renderAll();
        // Delay history save to ensure images are loaded
        setTimeout(() => saveHistory(fabricCanvas), 500);
    }, [fabricCanvas, initialElements, baseReady]);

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

    const addImage = (url: string, fieldName: string, shape?: { cropShape?: 'rectangle' | 'circle' | 'star'; borderRadius?: number }) => {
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
            // Remember the crop shape so the public page shapes the visitor's photo the same way
            if (shape?.cropShape && shape.cropShape !== 'rectangle') {
                // @ts-ignore
                img.cropShape = shape.cropShape;
            } else if (shape?.borderRadius && shape.borderRadius > 0) {
                // @ts-ignore
                img.borderRadius = shape.borderRadius;
            }
            // Same clip path the loader applies on reload, so the editor matches the saved result
            // @ts-ignore
            const clipPath = buildClipPath(img.cropShape, img.borderRadius, img.width || 100, img.height || 100);
            if (clipPath) img.set({ clipPath });
            // @ts-ignore - Assign unique ID
            img.id = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            fabricCanvas.add(img);
            fabricCanvas.setActiveObject(img);
            saveHistory(fabricCanvas);

            // Automatically prompt for metadata when image is added if it's a new design
            setTimeout(() => handleSave(false), 500);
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

            // Silent sync
            setTimeout(() => handleSave(true), 500);
        }).catch(err => {
            console.error("Failed to add sticker", err);
            toast.error("Failed to add sticker");
        });
    };

    const deleteSelectedElement = () => {
        if (!fabricCanvas) return;
        const activeObjects = fabricCanvas.getActiveObjects();
        if (activeObjects.length) {
            // One history step for the whole deletion
            batchHistory(() => {
                activeObjects.forEach((obj) => {
                    fabricCanvas.remove(obj);
                });
                fabricCanvas.discardActiveObject();
            });
            fabricCanvas.requestRenderAll();
            toast.success("Element deleted");
        } else {
            toast("Select an element to delete", { icon: 'ℹ️' });
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && user) {
            const file = e.target.files[0];

            // Quick validation for file type
            const validation = validateImage(file);
            if (!validation.valid && validation.error?.type === 'invalid_type') {
                toast.error(validation.error?.message || 'Invalid image file');
                return;
            }

            // Warn if large (will be compressed)
            if (!validation.valid && validation.error?.type === 'size_exceeded') {
                toast(`Compressing large image...`, { icon: '🔄' });
            }

            const toastId = toast.loading("Uploading...");

            try {
                // Validate image loads properly first
                const tempImg = new Image();
                tempImg.crossOrigin = "anonymous";

                await new Promise<void>((resolve, reject) => {
                    tempImg.onload = () => resolve();
                    tempImg.onerror = () => reject(new Error("Failed to load image"));
                    tempImg.src = URL.createObjectURL(file);
                });

                // Clean up temp URL
                URL.revokeObjectURL(tempImg.src);

                // Always upload to storage for persistent URL (critical for public links)
                const result = await uploadToStorage(file, `/user-uploads/${user.uid}/elements/`);

                // Add image to canvas with persistent URL
                addImage(result.url, "Uploaded Image");
                toast.success("Image added!", { id: toastId });
            } catch (error: any) {
                console.error("Image processing error:", error);
                toast.error(error.message || "Failed to process image", { id: toastId });
            } finally {
                if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                }
            }
        }
    };

    // Logical (scene) size of the design: the scaled base image. Object coordinates live in this
    // space regardless of the editor's zoom / viewport.
    const getLogicalSize = () => {
        const zoom = fabricCanvas?.getZoom() || 1;
        return {
            width: originalSize.current?.width || (fabricCanvas?.width || 800) / zoom,
            height: originalSize.current?.height || (fabricCanvas?.height || 600) / zoom,
        };
    };

    // Render a scene-space region at `scale` output pixels per scene pixel, independent of the
    // current zoom/viewport, without helper objects (grid).
    const renderLogicalRegion = (scale: number, quality: number, region?: { left: number; top: number; width: number; height: number }) => {
        if (!fabricCanvas) return null;
        const zoom = fabricCanvas.getZoom() || 1;
        const vpt = fabricCanvas.viewportTransform;
        const r = region || { left: 0, top: 0, ...getLogicalSize() };
        return fabricCanvas.toDataURL({
            format: 'png',
            quality,
            // toDataURL's left/top/width/height are viewport pixels; convert from scene space
            multiplier: scale / zoom,
            left: vpt[4] + r.left * zoom,
            top: vpt[5] + r.top * zoom,
            width: r.width * zoom,
            height: r.height * zoom,
            filter: (obj) => !isGridObject(obj as fabric.Object),
        });
    };

    const handleSave = (silent = false) => {
        if (!fabricCanvas) return;
        if (!silent) setIsSaving(true);

        try {
            // Skip the grid helper. Hidden layers are saved with hidden: true, so they stay in the
            // editor (and can be shown again) but the public page leaves them out.
            const objects = fabricCanvas.getObjects().filter(obj => !isGridObject(obj));

            // Normalise against the logical design size. Object coordinates are scene coordinates,
            // so they must NOT be divided by the editor zoom.
            const { width: canvasWidth, height: canvasHeight } = getLogicalSize();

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

                // Scene-space pixel coordinates (independent of zoom)
                let x = obj.left || 0;
                let y = obj.top || 0;
                if (obj.originX === 'center') {
                    x = x - (obj.width ? obj.width * (obj.scaleX || 1) / 2 : 0);
                }
                if (obj.originY === 'center') {
                    y = y - (obj.height ? obj.height * (obj.scaleY || 1) / 2 : 0);
                }

                const pixelWidth = obj.width ? obj.width * (obj.scaleX || 1) : 0;
                const pixelHeight = obj.height ? obj.height * (obj.scaleY || 1) : 0;
                const pixelFontSize = (fontSizeValue || 24) * (obj.scaleY || 1);

                // Keep ids stable across saves (the viewer and layers panel look elements up by id)
                // @ts-ignore
                if (!obj.id) obj.id = `el-${Date.now()}-${index}`;
                const element: any = {
                    // @ts-ignore
                    id: obj.id,
                    type: type as ElementType,
                    // Store as NORMALIZED (percentage) values
                    x: x / canvasWidth,
                    y: y / canvasHeight,
                    width: pixelWidth / canvasWidth,
                    height: pixelHeight / canvasHeight,
                    rotation: obj.angle || 0,
                    fieldName: fieldNameValue,
                    ...(obj.visible === false ? { hidden: true } : {}),
                };

                if (type === 'text' || type === 'number') {
                    element.value = textValue;
                    // Normalize font size against canvas height
                    element.fontSize = pixelFontSize / canvasHeight;
                    element.color = colorValue;
                    element.textAlign = (obj as any).textAlign || 'left';
                    // @ts-ignore
                    element.lineHeight = obj.lineHeight || 1.16;
                    element.fontFamily = fontFamilyValue;
                    element.fontWeight = fontWeightValue;
                    element.fontStyle = fontStyleValue;
                    if (fontUrlValue) element.fontUrl = fontUrlValue;
                    if (gradientValue) element.gradient = gradientValue;
                }

                if (type === 'image' || type === 'sticker') {
                    element.src = srcValue;
                    // @ts-ignore
                    if (obj.cropShape) element.cropShape = obj.cropShape;
                    // @ts-ignore
                    if (obj.borderRadius) element.borderRadius = obj.borderRadius;
                }

                return element as CampaignElement;
            });

            // Generate Preview
            let previewUrl: string | undefined;

            // Only generate preview if not silent OR every 5th auto-save to save performance
            if (!silent || (historyStep % 5 === 0)) {
                try {
                    previewUrl = renderLogicalRegion(0.5, 0.8) || undefined;
                } catch (error) {
                    console.error("Preview failed:", error);
                }
            }

            const sanitizedElements = JSON.parse(JSON.stringify(elements));

            // Use actual canvas dimensions (from the base image) for consistent rendering
            const actualWidth = originalSize.current?.width || canvasWidth;
            const actualHeight = originalSize.current?.height || canvasHeight;
            onSave(sanitizedElements, actualWidth, actualHeight, previewUrl, silent);

            if (!silent) {
                // Show inline success animation instead of toast
                setShowSaveSuccess(true);
                setTimeout(() => setShowSaveSuccess(false), 2000);
                setIsSaving(false);
            }
        } catch (err) {
            console.error("Save failed:", err);
            if (!silent) {
                toast.error("Failed to save changes");
                setIsSaving(false);
            }
        }
    };

    // Ref to track last saved state to avoid redundant saves
    const lastSavedStateRef = useRef<string>("");

    // Auto-save Effect
    useEffect(() => {
        if (!fabricCanvas || readOnly) return;

        const timer = setTimeout(() => {
            // The current history snapshot covers every saved property (visibility, styles,
            // field names...), not just position/scale/text
            const stateStr = historyRef.current[historyStepRef.current] || JSON.stringify(fabricCanvas.getObjects().map(o => ({
                left: o.left,
                top: o.top,
                scaleX: o.scaleX,
                // @ts-ignore
                text: o.text
            })));

            if (stateStr !== lastSavedStateRef.current) {
                lastSavedStateRef.current = stateStr;
                handleSave(true);
            }
        }, 2000); // 2 seconds debounce

        return () => clearTimeout(timer);
    }, [historyStep, fabricCanvas, readOnly]);

    const handleExport = () => {
        if (!fabricCanvas) return;
        try {
            // 2x the original image resolution, regardless of the editor's zoom
            const scale = baseScale.current > 0 ? 2 / baseScale.current : 2;
            const dataUrl = renderLogicalRegion(scale, 1);
            if (!dataUrl) return;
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
        download: handleExport,
        getDataUrl: () => {
            if (!fabricCanvas) return null;
            try {
                // Export only the background image area, at 2x scene resolution
                const bgImage = fabricCanvas.backgroundImage as fabric.FabricImage | null;
                const region = bgImage ? {
                    left: bgImage.left || 0,
                    top: bgImage.top || 0,
                    width: (bgImage.width || 0) * (bgImage.scaleX || 1),
                    height: (bgImage.height || 0) * (bgImage.scaleY || 1),
                } : undefined;
                return renderLogicalRegion(2, 1, region);
            } catch (err) {
                console.error('getDataUrl failed:', err);
                return null;
            }
        },
        getCanvas: () => fabricCanvas,
        save: handleSave,
        // Ready once the base image is drawn, every initial element (incl. async text/images) exists,
        // and no field-image swaps are in flight
        isReady: () => baseReadyRef.current
            && (latestElementsRef.current.length === 0 || layoutDoneRef.current === fabricCanvas)
            && pendingLayoutRef.current === 0
            && imagesReady
            && pendingImageLoads.current === 0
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

    // Image Edit Modal State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editImageSrc, setEditImageSrc] = useState<string | null>(null);
    const [editFieldName, setEditFieldName] = useState("");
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

    const handleEditClick = () => {
        if (!selectedObject || selectedObject.type !== 'image') return;
        // @ts-ignore
        const src = selectedObject.getSrc();
        // @ts-ignore
        setEditImageSrc(src);
        // @ts-ignore
        setEditFieldName(selectedObject.fieldName || "");
        // @ts-ignore
        setCropShape(selectedObject.cropShape || 'rectangle');
        // @ts-ignore
        setBorderRadius(selectedObject.borderRadius || 0);
        setIsEditModalOpen(true);
        setAspect(undefined); // Reset to free crop
        setZoom(1); // Reset zoom
        // Don't reuse a pixel crop left over from a previous edit (different image/size)
        setCrop({ unit: '%', width: 90, height: 90, x: 5, y: 5 });
        setCompletedCrop(null);
    };

    const handleImageReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setEditImageSrc(event.target?.result as string);
                setCompletedCrop(null);
                // Reset crop when image changes
                setCrop({
                    unit: '%',
                    x: 10,
                    y: 10,
                    width: 80,
                    height: 80
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleEditSave = async () => {
        if (!editImageSrc || !selectedObject || !imgRef.current) {
            console.error("Missing required data for edit", { editImageSrc, selectedObject, imgRef: imgRef.current });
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

        // Show loading state
        const toastId = toast.loading("Processing image...");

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

            const croppedBlob = await getCroppedImg(editImageSrc, naturalCrop, cropShape, borderRadius);

            // Always use PNG for shaped images to preserve transparency
            const fileType = (cropShape !== 'rectangle' || borderRadius > 0) ? 'image/png' : 'image/jpeg';
            const fileExt = fileType === 'image/png' ? 'png' : 'jpg';

            // Store original position and size
            // @ts-ignore
            const originalLeft = selectedObject.left || 0;
            // @ts-ignore
            const originalTop = selectedObject.top || 0;
            // @ts-ignore
            const originalScaleX = selectedObject.scaleX || 1;
            // @ts-ignore
            const originalScaleY = selectedObject.scaleY || 1;
            // @ts-ignore
            const originalId = selectedObject.id;

            // UPLOAD FIRST to get persistent URL (this is key for public links!)
            toast.loading("Uploading...", { id: toastId });
            const croppedFile = new File([croppedBlob], `cropped-${Date.now()}.${fileExt}`, { type: fileType });
            const uploadResult = await uploadToStorage(croppedFile, `/user-uploads/${user?.uid}/elements/`);

            console.log("Image uploaded to:", uploadResult.url);

            // Now create the Fabric image with the permanent URL
            const newImg = await fabric.FabricImage.fromURL(uploadResult.url, {
                crossOrigin: 'anonymous'
            });

            if (!newImg || !fabricCanvas) {
                throw new Error("Failed to create image from uploaded URL");
            }

            // Copy properties from old object
            newImg.set({
                left: originalLeft,
                top: originalTop,
                scaleX: originalScaleX,
                scaleY: originalScaleY,
                angle: selectedObject.angle || 0,
                lockUniScaling: true,
            });
            newImg.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false });

            // Set custom properties
            // @ts-ignore
            newImg.elementType = selectedObject.elementType;
            // @ts-ignore
            newImg.fieldName = editFieldName;
            // @ts-ignore
            newImg.cropShape = cropShape;
            // @ts-ignore
            newImg.borderRadius = borderRadius;
            // @ts-ignore
            newImg.id = originalId;

            // Apply clip path for shaped images
            const clipPath = buildClipPath(cropShape, borderRadius, newImg.width || 100, newImg.height || 100);
            if (clipPath) newImg.set({ clipPath, originX: 'left', originY: 'top' });

            // Replace the old object at the same stacking position, as one history step
            const index = fabricCanvas.getObjects().indexOf(selectedObject);
            batchHistory(() => {
                fabricCanvas.remove(selectedObject);
                if (index >= 0) fabricCanvas.insertAt(index, newImg);
                else fabricCanvas.add(newImg);
            });
            fabricCanvas.setActiveObject(newImg);
            fabricCanvas.renderAll();

            // Update selectedObject reference
            setSelectedObject(newImg);

            toast.success("Image updated!", { id: toastId });
            setIsEditModalOpen(false);

        } catch (e) {
            console.error("Crop failed:", e);
            toast.error("Failed to crop image", { id: toastId });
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

        // Update custom properties. A non-custom font has no URL: clear it so the public page
        // doesn't register the old font file under the new family name.
        // @ts-ignore
        editingTextObject.fontUrl = fontUrl || undefined;
        // @ts-ignore
        editingTextObject.fieldName = fieldName;
        if (editingTextObject === selectedObject) setSelectedFieldName(fieldName);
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
        // Reset to 100% zoom
        setCanvasZoom(1);
        fabricCanvas.setZoom(1);
        fabricCanvas.renderAll();
    };

    // Auto zoom to fit on mount or when canvas is ready
    useEffect(() => {
        if (fabricCanvas) {
            // Short delay to ensure container dimensions are stable
            setTimeout(() => {
                handleZoomToFit();
            }, 300);
        }
    }, [fabricCanvas]);

    // Mobile: Show Desktop Only message (but allow rendering in readOnly mode for public page).
    // The builder stays mounted (hidden) underneath so the Fabric canvas survives crossing the
    // 768px breakpoint; unmounting the <canvas> would leave Fabric bound to a detached element.
    const showDesktopOnly = isMobile && !readOnly;
    const desktopOnlyNotice = showDesktopOnly ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center">
                <div className={`${theme.cardSolid} rounded-3xl border ${theme.border} p-8 max-w-sm mx-auto shadow-xl`}>
                    <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center`}>
                        <Layers className="w-10 h-10 text-amber-500" />
                    </div>
                    <h2 className={`text-xl font-bold ${theme.text} mb-3`}>
                        Desktop Only
                    </h2>
                    <p className={`${theme.textSecondary} mb-6 text-sm leading-relaxed`}>
                        The Campaign Builder is optimized for desktop screens. Please open this page on a computer for the best experience.
                    </p>
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'} text-xs font-semibold`}>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        Stay tuned for mobile version!
                    </div>
                </div>
            </div>
    ) : null;

    if (readOnly) {
        return (
            <div className="w-full flex items-center justify-center p-0">
                <div
                    ref={containerRef}
                    className={`border ${theme.border} shadow-xl rounded-lg ${isDark ? 'bg-gray-900' : 'bg-white'} inline-block overflow-hidden`}
                    onContextMenu={(e) => e.preventDefault()}
                >
                    <canvas ref={canvasRef} />
                </div>
            </div>
        );
    }

    return (
        <>
        {desktopOnlyNotice}
        <div
            className="flex flex-col md:flex-row gap-4 relative w-full max-w-6xl mx-auto p-2"
            style={showDesktopOnly ? { display: 'none' } : undefined}
        >
            {/* Mobile Bottom Toolbar - Compact utility tools */}
            <div className="md:hidden w-full flex flex-col gap-1 order-last">
                {/* Utility Operations Row (Zoom, Save, Export) */}
                <div className="grid grid-cols-5 gap-1.5 p-1.5 bg-black/5 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5">
                    <button
                        onClick={toggleGrid}
                        className={`p-1.5 ${showGrid ? (isDark ? 'bg-white/10 text-white' : 'bg-blue-50 text-blue-600') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-lg transition flex items-center justify-center`}
                        title="Toggle Grid"
                    >
                        <GridIcon className="w-3.5 h-3.5" />
                    </button>

                    <button
                        onClick={handleZoomOut}
                        className={`p-1.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Zoom Out"
                    >
                        <ZoomOut className="w-3.5 h-3.5" />
                    </button>

                    <button
                        onClick={handleZoomIn}
                        className={`p-1.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Zoom In"
                    >
                        <ZoomIn className="w-3.5 h-3.5" />
                    </button>

                    <button
                        onClick={handleZoomToFit}
                        className={`p-1.5 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-lg transition flex items-center justify-center`}
                        title="Fit to View"
                    >
                        <Maximize className="w-3.5 h-3.5" />
                    </button>

                    <button
                        onClick={() => onSettings?.()}
                        className={`p-1.5 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition-all duration-300 flex items-center justify-center hover:border-amber-500/50 hover:text-amber-500 hover:shadow-lg hover:shadow-amber-500/10 active:scale-90`}
                        title="Settings"
                    >
                        <Settings className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Mobile Floating Top Bar (Add, Layers, Undo/Redo, Copy/Paste) - Like Canva */}
            <div className="md:hidden fixed top-[84px] left-0 right-0 z-40 px-2 py-1.5">
                <div className="grid grid-cols-6 gap-1.5 p-1.5 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl rounded-xl border border-gray-200 dark:border-white/10 shadow-lg">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className={`p-2 ${theme.button} ${theme.buttonHover} rounded-lg transition shadow-sm flex items-center justify-center`}
                        title="Add Element"
                    >
                        <Plus className="w-4 h-4" />
                    </button>

                    <button
                        onClick={() => setShowLayersPanel(!showLayersPanel)}
                        className={`p-2 ${showLayersPanel ? (isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700') : `${theme.buttonSecondary} ${theme.textSecondary}`} border ${theme.border} rounded-lg transition flex items-center justify-center relative`}
                        title="Layers"
                    >
                        <Layers className="w-4 h-4" />
                        {layersList.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                                {layersList.length}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={undo}
                        disabled={historyStep <= 0}
                        className={`p-2 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Undo"
                    >
                        <Undo className="w-4 h-4" />
                    </button>

                    <button
                        onClick={redo}
                        disabled={historyStep >= history.length - 1}
                        className={`p-2 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Redo"
                    >
                        <Redo className="w-4 h-4" />
                    </button>

                    <button
                        onClick={copy}
                        className={`p-2 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition flex items-center justify-center`}
                        title="Copy"
                    >
                        <Copy className="w-4 h-4" />
                    </button>

                    <button
                        onClick={paste}
                        disabled={!clipboard}
                        className={`p-2 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg transition disabled:opacity-30 flex items-center justify-center`}
                        title="Paste"
                    >
                        <ClipboardPaste className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Left Sidebar - Elements Panel (Desktop only sidebar) */}
            <div className={`hidden md:flex w-56 flex-shrink-0 ${theme.cardSolid} rounded-2xl border ${theme.border} p-4 h-fit md:flex-col`}>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <h3 className={`flex text-sm font-semibold ${theme.text} items-center gap-2`}>
                            <Layers className="w-4 h-4" />
                            Elements
                        </h3>
                        {/* Success Animation Badge */}
                        {showSaveSuccess && (
                            <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-500 rounded-full">
                                    Saved!
                                </span>
                            </div>
                        )}
                    </div>
                    <div className={`p-1.5 rounded-lg transition-all ${isSaving ? 'bg-amber-500/10' : showSaveSuccess ? 'bg-emerald-500/10' : 'bg-gray-500/10'}`}>
                        {isSaving ? (
                            <Save className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                        ) : showSaveSuccess ? (
                            <div className="relative">
                                <Save className="w-3.5 h-3.5 text-emerald-500" />
                                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full animate-ping opacity-75"></div>
                                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full"></div>
                            </div>
                        ) : (
                            <Save className={`w-3.5 h-3.5 ${theme.textMuted}`} />
                        )}
                    </div>
                </div>
                {/* Desktop Layout - Full with labels */}
                <div className="hidden md:block space-y-2">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition shadow-sm text-sm`}
                    >
                        <Plus className="w-4 h-4" />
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
                            onClick={() => onSettings?.()}
                            className={`w-full group relative flex items-center gap-3 px-5 py-3.5 overflow-hidden rounded-2xl transition-all duration-300 shadow-xl hover:shadow-amber-500/20 active:scale-[0.98] ${isDark
                                ? 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/30 text-amber-400'
                                : 'bg-gradient-to-br from-amber-500 to-amber-600 text-white border border-amber-600'
                                }`}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                            <Settings className={`w-5 h-5 transition-transform duration-500 group-hover:rotate-90 ${isDark ? 'text-amber-400' : 'text-white'}`} />
                            <span className="relative z-10 text-sm font-bold tracking-tight uppercase">Settings</span>
                        </button>
                        <button
                            onClick={() => onShare?.()}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 ${isDark ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-emerald-600 text-white hover:bg-emerald-700'} rounded-xl font-medium transition text-sm`}
                        >
                            <Share2 className="w-4 h-4" />
                            Share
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
            </div>

            {/* Canvas Area (order-first on mobile to be above toolbar) */}
            <div className="flex-1 relative order-first md:order-2 flex items-center justify-center">
                <div
                    className={`relative w-full h-full min-h-[350px] md:min-h-[calc(100vh-150px)] rounded-2xl flex items-center justify-center overflow-hidden ${isDark ? 'bg-gray-800/50' : 'bg-gray-100/80'}`}
                    style={{
                        backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.05) 1px, transparent 1px)',
                        backgroundSize: '20px 20px'
                    }}
                >
                    <div
                        ref={containerRef}
                        className={`border ${theme.border} shadow-2xl rounded-lg ${isDark ? 'bg-gray-900' : 'bg-white'} overflow-hidden`}
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        <canvas ref={canvasRef} />
                    </div>

                    {/* Floating Toolbar - Hide in readOnly mode */}
                    {!readOnly && selectedObject && isToolbarVisible && (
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
                                    onClick={handleEditClick}
                                    className="p-2 hover:bg-gray-100 rounded text-gray-900 flex items-center gap-2 text-sm font-medium"
                                    title="Edit Image"
                                >
                                    <Edit className="w-4 h-4" />
                                    Edit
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

                {/* Edit Modal for Existing Images */}
                <StandardModal
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    title="Edit Image"
                >
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Left Side: Field Properties */}
                            <div className="space-y-4">
                                <div>
                                    <label className={`block text-sm font-medium ${theme.text} mb-1`}>Field Name / Label</label>
                                    <input
                                        type="text"
                                        value={editFieldName}
                                        onChange={(e) => setEditFieldName(e.target.value)}
                                        className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 ${theme.inputFocus} outline-none transition`}
                                        placeholder="e.g. Profile Image"
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium ${theme.text} mb-1`}>Replace Image</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageReplace}
                                        className={`w-full border ${theme.border} ${theme.card} rounded-xl px-4 py-2 text-sm cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold ${isDark ? 'file:bg-amber-500/20 file:text-amber-400' : 'file:bg-amber-50 file:text-amber-700'}`}
                                    />
                                </div>

                                {/* Crop Controls moved here for better organization on large screens */}
                                <div className="space-y-4 pt-2">
                                    {/* Shape Selection */}
                                    <div className="flex flex-col gap-2">
                                        <span className={`text-sm font-medium ${theme.text}`}>Crop Shape:</span>
                                        <div className="flex gap-2">
                                            {[
                                                { label: 'Rect', value: 'rectangle' as const, icon: Square },
                                                { label: 'Circle', value: 'circle' as const, icon: Circle },
                                                { label: 'Star', value: 'star' as const, icon: Star },
                                            ].map((shape) => (
                                                <button
                                                    key={shape.value}
                                                    onClick={() => setCropShape(shape.value)}
                                                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border transition ${cropShape === shape.value
                                                        ? isDark ? 'bg-amber-500/20 border-amber-500/50 text-amber-400' : 'bg-amber-50 border-amber-500 text-amber-700'
                                                        : `${theme.card} ${theme.border} ${theme.textSecondary} hover:${theme.bgSecondary}`
                                                        }`}
                                                >
                                                    <shape.icon className="w-4 h-4" />
                                                    {shape.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Border Radius Control */}
                                    {cropShape === 'rectangle' && (
                                        <div className="flex flex-col gap-2">
                                            <div className="flex justify-between items-center">
                                                <span className={`text-sm font-medium ${theme.text}`}>Border Radius:</span>
                                                <span className={`text-xs ${theme.textMuted}`}>{borderRadius}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="50"
                                                value={borderRadius}
                                                onChange={(e) => setBorderRadius(parseInt(e.target.value))}
                                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                                            />
                                        </div>
                                    )}

                                    {/* Aspect Ratio */}
                                    <div className="flex flex-col gap-2">
                                        <span className={`text-sm font-medium ${theme.text}`}>Aspect Ratio:</span>
                                        <div className="flex flex-wrap gap-2">
                                            {[
                                                { label: 'Free', value: undefined },
                                                { label: '1:1', value: 1 },
                                                { label: '4:3', value: 4 / 3 },
                                                { label: '16:9', value: 16 / 9 },
                                            ].map((ratio) => (
                                                <button
                                                    key={ratio.label}
                                                    onClick={() => setAspect(ratio.value)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${aspect === ratio.value
                                                        ? isDark ? 'bg-amber-500/20 border-amber-500/50 text-amber-400' : 'bg-amber-50 border-amber-500 text-amber-700'
                                                        : `${theme.card} ${theme.border} ${theme.textSecondary}`
                                                        }`}
                                                >
                                                    {ratio.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Side: Crop Interface */}
                            <div className="space-y-4">
                                <label className={`block text-sm font-medium ${theme.text}`}>Adjust Crop:</label>
                                <div className={`relative p-8 rounded-3xl border-2 border-dashed ${theme.border} ${isDark ? 'bg-[#0F0F12]' : 'bg-gray-50/50'} flex items-center justify-center min-h-[300px] overflow-hidden group transition-all duration-300 hover:border-amber-500/30`}>
                                    <div className="absolute top-4 left-4 flex items-center gap-2 z-20">
                                        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                                        <span className={`text-[10px] font-bold ${theme.textMuted} uppercase tracking-[0.2em]`}>Live Preview</span>
                                    </div>

                                    {/* Background Grid Pattern */}
                                    <div className={`absolute inset-0 opacity-[0.03] ${isDark ? 'invert' : ''} pointer-events-none`}
                                        style={{
                                            backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0V0zm10 10h10v10H10V10zM0 10h10v10H0V10z' fill='%23000' fill-opacity='.1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
                                            backgroundSize: '20px 20px'
                                        }}>
                                    </div>

                                    <style>{`
                                        .ReactCrop__selection, .ReactCrop__crop-selection {
                                            border-radius: ${cropShape === 'circle' ? '50%' : cropShape === 'star' ? '0' : `${borderRadius}%`} !important;
                                            ${cropShape === 'star' ? 'clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%) !important;' : ''}
                                            box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5) !important;
                                            overflow: hidden !important;
                                            border: 2px dashed rgba(255,255,255,0.8) !important;
                                        }
                                        .ReactCrop__drag-handle, .ReactCrop__handle {
                                            display: ${cropShape === 'rectangle' ? 'block' : 'none'} !important;
                                        }
                                    `}</style>
                                    <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center', transition: 'transform 0.1s' }} className="relative z-10">
                                        <div className="relative">
                                            {editImageSrc && (
                                                <ReactCrop
                                                    crop={crop}
                                                    onChange={(_, percentCrop) => setCrop(percentCrop)}
                                                    onComplete={(c) => setCompletedCrop(c)}
                                                    aspect={aspect}
                                                    circularCrop={cropShape === 'circle'}
                                                >
                                                    <img
                                                        ref={imgRef}
                                                        src={editImageSrc}
                                                        alt="Edit"
                                                        className="max-h-[50vh] object-contain rounded-sm"
                                                        crossOrigin="anonymous"
                                                    />
                                                </ReactCrop>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {/* Zoom Control */}
                                <div className="flex items-center gap-4">
                                    <ZoomOut className={`w-4 h-4 ${theme.textSecondary}`} />
                                    <input
                                        type="range"
                                        min="0.5"
                                        max="3"
                                        step="0.1"
                                        value={zoom}
                                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                                    />
                                    <ZoomIn className={`w-4 h-4 ${theme.textSecondary}`} />
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className={`flex justify-end gap-3 pt-6 border-t ${theme.border}`}>
                            <button
                                onClick={() => setIsEditModalOpen(false)}
                                className={`px-6 py-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-xl font-medium transition-all`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleEditSave}
                                className={`px-6 py-2.5 ${theme.button} ${theme.buttonHover} rounded-xl font-semibold shadow-lg transition-all flex items-center gap-2`}
                            >
                                <Save className="w-4 h-4" />
                                Save Changes
                            </button>
                        </div>
                    </div>
                </StandardModal>
            </div>

            <AddElementModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAddText={addText}
                onAddImage={addImage}
                onAddSticker={addSticker}
                initialTab="text"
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
        </>
    );
});

export default FabricCanvas;