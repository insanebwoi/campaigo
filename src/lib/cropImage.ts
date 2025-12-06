export const getCroppedImg = (
    imageSrc: string,
    pixelCrop: any,
    shape: 'rectangle' | 'circle' | 'star' = 'rectangle',
    borderRadius: number = 0
): Promise<Blob> => {
    const image = new Image();
    const isBlob = imageSrc.startsWith('blob:');

    // Add cache buster to avoid CORS issues with cached images (only for remote images)
    if (!isBlob) {
        image.src = imageSrc + (imageSrc.includes('?') ? '&' : '?') + 't=' + new Date().getTime();
        image.crossOrigin = 'anonymous';
    } else {
        image.src = imageSrc;
    }

    return new Promise((resolve, reject) => {
        image.onload = () => {
            // Validate pixelCrop
            if (!pixelCrop || pixelCrop.width <= 0 || pixelCrop.height <= 0) {
                reject(new Error('Invalid crop dimensions'));
                return;
            }

            // Limit max dimensions to avoid canvas errors (and huge file sizes)
            const MAX_DIMENSION = 1024;
            let { width, height } = pixelCrop;

            if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                const scale = MAX_DIMENSION / Math.max(width, height);
                width *= scale;
                height *= scale;
            }

            // Ensure minimum dimensions
            if (width < 1 || height < 1) {
                reject(new Error('Crop area too small'));
                return;
            }

            let canvas = document.createElement('canvas');
            canvas.width = Math.round(width);
            canvas.height = Math.round(height);
            const ctx = canvas.getContext('2d', { willReadFrequently: false });

            if (!ctx) {
                reject(new Error('No 2d context'));
                return;
            }

            console.log('Drawing crop:', {
                sourceX: pixelCrop.x,
                sourceY: pixelCrop.y,
                sourceWidth: pixelCrop.width,
                sourceHeight: pixelCrop.height,
                destWidth: width,
                destHeight: height,
                shape,
                borderRadius
            });

            // Clear canvas for transparency
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Apply clipping path based on shape BEFORE drawing
            ctx.save();

            if (shape === 'circle') {
                // Circle clipping path
                const centerX = width / 2;
                const centerY = height / 2;
                const radius = Math.min(width, height) / 2;
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
            } else if (shape === 'star') {
                // Star clipping path
                const centerX = width / 2;
                const centerY = height / 2;
                const outerRadius = Math.min(width, height) / 2;
                const innerRadius = outerRadius * 0.5;
                const points = 5;

                ctx.beginPath();
                for (let i = 0; i < points * 2; i++) {
                    const radius = i % 2 === 0 ? outerRadius : innerRadius;
                    const angle = (i * Math.PI) / points - Math.PI / 2;
                    const x = centerX + radius * Math.cos(angle);
                    const y = centerY + radius * Math.sin(angle);
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                ctx.closePath();
                ctx.clip();
            } else if (borderRadius > 0) {
                // Rounded rectangle clipping path
                // CSS border-radius % is based on the full dimension, not half
                const radiusPixels = Math.min(width, height) * (borderRadius / 100);
                ctx.beginPath();
                ctx.moveTo(radiusPixels, 0);
                ctx.lineTo(width - radiusPixels, 0);
                ctx.quadraticCurveTo(width, 0, width, radiusPixels);
                ctx.lineTo(width, height - radiusPixels);
                ctx.quadraticCurveTo(width, height, width - radiusPixels, height);
                ctx.lineTo(radiusPixels, height);
                ctx.quadraticCurveTo(0, height, 0, height - radiusPixels);
                ctx.lineTo(0, radiusPixels);
                ctx.quadraticCurveTo(0, 0, radiusPixels, 0);
                ctx.closePath();
                ctx.clip();
            }

            // Draw the cropped image (will be clipped to the path)
            try {
                ctx.drawImage(
                    image,
                    Math.round(pixelCrop.x),
                    Math.round(pixelCrop.y),
                    Math.round(pixelCrop.width),
                    Math.round(pixelCrop.height),
                    0,
                    0,
                    Math.round(width),
                    Math.round(height)
                );
            } catch (e) {
                console.error('drawImage failed:', e);
                reject(new Error('Failed to draw image on canvas: ' + e));
                return;
            }

            ctx.restore();

            // Try with quality 0.7, fallback to 0.9 if it fails
            canvas.toBlob((blob) => {
                if (!blob) {
                    console.warn('toBlob with quality 0.7 failed, trying 0.9');
                    canvas.toBlob((blob2) => {
                        if (!blob2) {
                            reject(new Error('Canvas is empty - unable to generate blob'));
                            return;
                        }
                        resolve(blob2);
                    }, 'image/png', 0.9); // Use PNG for transparency with shapes
                    return;
                }
                resolve(blob);
            }, 'image/png', 1);
        };
        image.onerror = (event) => {
            console.error("Image load error in getCroppedImg", event);
            reject(new Error(`Failed to load image for cropping. Src: ${imageSrc.substring(0, 50)}...`));
        };
    });
};
