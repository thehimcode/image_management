// ImageEditor.js - Handles image editing and preview
export class ImageEditor {
    constructor() {
        this.previewCanvas = document.getElementById('previewCanvas');
        this.cropOverlay = document.getElementById('cropOverlay');
        this.ctx = this.previewCanvas.getContext('2d');
    }

    applySettings(image, settings) {
        if (!image || !image.canvas) return;

        // Clear canvas
        this.ctx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);

        // Calculate display size
        const container = this.previewCanvas.parentElement;
        const maxWidth = container.clientWidth - 40;
        const maxHeight = 400;
        
        const { displayWidth, displayHeight } = this.calculateDisplaySize(
            image.data.width, 
            image.data.height, 
            maxWidth, 
            maxHeight
        );

        // Set canvas size
        this.previewCanvas.width = displayWidth;
        this.previewCanvas.height = displayHeight;

        // Apply filters
        this.ctx.filter = this.buildFilterString(settings);

        // Draw image
        this.ctx.drawImage(image.data, 0, 0, displayWidth, displayHeight);

        // Apply watermark if present
        if (settings.watermark) {
            this.applyWatermark(settings);
        }

        // Update crop overlay
        this.updateCropOverlay(settings.cropRatio, displayWidth, displayHeight);

        // Reset filter
        this.ctx.filter = 'none';
    }

    calculateDisplaySize(originalWidth, originalHeight, maxWidth, maxHeight) {
        const ratio = Math.min(maxWidth / originalWidth, maxHeight / originalHeight);
        return {
            displayWidth: Math.round(originalWidth * ratio),
            displayHeight: Math.round(originalHeight * ratio)
        };
    }

    buildFilterString(settings) {
        let filter = '';
        
        // Brightness and contrast
        filter += `brightness(${100 + settings.brightness}%) `;
        filter += `contrast(${100 + settings.contrast}%) `;

        // Color filters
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

    applyWatermark(settings) {
        if (!settings.watermark) return;

        const canvasWidth = this.previewCanvas.width;
        const canvasHeight = this.previewCanvas.height;
        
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
        const padding = 10;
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
            default:
                x = (canvasWidth - wmWidth) / 2;
                y = (canvasHeight - wmHeight) / 2;
        }

        // Draw watermark
        this.ctx.globalAlpha = settings.watermarkOpacity / 100;
        this.ctx.drawImage(settings.watermark, x, y, wmWidth, wmHeight);
        this.ctx.globalAlpha = 1;
    }

    updateCropOverlay(cropRatio, canvasWidth, canvasHeight) {
        if (cropRatio === 'original') {
            this.cropOverlay.style.display = 'none';
            return;
        }

        const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
        const targetRatio = widthRatio / heightRatio;
        const canvasRatio = canvasWidth / canvasHeight;

        let overlayWidth, overlayHeight;

        if (canvasRatio > targetRatio) {
            overlayHeight = canvasHeight;
            overlayWidth = canvasHeight * targetRatio;
        } else {
            overlayWidth = canvasWidth;
            overlayHeight = canvasWidth / targetRatio;
        }

        // Position overlay in center
        const left = (canvasWidth - overlayWidth) / 2;
        const top = (canvasHeight - overlayHeight) / 2;

        this.cropOverlay.style.display = 'block';
        this.cropOverlay.style.width = `${overlayWidth}px`;
        this.cropOverlay.style.height = `${overlayHeight}px`;
        this.cropOverlay.style.left = `${left}px`;
        this.cropOverlay.style.top = `${top}px`;
    }
}
