// ImageUploader.js - Handles file uploads and drag & drop
export class ImageUploader {
    constructor() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.selectBtn = document.getElementById('selectFilesBtn');
        
        this.listeners = {};
        this.bindEvents();
    }

    bindEvents() {
        // Click to select files
        this.selectBtn.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.uploadArea.addEventListener('click', () => {
            this.fileInput.click();
        });

        // File input change
        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // Drag and drop
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });

        this.uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
        });

        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });
    }

    async handleFiles(files) {
        const imageFiles = Array.from(files).filter(file => 
            file.type.startsWith('image/')
        );

        if (imageFiles.length === 0) {
            alert('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
            return;
        }

        const images = [];
        
        for (const file of imageFiles) {
            try {
                const imageData = await this.loadImage(file);
                images.push({
                    file,
                    name: file.name,
                    data: imageData,
                    canvas: this.createCanvas(imageData)
                });
            } catch (error) {
                console.error('Error loading image:', file.name, error);
            }
        }

        if (images.length > 0) {
            this.emit('imagesLoaded', images);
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

    createCanvas(img) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        return canvas;
    }

    // Simple event emitter
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback(data));
        }
    }
}
