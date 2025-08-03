// Modern Image Editor - Main Application
import { ImageUploader } from './modules/ImageUploader.js';
import { ImageEditor } from './modules/ImageEditor.js';
import { ImageProcessor } from './modules/ImageProcessor.js';
import { UIController } from './modules/UIController.js';

class ModernImageEditor {
    constructor() {
        this.images = [];
        this.currentImageIndex = 0;
        this.settings = {
            cropRatio: 'original',
            filter: 'none',
            brightness: 0,
            contrast: 0,
            watermark: null,
            watermarkPosition: 'middle-center',
            watermarkSize: 15,
            watermarkOpacity: 80
        };

        this.initializeComponents();
        this.bindEvents();
    }

    initializeComponents() {
        this.uploader = new ImageUploader();
        this.editor = new ImageEditor();
        this.processor = new ImageProcessor();
        this.ui = new UIController();

        console.log('🚀 Modern Image Editor initialized');
    }

    bindEvents() {
        // Upload events
        this.uploader.on('imagesLoaded', (images) => {
            this.images = images;
            this.currentImageIndex = 0;
            this.ui.showEditor();
            this.updatePreview();
        });

        // UI events
        this.ui.on('settingChanged', (setting, value) => {
            this.settings[setting] = value;
            this.updatePreview();
        });

        this.ui.on('navigationChanged', (direction) => {
            this.navigate(direction);
        });

        this.ui.on('processRequested', () => {
            this.processImages();
        });

        this.ui.on('downloadAllRequested', () => {
            this.downloadAll();
        });

        this.ui.on('clearResultsRequested', () => {
            this.clearResults();
        });
    }

    updatePreview() {
        if (!this.images.length) return;

        const currentImage = this.images[this.currentImageIndex];
        this.editor.applySettings(currentImage, this.settings);
        this.ui.updateImageCounter(this.currentImageIndex + 1, this.images.length);
    }

    navigate(direction) {
        if (!this.images.length) return;

        if (direction === 'prev') {
            this.currentImageIndex = this.currentImageIndex > 0 
                ? this.currentImageIndex - 1 
                : this.images.length - 1;
        } else {
            this.currentImageIndex = this.currentImageIndex < this.images.length - 1 
                ? this.currentImageIndex + 1 
                : 0;
        }

        this.updatePreview();
    }

    async processImages() {
        if (!this.images.length) return;

        this.ui.showProgress();
        const results = [];

        for (let i = 0; i < this.images.length; i++) {
            const image = this.images[i];
            const processed = await this.processor.process(image, this.settings);
            results.push(processed);

            // Update progress
            const progress = ((i + 1) / this.images.length) * 100;
            this.ui.updateProgress(progress);
        }

        this.ui.hideProgress();
        this.ui.showResults(results);
    }

    downloadAll() {
        // Implementation for downloading all processed images
        console.log('Download all images');
    }

    clearResults() {
        this.ui.clearResults();
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ModernImageEditor();
});
