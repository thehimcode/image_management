// UIController.js - Handles all UI interactions and updates
export class UIController {
    constructor() {
        this.listeners = {};
        this.initializeElements();
        this.bindEvents();
    }

    initializeElements() {
        // Sections
        this.editorSection = document.getElementById('editorSection');
        this.resultsSection = document.getElementById('resultsSection');
        this.progressModal = document.getElementById('progressModal');

        // Controls
        this.imageCounter = document.getElementById('imageCounter');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.processBtn = document.getElementById('processBtn');
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
        this.clearResultsBtn = document.getElementById('clearResultsBtn');

        // Sliders and values
        this.brightnessSlider = document.getElementById('brightnessSlider');
        this.brightnessValue = document.getElementById('brightnessValue');
        this.contrastSlider = document.getElementById('contrastSlider');
        this.contrastValue = document.getElementById('contrastValue');

        // Watermark
        this.watermarkInput = document.getElementById('watermarkInput');
        this.watermarkBtn = document.getElementById('watermarkBtn');
        this.watermarkPreview = document.getElementById('watermarkPreview');
        this.watermarkImg = document.getElementById('watermarkImg');
        this.removeWatermark = document.getElementById('removeWatermark');
        this.watermarkPositions = document.getElementById('watermarkPositions');
        this.watermarkSizeSlider = document.getElementById('watermarkSizeSlider');
        this.watermarkSizeValue = document.getElementById('watermarkSizeValue');
        this.watermarkOpacitySlider = document.getElementById('watermarkOpacitySlider');
        this.watermarkOpacityValue = document.getElementById('watermarkOpacityValue');

        // Results
        this.resultsGrid = document.getElementById('resultsGrid');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
    }

    bindEvents() {
        // Navigation
        this.prevBtn.addEventListener('click', () => {
            this.emit('navigationChanged', 'prev');
        });

        this.nextBtn.addEventListener('click', () => {
            this.emit('navigationChanged', 'next');
        });

        // Crop ratio buttons
        document.querySelectorAll('[data-ratio]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setActiveButton(btn, '[data-ratio]');
                this.emit('settingChanged', 'cropRatio', btn.dataset.ratio);
            });
        });

        // Filter buttons
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setActiveButton(btn, '[data-filter]');
                this.emit('settingChanged', 'filter', btn.dataset.filter);
            });
        });

        // Brightness slider
        this.brightnessSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.brightnessValue.textContent = value;
            this.emit('settingChanged', 'brightness', value);
        });

        // Contrast slider
        this.contrastSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.contrastValue.textContent = value;
            this.emit('settingChanged', 'contrast', value);
        });

        // Watermark upload
        this.watermarkBtn.addEventListener('click', () => {
            this.watermarkInput.click();
        });

        this.watermarkInput.addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.loadWatermark(e.target.files[0]);
            }
        });

        this.removeWatermark.addEventListener('click', () => {
            this.removeWatermarkImage();
        });

        // Watermark position buttons
        document.querySelectorAll('[data-position]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setActiveButton(btn, '[data-position]');
                this.emit('settingChanged', 'watermarkPosition', btn.dataset.position);
            });
        });

        // Watermark size slider
        this.watermarkSizeSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.watermarkSizeValue.textContent = value + '%';
            this.emit('settingChanged', 'watermarkSize', value);
        });

        // Watermark opacity slider
        this.watermarkOpacitySlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            this.watermarkOpacityValue.textContent = value + '%';
            this.emit('settingChanged', 'watermarkOpacity', value);
        });

        // Process button
        this.processBtn.addEventListener('click', () => {
            this.emit('processRequested');
        });

        // Download all button
        this.downloadAllBtn.addEventListener('click', () => {
            this.emit('downloadAllRequested');
        });

        // Clear results button
        this.clearResultsBtn.addEventListener('click', () => {
            this.emit('clearResultsRequested');
        });
    }

    setActiveButton(activeBtn, selector) {
        document.querySelectorAll(selector).forEach(btn => {
            btn.classList.remove('active');
        });
        activeBtn.classList.add('active');
    }

    async loadWatermark(file) {
        try {
            const img = await this.loadImage(file);
            this.watermarkImg.src = img.src;
            this.watermarkPreview.style.display = 'block';
            this.watermarkPositions.style.display = 'block';
            this.emit('settingChanged', 'watermark', img);
        } catch (error) {
            console.error('Error loading watermark:', error);
            alert('ไม่สามารถโหลดไฟล์ลายน้ำได้');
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

    removeWatermarkImage() {
        this.watermarkPreview.style.display = 'none';
        this.watermarkPositions.style.display = 'none';
        this.emit('settingChanged', 'watermark', null);
    }

    showEditor() {
        this.editorSection.style.display = 'block';
    }

    updateImageCounter(current, total) {
        this.imageCounter.textContent = `${current} / ${total}`;
    }

    showProgress() {
        this.progressModal.style.display = 'flex';
    }

    hideProgress() {
        this.progressModal.style.display = 'none';
    }

    updateProgress(percentage) {
        this.progressFill.style.width = `${percentage}%`;
        this.progressText.textContent = `${Math.round(percentage)}%`;
    }

    showResults(results) {
        this.resultsSection.style.display = 'block';
        this.renderResults(results);
    }

    renderResults(results) {
        this.resultsGrid.innerHTML = '';
        
        results.forEach((result, index) => {
            const resultElement = this.createResultElement(result, index);
            this.resultsGrid.appendChild(resultElement);
        });
    }

    createResultElement(result, index) {
        const div = document.createElement('div');
        div.className = 'result-item';
        
        div.innerHTML = `
            <img src="${result.processed}" alt="${result.filename}" class="result-preview">
            <div class="result-info">
                <h4>${result.filename}</h4>
                <p>${result.width} × ${result.height}</p>
                <div class="result-actions">
                    <a href="${result.processed}" download="${result.filename}" class="btn-download">
                        ดาวน์โหลด
                    </a>
                </div>
            </div>
        `;
        
        return div;
    }

    clearResults() {
        this.resultsSection.style.display = 'none';
        this.resultsGrid.innerHTML = '';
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
