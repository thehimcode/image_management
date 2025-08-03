// Modern Image Editor - Simple & Powerful
class ImageEditor {
    constructor() {
        this.images = [];
        this.currentIndex = 0;
        this.settings = {
            crop: 'original',
            filter: 'none',
            brightness: 0,
            contrast: 0,
            format: 'webp'
        };
        
        this.init();
    }

    init() {
        this.setupElements();
        this.bindEvents();
        console.log('🚀 Modern Image Editor initialized');
    }

    setupElements() {
        // Upload elements
        this.uploadZone = document.getElementById('uploadZone');
        this.selectBtn = document.getElementById('selectBtn');
        this.fileInput = document.getElementById('fileInput');
        
        // Editor elements
        this.editor = document.getElementById('editor');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.imageCounter = document.getElementById('imageCounter');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        
        // Control elements
        this.brightnessSlider = document.getElementById('brightness');
        this.contrastSlider = document.getElementById('contrast');
        this.brightnessValue = document.getElementById('brightnessValue');
        this.contrastValue = document.getElementById('contrastValue');
        this.processBtn = document.getElementById('processBtn');
        
        // Results elements
        this.results = document.getElementById('results');
        this.resultsGrid = document.getElementById('resultsGrid');
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
        
        // Store processed results for download all
        this.processedResults = [];
    }

