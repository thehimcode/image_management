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

        console.log('🚀 Starting image processing...', this.images.length, 'images');

        // Disable process button and show loading state
        this.processBtn.disabled = true;
        this.processBtn.textContent = '🔄 กำลังประมวลผล...';

        this.results.style.display = 'block';
        this.resultsGrid.innerHTML = '';
        this.processedResults = []; // Reset processed results
        
        // Hide download all button initially
        this.downloadAllBtn.style.display = 'none';
        
        console.log('📋 Creating placeholder items...');
        
        // Show placeholder items first
        for (let i = 0; i < this.images.length; i++) {
            this.addPlaceholderItem(this.images[i].name, i);
        }
        
        console.log('✅ Placeholder items created');
        
        // Small delay to ensure DOM updates
        await new Promise(resolve => setTimeout(resolve, 100));
        
        console.log('🔄 Starting individual image processing...');
        
        // Process images one by one and update in real-time
        for (let i = 0; i < this.images.length; i++) {
            try {
                console.log(`Processing image ${i + 1}/${this.images.length}: ${this.images[i].name}`);
                
                // Update progress in button before processing
                this.processBtn.textContent = `🔄 ประมวลผล ${i + 1}/${this.images.length}`;
                
                const result = await this.processImage(this.images[i]);
                this.processedResults.push(result);
                
                console.log(`✅ Processed ${this.images[i].name}`);
                
                // Small delay to see the loading state
                await new Promise(resolve => setTimeout(resolve, 500));
                
                this.updateResultItem(result, i);
                
                console.log(`🖼️ Updated UI for ${this.images[i].name}`);
                
            } catch (error) {
                console.error('❌ Error processing image:', error);
                this.showErrorItem(i);
            }
        }
        
        console.log('🎉 All images processed');
        
        // Reset process button
        this.processBtn.disabled = false;
        this.processBtn.textContent = 'ประมวลผลทั้งหมด';
        
        // Show download all button when all processing is complete
        if (this.processedResults.length > 0) {
            this.downloadAllBtn.style.display = 'block';
            console.log('📥 Download all button shown');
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

    addPlaceholderItem(filename, index) {
        const item = document.createElement('div');
        item.className = 'result-item processing';
        item.id = `result-item-${index}`;
        
        item.innerHTML = `
            <div class="result-image-container">
                <div class="processing-overlay">
                    <div class="spinner"></div>
                    <div class="processing-text">กำลังประมวลผล...</div>
                </div>
                <div class="placeholder-image"></div>
            </div>
            <div class="result-info">
                <h3>${filename}</h3>
                <p>รอประมวลผล...</p>
            </div>
        `;
        
        this.resultsGrid.appendChild(item);
        
        // Force DOM update
        item.offsetHeight;
        
        console.log(`Added placeholder for ${filename} at index ${index}`);
    }

    updateResultItem(result, index) {
        const item = document.getElementById(`result-item-${index}`);
        if (!item) {
            console.error(`Cannot find result item with index ${index}`);
            return;
        }
        
        console.log(`Updating result item ${index} with ${result.filename}`);
        
        // Add completion animation
        item.classList.add('completed');
        
        // Update content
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
        
        // Remove processing class
        item.classList.remove('processing');
        
        // Force DOM update
        item.offsetHeight;
    }

    showErrorItem(index) {
        const item = document.getElementById(`result-item-${index}`);
        if (!item) return;
        
        item.classList.add('error');
        item.innerHTML = `
            <div class="result-image-container">
                <div class="error-overlay">
                    <div class="error-icon">❌</div>
                    <div class="error-text">เกิดข้อผิดพลาด</div>
                </div>
            </div>
            <div class="result-info">
                <h3>เกิดข้อผิดพลาด</h3>
                <p>ไม่สามารถประมวลผลได้</p>
            </div>
        `;
        
        item.classList.remove('processing');
    }

    async downloadAll() {
        if (this.processedResults.length === 0) return;

        // Show loading state
        this.downloadAllBtn.textContent = '📦 กำลังสร้าง ZIP...';
        this.downloadAllBtn.disabled = true;

        try {
            // Create ZIP file
            const zip = await this.createZipFile();
            
            // Create download link
            const link = document.createElement('a');
            link.href = zip.url;
            link.download = `processed_images_${new Date().getTime()}.zip`;
            link.style.display = 'none';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Clean up blob URL
            URL.revokeObjectURL(zip.url);
            
            // Show success message
            this.showDownloadMessage();
            
        } catch (error) {
            console.error('Error creating ZIP:', error);
            alert('เกิดข้อผิดพลาดในการสร้างไฟล์ ZIP');
        } finally {
            // Reset button state
            this.downloadAllBtn.textContent = '📥 ดาวน์โหลดทั้งหมด';
            this.downloadAllBtn.disabled = false;
        }
    }

    async createZipFile() {
        // Simple ZIP creation using JSZip-like functionality
        const files = [];
        const usedFilenames = new Set();
        
        // Prepare all files with unique names
        for (const result of this.processedResults) {
            let filename = result.filename;
            
            // Handle duplicate filenames
            let counter = 1;
            const originalName = filename.replace(/\.[^/.]+$/, '');
            const extension = filename.match(/\.[^/.]+$/)?.[0] || '';
            
            while (usedFilenames.has(filename)) {
                filename = `${originalName}_${counter}${extension}`;
                counter++;
            }
            
            usedFilenames.add(filename);
            
            // Convert dataURL to blob
            const blob = this.dataURLtoBlob(result.dataUrl);
            files.push({ name: filename, blob });
        }
        
        // Create ZIP blob
        const zipBlob = await this.createZipBlob(files);
        const url = URL.createObjectURL(zipBlob);
        
        return { url, blob: zipBlob };
    }

    dataURLtoBlob(dataURL) {
        const arr = dataURL.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new Blob([u8arr], { type: mime });
    }

    async createZipBlob(files) {
        // Create a simple ZIP file structure
        const zipData = [];
        let offset = 0;
        const centralDirectory = [];
        
        // Local file headers and data
        for (const file of files) {
            const fileName = new TextEncoder().encode(file.name);
            const fileData = new Uint8Array(await file.blob.arrayBuffer());
            
            // Local file header
            const localHeader = new Uint8Array(30 + fileName.length);
            const view = new DataView(localHeader.buffer);
            
            view.setUint32(0, 0x04034b50, true); // Local file header signature
            view.setUint16(4, 20, true); // Version needed to extract (2.0)
            view.setUint16(6, 0, true); // General purpose bit flag
            view.setUint16(8, 0, true); // Compression method (stored)
            view.setUint16(10, 0, true); // File last modification time
            view.setUint16(12, 0, true); // File last modification date
            view.setUint32(14, this.crc32(fileData), true); // CRC-32
            view.setUint32(18, fileData.length, true); // Compressed size
            view.setUint32(22, fileData.length, true); // Uncompressed size
            view.setUint16(26, fileName.length, true); // File name length
            view.setUint16(28, 0, true); // Extra field length
            
            localHeader.set(fileName, 30);
            
            zipData.push(localHeader);
            zipData.push(fileData);
            
            // Store info for central directory
            centralDirectory.push({
                fileName,
                fileData,
                offset,
                crc32: this.crc32(fileData)
            });
            
            offset += localHeader.length + fileData.length;
        }
        
        // Central directory
        const centralDirStart = offset;
        let centralDirSize = 0;
        
        for (const entry of centralDirectory) {
            const centralHeader = new Uint8Array(46 + entry.fileName.length);
            const view = new DataView(centralHeader.buffer);
            
            view.setUint32(0, 0x02014b50, true); // Central directory header signature
            view.setUint16(4, 20, true); // Version made by
            view.setUint16(6, 20, true); // Version needed to extract
            view.setUint16(8, 0, true); // General purpose bit flag
            view.setUint16(10, 0, true); // Compression method
            view.setUint16(12, 0, true); // File last modification time
            view.setUint16(14, 0, true); // File last modification date
            view.setUint32(16, entry.crc32, true); // CRC-32
            view.setUint32(20, entry.fileData.length, true); // Compressed size
            view.setUint32(24, entry.fileData.length, true); // Uncompressed size
            view.setUint16(28, entry.fileName.length, true); // File name length
            view.setUint16(30, 0, true); // Extra field length
            view.setUint16(32, 0, true); // File comment length
            view.setUint16(34, 0, true); // Disk number start
            view.setUint16(36, 0, true); // Internal file attributes
            view.setUint32(38, 0, true); // External file attributes
            view.setUint32(42, entry.offset, true); // Local header offset
            
            centralHeader.set(entry.fileName, 46);
            zipData.push(centralHeader);
            centralDirSize += centralHeader.length;
        }
        
        // End of central directory record
        const endRecord = new Uint8Array(22);
        const endView = new DataView(endRecord.buffer);
        
        endView.setUint32(0, 0x06054b50, true); // End of central directory signature
        endView.setUint16(4, 0, true); // Number of this disk
        endView.setUint16(6, 0, true); // Disk where central directory starts
        endView.setUint16(8, files.length, true); // Number of central directory records on this disk
        endView.setUint16(10, files.length, true); // Total number of central directory records
        endView.setUint32(12, centralDirSize, true); // Size of central directory
        endView.setUint32(16, centralDirStart, true); // Offset of start of central directory
        endView.setUint16(20, 0, true); // ZIP file comment length
        
        zipData.push(endRecord);
        
        return new Blob(zipData, { type: 'application/zip' });
    }

    crc32(data) {
        const table = [];
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[i] = c;
        }
        
        let crc = 0 ^ (-1);
        for (let i = 0; i < data.length; i++) {
            crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xFF];
        }
        return (crc ^ (-1)) >>> 0;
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
                ✅ ดาวน์โหลด ZIP ไฟล์ ${this.processedResults.length} รูปเสร็จสิ้น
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
