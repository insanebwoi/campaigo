/**
 * Canvas Coordinate System Utilities
 * 
 * This module implements a dual coordinate system to prevent element drift
 * and canvas scaling issues across different devices and sessions.
 * 
 * Architecture:
 * - LOGICAL (stored in DB): Normalized values as percentages (0-1) of BASE dimensions
 * - DISPLAY (runtime): Pixel values calculated based on current container size
 * 
 * This is the industry-standard approach used by Canva, Figma, Adobe, etc.
 */

// Fixed base canvas dimensions (design resolution)
// These NEVER change regardless of device or screen size
export const BASE_WIDTH = 1000;
export const BASE_HEIGHT = 1600;

// Aspect ratio for reference
export const BASE_ASPECT_RATIO = BASE_WIDTH / BASE_HEIGHT;

/**
 * Converts pixel values to normalized percentages for storage
 * Call this ONLY when saving user changes (drag, resize, edit)
 * NEVER call on load or render
 */
export function toNormalized(
    pixelValue: number,
    dimension: 'width' | 'height',
    canvasWidth: number,
    canvasHeight: number
): number {
    // First, convert pixel to base canvas space
    const scaleX = BASE_WIDTH / canvasWidth;
    const scaleY = BASE_HEIGHT / canvasHeight;

    if (dimension === 'width') {
        // Convert to percentage of BASE_WIDTH
        const basePixel = pixelValue * scaleX;
        return basePixel / BASE_WIDTH;
    } else {
        // Convert to percentage of BASE_HEIGHT
        const basePixel = pixelValue * scaleY;
        return basePixel / BASE_HEIGHT;
    }
}

/**
 * Converts normalized percentages back to pixels for display
 * Call this when rendering elements
 */
export function toPixels(
    normalizedValue: number,
    dimension: 'width' | 'height',
    canvasWidth: number,
    canvasHeight: number
): number {
    const scaleX = canvasWidth / BASE_WIDTH;
    const scaleY = canvasHeight / BASE_HEIGHT;

    if (dimension === 'width') {
        return normalizedValue * BASE_WIDTH * scaleX;
    } else {
        return normalizedValue * BASE_HEIGHT * scaleY;
    }
}

/**
 * Converts font size to normalized value
 * Font size is normalized against BASE_HEIGHT for consistency
 */
export function normalizeFontSize(
    fontSize: number,
    canvasHeight: number
): number {
    const scaleY = BASE_HEIGHT / canvasHeight;
    const baseFontSize = fontSize * scaleY;
    return baseFontSize / BASE_HEIGHT;
}

/**
 * Converts normalized font size back to pixels
 */
export function denormalizeFontSize(
    normalizedFontSize: number,
    canvasHeight: number
): number {
    const scaleY = canvasHeight / BASE_HEIGHT;
    return normalizedFontSize * BASE_HEIGHT * scaleY;
}

/**
 * Interface for normalized element data (stored in DB)
 */
export interface NormalizedElement {
    id: string;
    type: string;
    // Positions as percentages (0-1)
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    // Font size as percentage of height
    fontSize?: number;
    // Other properties remain unchanged
    [key: string]: any;
}

/**
 * Converts a full element from pixel coordinates to normalized
 */
export function normalizeElement(
    element: any,
    canvasWidth: number,
    canvasHeight: number
): NormalizedElement {
    return {
        ...element,
        x: toNormalized(element.x || 0, 'width', canvasWidth, canvasHeight),
        y: toNormalized(element.y || 0, 'height', canvasWidth, canvasHeight),
        width: toNormalized(element.width || 0, 'width', canvasWidth, canvasHeight),
        height: toNormalized(element.height || 0, 'height', canvasWidth, canvasHeight),
        fontSize: element.fontSize
            ? normalizeFontSize(element.fontSize, canvasHeight)
            : undefined,
    };
}

/**
 * Converts a normalized element back to pixel coordinates for rendering
 */
export function denormalizeElement(
    element: NormalizedElement,
    canvasWidth: number,
    canvasHeight: number
): any {
    return {
        ...element,
        x: toPixels(element.x || 0, 'width', canvasWidth, canvasHeight),
        y: toPixels(element.y || 0, 'height', canvasWidth, canvasHeight),
        width: toPixels(element.width || 0, 'width', canvasWidth, canvasHeight),
        height: toPixels(element.height || 0, 'height', canvasWidth, canvasHeight),
        fontSize: element.fontSize
            ? denormalizeFontSize(element.fontSize, canvasHeight)
            : undefined,
    };
}

/**
 * Batch normalize all elements
 */
export function normalizeElements(
    elements: any[],
    canvasWidth: number,
    canvasHeight: number
): NormalizedElement[] {
    return elements.map(el => normalizeElement(el, canvasWidth, canvasHeight));
}

/**
 * Batch denormalize all elements
 */
export function denormalizeElements(
    elements: NormalizedElement[],
    canvasWidth: number,
    canvasHeight: number
): any[] {
    return elements.map(el => denormalizeElement(el, canvasWidth, canvasHeight));
}

/**
 * Calculate the display dimensions while maintaining aspect ratio
 * @param containerWidth Available container width
 * @param containerHeight Available container height (optional)
 * @param maxWidth Maximum allowed width
 * @param maxHeight Maximum allowed height
 */
export function calculateDisplayDimensions(
    containerWidth: number,
    containerHeight?: number,
    maxWidth: number = 1200,
    maxHeight: number = 1920
): { width: number; height: number; scale: number } {
    // Start with base dimensions
    let width = BASE_WIDTH;
    let height = BASE_HEIGHT;

    // Scale to fit container width
    if (containerWidth < width) {
        const scale = containerWidth / width;
        width = containerWidth;
        height = height * scale;
    }

    // Apply max constraints
    if (width > maxWidth) {
        const scale = maxWidth / width;
        width = maxWidth;
        height = height * scale;
    }

    if (containerHeight && height > containerHeight) {
        const scale = containerHeight / height;
        height = containerHeight;
        width = width * scale;
    }

    if (height > maxHeight) {
        const scale = maxHeight / height;
        height = maxHeight;
        width = width * scale;
    }

    const scale = width / BASE_WIDTH;

    return { width, height, scale };
}

/**
 * Check if an element's coordinates are normalized (between 0-1 typically)
 * This helps with migration from old pixel-based data
 */
export function isNormalized(value: number): boolean {
    // Normalized values are typically between 0 and 1
    // But can be slightly larger for elements extending beyond canvas
    return value >= 0 && value <= 2;
}

/**
 * Detect if elements are in old pixel format and need migration
 */
export function needsMigration(elements: any[]): boolean {
    if (!elements || elements.length === 0) return false;

    // Check if x, y values look like pixels (typically > 2)
    const firstElement = elements[0];
    if (firstElement.x > 2 || firstElement.y > 2) {
        return true;
    }

    // Check if fontSize looks like pixels (typically > 0.1)
    if (firstElement.fontSize && firstElement.fontSize > 0.5) {
        return true;
    }

    return false;
}

/**
 * Migrate old pixel-based elements to normalized format
 * This is a one-time migration for existing data
 */
export function migrateToNormalized(
    elements: any[],
    originalCanvasWidth: number,
    originalCanvasHeight: number
): NormalizedElement[] {
    return elements.map(el => {
        // If already normalized, return as-is
        if (!needsMigration([el])) {
            return el;
        }

        return normalizeElement(el, originalCanvasWidth, originalCanvasHeight);
    });
}