    bindEvents() {
        // Upload events
        this.selectBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.fileInput.click();
        });
        
        this.uploadZone.addEventListener('click', (e) => {
            // Only trigger file input if clicked on upload zone itself, not on button
            if (e.target === this.uploadZone || e.target.closest('#selectBtn') === null) {
                this.fileInput.click();
            }
        });
        
        this.fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));
        
        // Drag & drop
        this.uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadZone.classList.add('drag-over');
        });
        
        this.uploadZone.addEventListener('dragleave', () => {
            this.uploadZone.classList.remove('drag-over');
        });
        
        this.uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadZone.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });

        // Navigation
        this.prevBtn.addEventListener('click', () => this.navigate(-1));
        this.nextBtn.addEventListener('click', () => this.navigate(1));

        // Settings
        document.querySelectorAll('[data-crop]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActive(e.target, '[data-crop]');
                this.settings.crop = e.target.dataset.crop;
                this.updatePreview();
            });
        });

        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActive(e.target, '[data-filter]');
                this.settings.filter = e.target.dataset.filter;
                this.updatePreview();
            });
        });

        document.querySelectorAll('[data-format]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActive(e.target, '[data-format]');
                this.settings.format = e.target.dataset.format;
            });
        });

        // Sliders
        this.brightnessSlider.addEventListener('input', (e) => {
            this.settings.brightness = parseInt(e.target.value);
            this.brightnessValue.textContent = e.target.value;
            this.updatePreview();
        });

        this.contrastSlider.addEventListener('input', (e) => {
            this.settings.contrast = parseInt(e.target.value);
            this.contrastValue.textContent = e.target.value;
            this.updatePreview();
        });

        // Process
        this.processBtn.addEventListener('click', () => this.processImages());
        
        // Download All
        this.downloadAllBtn.addEventListener('click', () => this.downloadAll());
    }

    setActive(activeElement, selector) {
        document.querySelectorAll(selector).forEach(el => el.classList.remove('active'));
        activeElement.classList.add('active');
    }

    async handleFiles(files) {
        const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            alert('กรุณาเลือกไฟล์รูปภาพ');
            return;
        }

        this.images = [];
        
        for (const file of imageFiles) {
            try {
                const img = await this.loadImage(file);
                this.images.push({
                    file,
                    img,
                    name: file.name
                });
            } catch (error) {
                console.error('Error loading image:', file.name, error);
            }
        }

        if (this.images.length > 0) {
            this.currentIndex = 0;
            this.showEditor();
            this.updatePreview();
        }
    }

    loadImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    showEditor() {
        this.editor.style.display = 'block';
        this.updateImageCounter();
    }

    navigate(direction) {
        this.currentIndex += direction;
        
        if (this.currentIndex < 0) {
            this.currentIndex = this.images.length - 1;
        } else if (this.currentIndex >= this.images.length) {
            this.currentIndex = 0;
        }
        
        this.updatePreview();
        this.updateImageCounter();
    }

    updateImageCounter() {
        this.imageCounter.textContent = `${this.currentIndex + 1} / ${this.images.length}`;
    }

    updatePreview() {
        if (!this.images[this.currentIndex]) return;

        const img = this.images[this.currentIndex].img;
        
        // Calculate actual crop dimensions from original image
        const cropData = this.calculateCropDimensions(img);
        
        // Calculate display size for preview
        const maxWidth = 600;
        const maxHeight = 500;
        const scale = Math.min(maxWidth / cropData.width, maxHeight / cropData.height, 1);
        
        const displayWidth = Math.round(cropData.width * scale);
        const displayHeight = Math.round(cropData.height * scale);
        
        this.canvas.width = displayWidth;
        this.canvas.height = displayHeight;
        
        // Apply filters
        this.ctx.filter = this.getFilterString();
        
        // Draw cropped image
        this.ctx.drawImage(
            img, 
            cropData.sourceX, cropData.sourceY, cropData.sourceWidth, cropData.sourceHeight,
            0, 0, displayWidth, displayHeight
        );
        
        // Reset filter
        this.ctx.filter = 'none';
    }

    calculateDisplaySize(img) {
        // This method is no longer used, replaced by calculateCropDimensions
        // Keeping for backward compatibility
        return this.calculateCropDimensions(img);
    }

    getFilterString() {
        let filter = '';
        filter += `brightness(${100 + this.settings.brightness}%) `;
        filter += `contrast(${100 + this.settings.contrast}%) `;
        
        switch (this.settings.filter) {
            case 'grayscale':
                filter += 'grayscale(100%) ';
                break;
            case 'sepia':
                filter += 'sepia(70%) ';
                break;
        }
        
        return filter;
    }

    async processImages() {
        if (this.images.length === 0) return;

        this.results.style.display = 'block';
        this.resultsGrid.innerHTML = '';
        this.processedResults = []; // Reset processed results
        
        for (let i = 0; i < this.images.length; i++) {
            const result = await this.processImage(this.images[i]);
            this.processedResults.push(result);
            this.addResultItem(result);
        }
        
        // Show download all button if there are results
        if (this.processedResults.length > 0) {
            this.downloadAllBtn.style.display = 'block';
        }
    }

    async processImage(imageData) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = imageData.img;
            
            // Calculate final dimensions
            let { width, height, sourceX, sourceY, sourceWidth, sourceHeight } = 
                this.calculateCropDimensions(img);
            
            canvas.width = width;
            canvas.height = height;
            
            // Apply filters
            ctx.filter = this.getFilterString();
            
            // Draw cropped image
            ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
            
            // Get format settings
            const { mimeType, quality } = this.getFormatSettings();
            const dataUrl = canvas.toDataURL(mimeType, quality);
            const extension = this.settings.format === 'jpeg' ? 'jpg' : this.settings.format;
            const filename = imageData.name.replace(/\.[^/.]+$/, '') + '.' + extension;
            
            resolve({
                dataUrl,
                filename,
                width,
                height
            });
        });
    }

    calculateCropDimensions(img) {
        let width = img.width;
        let height = img.height;
        let sourceX = 0;
        let sourceY = 0;
        let sourceWidth = width;
        let sourceHeight = height;
        
        if (this.settings.crop !== 'original') {
            const [ratioW, ratioH] = this.settings.crop.split(':').map(Number);
            const targetRatio = ratioW / ratioH;
            const imageRatio = width / height;
            
            if (imageRatio > targetRatio) {
                sourceWidth = height * targetRatio;
                sourceX = (width - sourceWidth) / 2;
            } else {
                sourceHeight = width / targetRatio;
                sourceY = (height - sourceHeight) / 2;
            }
            
            width = sourceWidth;
            height = sourceHeight;
        }
        
        return { width, height, sourceX, sourceY, sourceWidth, sourceHeight };
    }

    getFormatSettings() {
        switch (this.settings.format) {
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

    addResultItem(result) {
        const item = document.createElement('div');
        item.className = 'result-item';
        
        item.innerHTML = `
            <img src="${result.dataUrl}" alt="${result.filename}" class="result-image">
            <div class="result-info">
                <h3>${result.filename}</h3>
                <p>${result.width} × ${result.height}</p>
                <a href="${result.dataUrl}" download="${result.filename}" class="btn" style="margin-top: 10px; display: inline-block;">
                    ดาวน์โหลด
                </a>
            </div>
        `;
        
        this.resultsGrid.appendChild(item);
    }

    async downloadAll() {
        if (this.processedResults.length === 0) return;

        // Create a delay function to prevent overwhelming the browser
        const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
        
        // Track used filenames to handle duplicates
        const usedFilenames = new Set();
        
        for (let i = 0; i < this.processedResults.length; i++) {
            const result = this.processedResults[i];
            let filename = result.filename;
            
            // Handle duplicate filenames
            let counter = 1;
            const originalName = filename.replace(/\.[^/.]+$/, ''); // Remove extension
            const extension = filename.match(/\.[^/.]+$/)?.[0] || ''; // Get extension
            
            while (usedFilenames.has(filename)) {
                filename = `${originalName}_${counter}${extension}`;
                counter++;
            }
            
            usedFilenames.add(filename);
            
            // Create and trigger download
            const link = document.createElement('a');
            link.href = result.dataUrl;
            link.download = filename;
            link.style.display = 'none';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Small delay between downloads to prevent browser blocking
            if (i < this.processedResults.length - 1) {
                await delay(200);
            }
        }
        
        // Show success message
        this.showDownloadMessage();
    }

    showDownloadMessage() {
        const message = document.createElement('div');
        message.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: linear-gradient(135deg, #38a169, #2f855a);
                color: white;
                padding: 15px 25px;
                border-radius: 10px;
                box-shadow: 0 4px 15px rgba(56, 161, 105, 0.3);
                z-index: 1000;
                font-weight: 600;
            ">
                ✅ ดาวน์โหลดทั้งหมด ${this.processedResults.length} ไฟล์เสร็จสิ้น
            </div>
        `;
        
        document.body.appendChild(message);
        
        // Remove message after 3 seconds
        setTimeout(() => {
            if (message.parentNode) {
                message.parentNode.removeChild(message);
            }
        }, 3000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ImageEditor();
});
