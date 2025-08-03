// ImageProcessor.js - Handles image processing for export
export class ImageProcessor {
    constructor() {
        this.maxOutputSize = 2048;
    }

    async process(image, settings) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Calculate final dimensions
            const { finalWidth, finalHeight, sourceX, sourceY, sourceWidth, sourceHeight } = 
                this.calculateCropDimensions(image.data, settings.cropRatio);

            // Limit output size
            const { width, height } = this.limitOutputSize(finalWidth, finalHeight);

            canvas.width = width;
            canvas.height = height;

            // Apply filters
            ctx.filter = this.buildFilterString(settings);

            // Draw cropped image
            ctx.drawImage(
                image.data,
                sourceX, sourceY, sourceWidth, sourceHeight,
                0, 0, width, height
            );

            // Apply watermark
            if (settings.watermark) {
                this.applyWatermark(ctx, settings, width, height);
            }

            // Get output format
            const format = document.querySelector('input[name="format"]:checked').value;
            const { mimeType, quality } = this.getFormatSettings(format);

            // Convert to data URL
            const dataUrl = canvas.toDataURL(mimeType, quality);
            const extension = format === 'jpeg' ? 'jpg' : format;
            const filename = image.name.replace(/\.[^/.]+$/, '') + '.' + extension;

            resolve({
                original: image,
                processed: dataUrl,
                filename: filename,
                width: width,
                height: height
            });
        });
    }

    calculateCropDimensions(img, cropRatio) {
        if (cropRatio === 'original') {
            return {
                finalWidth: img.width,
                finalHeight: img.height,
                sourceX: 0,
                sourceY: 0,
                sourceWidth: img.width,
                sourceHeight: img.height
            };
        }

        const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
        const targetRatio = widthRatio / heightRatio;
        const imageRatio = img.width / img.height;

        let sourceWidth, sourceHeight, sourceX, sourceY;

        if (imageRatio > targetRatio) {
            // Image is wider - crop horizontally
            sourceHeight = img.height;
            sourceWidth = img.height * targetRatio;
            sourceX = (img.width - sourceWidth) / 2;
            sourceY = 0;
        } else {
            // Image is taller - crop vertically
            sourceWidth = img.width;
            sourceHeight = img.width / targetRatio;
            sourceX = 0;
            sourceY = (img.height - sourceHeight) / 2;
        }

        return {
            finalWidth: sourceWidth,
            finalHeight: sourceHeight,
            sourceX: Math.round(sourceX),
            sourceY: Math.round(sourceY),
            sourceWidth: Math.round(sourceWidth),
            sourceHeight: Math.round(sourceHeight)
        };
    }

    limitOutputSize(width, height) {
        if (width <= this.maxOutputSize && height <= this.maxOutputSize) {
            return { width, height };
        }

        const ratio = Math.min(this.maxOutputSize / width, this.maxOutputSize / height);
        return {
            width: Math.round(width * ratio),
            height: Math.round(height * ratio)
        };
    }

    buildFilterString(settings) {
        let filter = '';
        
        filter += `brightness(${100 + settings.brightness}%) `;
        filter += `contrast(${100 + settings.contrast}%) `;

        switch (settings.filter) {
            case 'grayscale':
                filter += 'grayscale(100%) ';
                break;
            case 'sepia':
                filter += 'sepia(70%) ';
                break;
        }

        return filter || 'none';
    }

    applyWatermark(ctx, settings, canvasWidth, canvasHeight) {
        if (!settings.watermark) return;

        // Calculate watermark size
        const area = canvasWidth * canvasHeight;
        const watermarkSizePixels = Math.sqrt(area * (settings.watermarkSize / 100));
        const ratio = settings.watermark.width / settings.watermark.height;
        
        let wmWidth, wmHeight;
        if (ratio >= 1) {
            wmWidth = watermarkSizePixels;
            wmHeight = watermarkSizePixels / ratio;
        } else {
            wmHeight = watermarkSizePixels;
            wmWidth = watermarkSizePixels * ratio;
        }

        // Calculate position
        const padding = Math.min(canvasWidth, canvasHeight) * 0.02; // 2% padding
        let x, y;

        switch (settings.watermarkPosition) {
            case 'top-left':
                x = padding;
                y = padding;
                break;
            case 'top-center':
                x = (canvasWidth - wmWidth) / 2;
                y = padding;
                break;
            case 'top-right':
                x = canvasWidth - wmWidth - padding;
                y = padding;
                break;
            case 'middle-left':
                x = padding;
                y = (canvasHeight - wmHeight) / 2;
                break;
            case 'middle-center':
                x = (canvasWidth - wmWidth) / 2;
                y = (canvasHeight - wmHeight) / 2;
                break;
            case 'middle-right':
                x = canvasWidth - wmWidth - padding;
                y = (canvasHeight - wmHeight) / 2;
                break;
            case 'bottom-left':
                x = padding;
                y = canvasHeight - wmHeight - padding;
                break;
            case 'bottom-center':
                x = (canvasWidth - wmWidth) / 2;
                y = canvasHeight - wmHeight - padding;
                break;
            case 'bottom-right':
                x = canvasWidth - wmWidth - padding;
                y = canvasHeight - wmHeight - padding;
                break;
        }

        // Draw watermark
        ctx.globalAlpha = settings.watermarkOpacity / 100;
        ctx.drawImage(settings.watermark, x, y, wmWidth, wmHeight);
        ctx.globalAlpha = 1;
    }

    getFormatSettings(format) {
        switch (format) {
            case 'webp':
                return { mimeType: 'image/webp', quality: 0.85 };
            case 'png':
                return { mimeType: 'image/png', quality: 1 };
            case 'jpeg':
                return { mimeType: 'image/jpeg', quality: 0.9 };
            default:
                return { mimeType: 'image/webp', quality: 0.85 };
        }
    }
}
