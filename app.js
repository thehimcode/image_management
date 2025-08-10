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
            saturation: 0,
            temperature: 6500,
            format: 'webp',
            watermark: {
                enabled: true, // เปิดใช้ลายน้ำตั้งต้น
                image: null,
                opacity: 0.5, // 50% (ความโปรงใส 50)
                size: 4, // 4% (ขนาด 4%)
                position: 'top-right' // ตำแหน่ง บนขวา
            }
        };
        
        // History system for undo/redo
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 50;
        
        // Store instance for global access
        ImageEditor.instance = this;
        
        // Storage configuration
        this.storageKey = 'image-editor-data';
        this.storageExpiry = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        
        // Default watermark (use existing logo file)
        this.defaultWatermarkPath = './watermark/Share_SSM_Logo_sqare.png';
        
        this.init();
    }

    init() {
        this.setupElements();
        this.loadDefaultWatermark(); // Load default watermark
        this.loadFromStorage(); // Load saved data
        this.bindEvents();
        this.toggleWatermarkControls(); // Set initial watermark controls state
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
        this.saturationSlider = document.getElementById('saturation');
        this.temperatureSlider = document.getElementById('temperature');
        
        // Input elements (combined value + input)
        this.brightnessInput = document.getElementById('brightnessInput');
        this.contrastInput = document.getElementById('contrastInput');
        this.saturationInput = document.getElementById('saturationInput');
        this.temperatureInput = document.getElementById('temperatureInput');
        
        this.processBtn = document.getElementById('processBtn');
        
        // Results elements
        this.results = document.getElementById('results');
        this.resultsGrid = document.getElementById('resultsGrid');
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
        
        // Watermark elements
        this.watermarkInput = document.getElementById('watermarkInput');
        this.watermarkOpacity = document.getElementById('watermarkOpacity');
        this.watermarkOpacityInput = document.getElementById('watermarkOpacityInput');
        this.watermarkSize = document.getElementById('watermarkSize');
        this.watermarkSizeInput = document.getElementById('watermarkSizeInput');
        this.watermarkControls = document.getElementById('watermarkControls');
        
        // Store processed results for download all
        this.processedResults = [];
        
        // Clear data button
        this.clearDataBtn = document.getElementById('clearDataBtn');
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

        // Settings - Crop buttons with improved event handling
        document.querySelectorAll('[data-crop]').forEach(btn => {
            const handleCropClick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const button = e.target.closest('[data-crop]');
                if (!button) return;
                
                this.setActive(button, '[data-crop]');
                this.settings.crop = button.dataset.crop;
                this.updatePreview();
                this.saveToStorage();
                this.saveState(); // Save state for undo/redo
            };
            
            btn.addEventListener('click', handleCropClick);
            btn.addEventListener('touchstart', handleCropClick, { passive: false });
        });

        // Settings - Filter buttons with improved event handling
        document.querySelectorAll('[data-filter]').forEach(btn => {
            const handleFilterClick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const button = e.target.closest('[data-filter]');
                if (!button) return;
                
                this.setActive(button, '[data-filter]');
                this.settings.filter = button.dataset.filter;
                
                // Apply filter preset adjustments
                this.applyFilterPreset(button.dataset.filter);
                
                this.updatePreview();
                this.saveToStorage();
                this.saveState(); // Save state for undo/redo
            };
            
            btn.addEventListener('click', handleFilterClick);
            btn.addEventListener('touchstart', handleFilterClick, { passive: false });
        });

        document.querySelectorAll('[data-format]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActive(e.target, '[data-format]');
                this.settings.format = e.target.dataset.format;
            });
        });

        // Sliders and Inputs with unit display
        this.brightnessSlider.addEventListener('input', (e) => {
            this.settings.brightness = parseInt(e.target.value);
            this.brightnessInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.brightnessInput.addEventListener('input', (e) => {
            const value = Math.max(-50, Math.min(50, parseInt(e.target.value) || 0));
            e.target.value = value;
            this.settings.brightness = value;
            this.brightnessSlider.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on brightness change (mouseup/touchend for sliders)
        this.brightnessSlider.addEventListener('mouseup', () => this.saveState());
        this.brightnessSlider.addEventListener('touchend', () => this.saveState());
        this.brightnessInput.addEventListener('change', () => this.saveState());

        this.contrastSlider.addEventListener('input', (e) => {
            this.settings.contrast = parseInt(e.target.value);
            this.contrastInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.contrastInput.addEventListener('input', (e) => {
            const value = Math.max(-50, Math.min(50, parseInt(e.target.value) || 0));
            e.target.value = value;
            this.settings.contrast = value;
            this.contrastSlider.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on contrast change
        this.contrastSlider.addEventListener('mouseup', () => this.saveState());
        this.contrastSlider.addEventListener('touchend', () => this.saveState());
        this.contrastInput.addEventListener('change', () => this.saveState());

        this.saturationSlider.addEventListener('input', (e) => {
            this.settings.saturation = parseInt(e.target.value);
            this.saturationInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.saturationInput.addEventListener('input', (e) => {
            const value = Math.max(-50, Math.min(50, parseInt(e.target.value) || 0));
            e.target.value = value;
            this.settings.saturation = value;
            this.saturationSlider.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on saturation change
        this.saturationSlider.addEventListener('mouseup', () => this.saveState());
        this.saturationSlider.addEventListener('touchend', () => this.saveState());
        this.saturationInput.addEventListener('change', () => this.saveState());

        this.temperatureSlider.addEventListener('input', (e) => {
            this.settings.temperature = parseInt(e.target.value);
            this.temperatureInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.temperatureInput.addEventListener('input', (e) => {
            const value = Math.max(2000, Math.min(8000, parseInt(e.target.value) || 6500));
            e.target.value = value;
            this.settings.temperature = value;
            this.temperatureSlider.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on temperature change
        this.temperatureSlider.addEventListener('mouseup', () => this.saveState());
        this.temperatureSlider.addEventListener('touchend', () => this.saveState());
        this.temperatureInput.addEventListener('change', () => this.saveState());

        // Double-click to reset sliders to default values
        this.setupSliderReset();

        // Process
        this.processBtn.addEventListener('click', () => this.processImages());
        
        // Download All
        this.downloadAllBtn.addEventListener('click', () => this.downloadAll());

        // Setup drag-and-drop for result images
        this.setupDragAndDrop();

        // Watermark
        this.watermarkInput.addEventListener('change', (e) => this.handleWatermark(e.target.files[0]));
        
        // History controls
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.addEventListener('click', () => this.undo());
        }
        
        if (redoBtn) {
            redoBtn.addEventListener('click', () => this.redo());
        }
        
        // Keyboard shortcuts for undo/redo
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && !e.shiftKey && e.key === 'z') {
                e.preventDefault();
                this.undo();
            } else if ((e.ctrlKey && e.shiftKey && e.key === 'Z') || (e.ctrlKey && e.key === 'y')) {
                e.preventDefault();
                this.redo();
            }
        });
        
        this.watermarkOpacity.addEventListener('input', (e) => {
            this.settings.watermark.opacity = parseInt(e.target.value) / 100;
            this.watermarkOpacityInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on watermark opacity change
        this.watermarkOpacity.addEventListener('mouseup', () => this.saveState());
        this.watermarkOpacity.addEventListener('touchend', () => this.saveState());

        this.watermarkOpacityInput.addEventListener('input', (e) => {
            const value = Math.max(10, Math.min(100, parseInt(e.target.value) || 50));
            e.target.value = value;
            this.settings.watermark.opacity = value / 100;
            this.watermarkOpacity.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.watermarkOpacityInput.addEventListener('change', () => this.saveState());

        this.watermarkSize.addEventListener('input', (e) => {
            this.settings.watermark.size = parseInt(e.target.value);
            this.watermarkSizeInput.value = e.target.value;
            this.updatePreview();
            this.saveToStorage();
        });

        // Save state on watermark size change
        this.watermarkSize.addEventListener('mouseup', () => this.saveState());
        this.watermarkSize.addEventListener('touchend', () => this.saveState());

        this.watermarkSizeInput.addEventListener('input', (e) => {
            const value = Math.max(2, Math.min(20, parseInt(e.target.value) || 5));
            e.target.value = value;
            this.settings.watermark.size = value;
            this.watermarkSize.value = value;
            this.updatePreview();
            this.saveToStorage();
        });

        this.watermarkSizeInput.addEventListener('change', () => this.saveState());

        // Watermark position buttons with improved event handling
        document.querySelectorAll('[data-watermark-position]').forEach(btn => {
            // Remove any existing listeners first
            btn.replaceWith(btn.cloneNode(true));
        });
        
        // Add fresh event listeners
        document.querySelectorAll('[data-watermark-position]').forEach(btn => {
            let isProcessing = false;
            
            // Handle both click and touchstart for better mobile support
            const handlePositionClick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                // Prevent double-clicks
                if (isProcessing) return;
                isProcessing = true;
                
                // Get the button element (in case event was triggered by child SVG)
                const button = e.target.closest('[data-watermark-position]');
                if (!button) {
                    isProcessing = false;
                    return;
                }
                
                // Add visual feedback
                button.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    button.style.transform = '';
                }, 100);
                
                this.setActive(button, '[data-watermark-position]');
                this.settings.watermark.position = button.dataset.watermarkPosition;
                this.updatePreview();
                this.saveToStorage();
                this.saveState(); // Save state for undo/redo
                
                // Reset processing flag after a short delay
                setTimeout(() => {
                    isProcessing = false;
                }, 200);
            };
            
            btn.addEventListener('click', handlePositionClick);
            btn.addEventListener('touchstart', handlePositionClick, { passive: false });
        });

        // Watermark toggle - ใช้ toggle switch แทน buttons เดิม
        // Event listener สำหรับ toggle จะถูกจัดการใน HTML inline function

        // Clear data button
        this.clearDataBtn.addEventListener('click', () => this.clearAllData());

        // Auto-save data when settings change
        ['input', 'change'].forEach(eventType => {
            document.addEventListener(eventType, (e) => {
                // Only save on settings changes
                if (e.target.matches('.slider, .option-btn, input[type="file"]') && this.images.length > 0) {
                    this.saveToStorage();
                }
            });
        });

        // Save before page unload
        window.addEventListener('beforeunload', () => {
            if (this.images.length > 0) {
                this.saveToStorage();
            }
        });
    }

    async handleWatermark(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('กรุณาเลือกไฟล์รูปภาพสำหรับลายน้ำ');
            return;
        }

        try {
            const img = await this.loadImage(file);
            this.settings.watermark.image = img;
            this.updatePreview();
            console.log('✅ Watermark loaded successfully');
        } catch (error) {
            console.error('❌ Error loading watermark:', error);
            alert('เกิดข้อผิดพลาดในการโหลดลายน้ำ');
        }
    }

    // History Management System
    saveState() {
        // Remove any future history if we're not at the end
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }
        
        // Create a deep copy of current settings (excluding non-serializable watermark image)
        const settingsCopy = JSON.parse(JSON.stringify(this.settings));
        const state = {
            settings: settingsCopy,
            watermarkImage: this.settings.watermark.image, // Keep reference to actual image
            timestamp: Date.now()
        };
        
        // Add to history
        this.history.push(state);
        
        // Limit history size
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
        } else {
            this.historyIndex++;
        }
        
        this.updateHistoryButtons();
        console.log('💾 State saved to history:', this.historyIndex + 1, '/', this.history.length);
    }
    
    undo() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.restoreState(this.history[this.historyIndex]);
            console.log('↶ Undo to state:', this.historyIndex + 1, '/', this.history.length);
        }
    }
    
    redo() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.restoreState(this.history[this.historyIndex]);
            console.log('↷ Redo to state:', this.historyIndex + 1, '/', this.history.length);
        }
    }
    
    restoreState(state) {
        // Restore settings
        this.settings = JSON.parse(JSON.stringify(state.settings));
        
        // Restore watermark image if it exists
        if (state.watermarkImage) {
            this.settings.watermark.image = state.watermarkImage;
        }
        
        // Update UI to match restored settings
        this.restoreSettingsUI();
        
        // Update preview
        this.updatePreview();
        
        // Update history buttons
        this.updateHistoryButtons();
    }
    
    updateHistoryButtons() {
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            undoBtn.disabled = this.historyIndex <= 0;
            undoBtn.title = this.historyIndex <= 0 ? 'ไม่สามารถย้อนกลับได้' : `ย้อนกลับ (${this.history.length - this.historyIndex} ขั้นตอน)`;
        }
        
        if (redoBtn) {
            redoBtn.disabled = this.historyIndex >= this.history.length - 1;
            redoBtn.title = this.historyIndex >= this.history.length - 1 ? 'ไม่สามารถทำซ้ำได้' : `ทำซ้ำ (${this.history.length - this.historyIndex - 1} ขั้นตอน)`;
        }
    }

    loadDefaultWatermark() {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                this.settings.watermark.image = img;
                console.log('✅ Default watermark loaded from:', this.defaultWatermarkPath);
                resolve();
            };
            img.onerror = () => {
                console.warn('⚠️ Failed to load default watermark from file, using fallback');
                // Fallback to SVG if file doesn't exist
                this.loadFallbackWatermark();
                resolve();
            };
            img.src = this.defaultWatermarkPath;
        });
    }

    loadFallbackWatermark() {
        const fallbackSvg = 'data:image/svg+xml;base64,' + btoa(`
            <svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
                    </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="45" fill="url(#logoGrad)" stroke="white" stroke-width="2"/>
                <path d="M25 40 L50 25 L75 40 L75 65 L50 75 L25 65 Z" fill="white" opacity="0.9"/>
                <circle cx="35" cy="45" r="3" fill="#667eea"/>
                <circle cx="65" cy="45" r="3" fill="#667eea"/>
                <path d="M40 55 Q50 65 60 55" stroke="#667eea" stroke-width="2" fill="none" stroke-linecap="round"/>
                <text x="50" y="85" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="white" font-weight="bold">LOGO</text>
            </svg>
        `);
        
        const img = new Image();
        img.onload = () => {
            this.settings.watermark.image = img;
            console.log('✅ Fallback watermark loaded');
        };
        img.src = fallbackSvg;
    }

    toggleWatermarkControls() {
        if (this.watermarkControls) {
            if (this.settings.watermark.enabled) {
                this.watermarkControls.classList.remove('disabled');
            } else {
                this.watermarkControls.classList.add('disabled');
            }
        }
    }

    setActive(activeElement, selector) {
        document.querySelectorAll(selector).forEach(el => el.classList.remove('active'));
        activeElement.classList.add('active');
    }

    applyFilterPreset(filterType) {
        // Define presets for each filter type
        const presets = {
            'none': {
                brightness: 0,
                contrast: 0,
                saturation: 0,
                temperature: 6500
            },
            'grayscale': {
                brightness: 0,    // ปกติ (ตามที่คุณปรับ)
                contrast: 5,      // เพิ่มเล็กน้อย (ตามที่คุณปรับ)
                saturation: -100, // ขาวดำสมบูรณ์ (ตามที่คุณปรับ)
                temperature: 6500 // neutral (ตามที่คุณปรับ)
            },
            'sepia': {
                brightness: 8,
                contrast: 15,
                saturation: -20, // ลดความอิ่มตัวเล็กน้อย
                temperature: 3500 // โทนอบอุ่น
            },
            'vintage': {
                brightness: -10,  // ปรับใหม่
                contrast: -10,    // ปรับใหม่
                saturation: -15,  // ปรับใหม่
                temperature: 4900 // ปรับใหม่
            }
        };

        const preset = presets[filterType];
        if (preset) {
            // Update settings
            this.settings.brightness = preset.brightness;
            this.settings.contrast = preset.contrast;
            this.settings.saturation = preset.saturation;
            this.settings.temperature = preset.temperature;

            // Update UI controls
            this.updateColorAdjustmentUI();
        }
    }

    updateColorAdjustmentUI() {
        // Update sliders
        if (this.brightnessSlider) this.brightnessSlider.value = this.settings.brightness;
        if (this.contrastSlider) this.contrastSlider.value = this.settings.contrast;
        if (this.saturationSlider) this.saturationSlider.value = this.settings.saturation;
        if (this.temperatureSlider) this.temperatureSlider.value = this.settings.temperature;

        // Update inputs
        if (this.brightnessInput) this.brightnessInput.value = this.settings.brightness;
        if (this.contrastInput) this.contrastInput.value = this.settings.contrast;
        if (this.saturationInput) this.saturationInput.value = this.settings.saturation;
        if (this.temperatureInput) this.temperatureInput.value = this.settings.temperature;
    }

    setupSliderReset() {
        // Double-click reset for brightness
        if (this.brightnessSlider) {
            this.brightnessSlider.addEventListener('dblclick', () => {
                this.resetSlider('brightness', 0);
            });
        }
        
        // Double-click reset for contrast
        if (this.contrastSlider) {
            this.contrastSlider.addEventListener('dblclick', () => {
                this.resetSlider('contrast', 0);
            });
        }
        
        // Double-click reset for saturation
        if (this.saturationSlider) {
            this.saturationSlider.addEventListener('dblclick', () => {
                this.resetSlider('saturation', 0);
            });
        }
        
        // Double-click reset for temperature
        if (this.temperatureSlider) {
            this.temperatureSlider.addEventListener('dblclick', () => {
                this.resetSlider('temperature', 6500);
            });
        }
        
        // Double-click reset for watermark opacity
        if (this.watermarkOpacity) {
            this.watermarkOpacity.addEventListener('dblclick', () => {
                this.resetWatermarkSlider('opacity', 50); // 50% default
            });
        }
        
        // Double-click reset for watermark size
        if (this.watermarkSize) {
            this.watermarkSize.addEventListener('dblclick', () => {
                this.resetWatermarkSlider('size', 4); // 4% default
            });
        }
    }

    resetSlider(type, defaultValue) {
        // Update settings
        this.settings[type] = defaultValue;
        
        // Update UI elements
        const slider = this[`${type}Slider`];
        const input = this[`${type}Input`];
        
        if (slider) slider.value = defaultValue;
        if (input) input.value = defaultValue;
        
        // Update preview and save
        this.updatePreview();
        this.saveToStorage();
        this.saveState(); // Save state for undo/redo
        
        // Visual feedback - add a subtle animation
        if (slider) {
            slider.style.transform = 'scale(1.05)';
            setTimeout(() => {
                slider.style.transform = 'scale(1)';
            }, 150);
        }
    }

    resetWatermarkSlider(type, defaultValue) {
        // Update watermark settings
        if (type === 'opacity') {
            this.settings.watermark.opacity = defaultValue / 100; // Convert to 0-1 range
            // Update UI elements
            if (this.watermarkOpacity) this.watermarkOpacity.value = defaultValue;
            if (this.watermarkOpacityInput) this.watermarkOpacityInput.value = defaultValue;
            
            // Visual feedback
            if (this.watermarkOpacity) {
                this.watermarkOpacity.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    this.watermarkOpacity.style.transform = 'scale(1)';
                }, 150);
            }
        } else if (type === 'size') {
            this.settings.watermark.size = defaultValue;
            // Update UI elements
            if (this.watermarkSize) this.watermarkSize.value = defaultValue;
            if (this.watermarkSizeInput) this.watermarkSizeInput.value = defaultValue;
            
            // Visual feedback
            if (this.watermarkSize) {
                this.watermarkSize.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    this.watermarkSize.style.transform = 'scale(1)';
                }, 150);
            }
        }
        
        // Update preview and save
        this.updatePreview();
        this.saveToStorage();
        this.saveState(); // Save state for undo/redo
    }

    resetToDefaults() {
        // Reset settings to default values
        this.settings = {
            crop: 'original',
            filter: 'none',
            brightness: 0,
            contrast: 0,
            saturation: 0,
            temperature: 6500,
            format: 'webp',
            watermark: {
                enabled: true,
                image: this.settings.watermark.image, // Keep loaded watermark image
                opacity: 0.5, // 50% (ความโปรงใส 50)
                size: 4, // 4% (ขนาด 4%)
                position: 'top-right' // ตำแหน่ง บนขวา
            }
        };

        // Update UI controls to reflect defaults
        this.updateUIToDefaults();
    }

    updateUIToDefaults() {
        // Reset crop ratio buttons
        this.setActive(document.querySelector('[data-crop="original"]'), '[data-crop]');
        
        // Reset filter buttons
        this.setActive(document.querySelector('[data-filter="none"]'), '[data-filter]');
        
        // Reset format buttons
        this.setActive(document.querySelector('[data-format="webp"]'), '[data-format]');
        
        // Reset sliders and inputs
        this.brightnessSlider.value = 0;
        this.brightnessInput.value = 0;
        this.contrastSlider.value = 0;
        this.contrastInput.value = 0;
        this.saturationSlider.value = 0;
        this.saturationInput.value = 0;
        this.temperatureSlider.value = 6500;
        this.temperatureInput.value = 6500;
        
        // Reset watermark controls - ใช้ toggle แทน
        const watermarkToggle = document.getElementById('watermarkToggle');
        const watermarkStatus = document.getElementById('watermarkStatus');
        const watermarkControls = document.getElementById('watermarkControls');
        
        if (watermarkToggle) {
            watermarkToggle.classList.add('active');
            watermarkStatus.textContent = 'เปิด';
            watermarkControls.classList.remove('disabled');
        }
        this.watermarkOpacity.value = 50; // 50% = 0.5
        this.watermarkOpacityInput.value = 50;
        this.watermarkSize.value = 4; // 4%
        this.watermarkSizeInput.value = 4;
        this.setActive(document.querySelector('[data-watermark-position="top-right"]'), '[data-watermark-position]');
        
        // Update watermark controls visibility
        this.toggleWatermarkControls();
    }

    async handleFiles(files) {
        const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            alert('กรุณาเลือกไฟล์รูปภาพ');
            return;
        }

        this.images = [];
        
        // Reset to default settings when new images are uploaded
        this.resetToDefaults();
        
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
            this.saveToStorage(); // Save after loading images
            
            // Reset history and save initial state
            this.history = [];
            this.historyIndex = -1;
            this.saveState(); // Save initial state for undo/redo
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
        
        // Draw watermark if available
        if (this.settings.watermark.image) {
            this.drawWatermark(displayWidth, displayHeight);
        }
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
        filter += `saturate(${100 + this.settings.saturation}%) `;
        
        // Add color temperature filter
        const tempFilter = this.getTemperatureFilter(this.settings.temperature);
        if (tempFilter) {
            filter += tempFilter + ' ';
        }
        
        switch (this.settings.filter) {
            case 'grayscale':
                filter += 'grayscale(100%) ';
                break;
            case 'sepia':
                filter += 'sepia(70%) ';
                break;
            case 'vintage':
                filter += 'sepia(40%) contrast(0.85) brightness(1.05) saturate(0.8) hue-rotate(-10deg) ';
                break;
        }
        
        return filter;
    }

    getTemperatureFilter(kelvin) {
        // Convert Kelvin to RGB adjustments
        // Simplified color temperature approximation
        let r, g, b;
        
        if (kelvin >= 6600) {
            // Cool temperatures (blue-ish)
            const temp = kelvin / 100 - 60;
            r = 329.698727446 * Math.pow(temp, -0.1332047592);
            g = 288.1221695283 * Math.pow(temp, -0.0755148492);
            b = 255;
        } else if (kelvin >= 2000) {
            // Warm temperatures (red/yellow-ish)
            const temp = kelvin / 100;
            
            if (temp <= 19) {
                r = 255;
            } else {
                r = 329.698727446 * Math.pow(temp - 10, -0.1332047592);
            }
            
            if (temp <= 6) {
                g = 0;
            } else if (temp <= 19) {
                g = 99.4708025861 * Math.log(temp) - 161.1195681661;
            } else {
                g = 288.1221695283 * Math.pow(temp - 10, -0.0755148492);
            }
            
            if (temp >= 19) {
                b = 255;
            } else if (temp >= 10) {
                b = 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
            } else {
                b = 0;
            }
        }
        
        // Normalize to 0-255 range
        r = Math.max(0, Math.min(255, r)) / 255;
        g = Math.max(0, Math.min(255, g)) / 255;
        b = Math.max(0, Math.min(255, b)) / 255;
        
        // Create filter effect for color temperature
        const strength = Math.abs(kelvin - 6500) / 2500; // 0-1 strength based on deviation from neutral
        
        if (kelvin < 6500) {
            // Warm (more red/yellow) - เมื่อค่า K ต่ำ ให้โทนอุ่น
            return `sepia(${strength * 0.4}) saturate(${1 + strength * 0.3}) hue-rotate(${-30 * strength}deg)`;
        } else if (kelvin > 6500) {
            // Cool (more blue) - เมื่อค่า K สูง ให้โทนเย็น  
            return `saturate(${1 + strength * 0.2}) hue-rotate(${40 * strength}deg) contrast(${1 + strength * 0.1})`;
        }
        
        return '';
    }

    drawWatermark(canvasWidth, canvasHeight) {
        const watermark = this.settings.watermark;
        
        // Skip if watermark is disabled or no image
        if (!watermark.enabled || !watermark.image) return;
        
        // Calculate watermark size as percentage of canvas area (matching processing calculation)
        const canvasArea = canvasWidth * canvasHeight;
        const targetWatermarkArea = canvasArea * (watermark.size / 100);
        
        // Calculate scale to achieve target area while maintaining aspect ratio
        const watermarkArea = watermark.image.width * watermark.image.height;
        const areaScale = Math.sqrt(targetWatermarkArea / watermarkArea);
        
        const wmWidth = watermark.image.width * areaScale;
        const wmHeight = watermark.image.height * areaScale;
        
        // Calculate position with consistent padding relative to canvas size
        // Use percentage-based padding for better consistency across different sizes
        const paddingPercent = 2; // 2% of smaller dimension
        const padding = Math.min(canvasWidth, canvasHeight) * (paddingPercent / 100);
        
        let x, y;
        
        switch (watermark.position) {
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
            case 'center':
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
            default: // top-right
                x = canvasWidth - wmWidth - padding;
                y = padding;
        }
        
        // Save current context
        this.ctx.save();
        
        // Set opacity
        this.ctx.globalAlpha = watermark.opacity;
        
        // Draw watermark
        this.ctx.drawImage(watermark.image, x, y, wmWidth, wmHeight);
        
        // Restore context
        this.ctx.restore();
    }

    drawWatermarkOnCanvas(ctx, canvasWidth, canvasHeight) {
        const watermark = this.settings.watermark;
        
        // Skip if watermark is disabled or no image
        if (!watermark.enabled || !watermark.image) return;
        
        // Calculate watermark size as percentage of canvas area (matching preview calculation)
        const canvasArea = canvasWidth * canvasHeight;
        const targetWatermarkArea = canvasArea * (watermark.size / 100);
        
        // Calculate scale to achieve target area while maintaining aspect ratio
        const watermarkArea = watermark.image.width * watermark.image.height;
        const areaScale = Math.sqrt(targetWatermarkArea / watermarkArea);
        
        const wmWidth = watermark.image.width * areaScale;
        const wmHeight = watermark.image.height * areaScale;
        
        // Calculate position with consistent padding relative to canvas size
        // Use percentage-based padding for better consistency across different sizes
        const paddingPercent = 2; // 2% of smaller dimension
        const padding = Math.min(canvasWidth, canvasHeight) * (paddingPercent / 100);
        
        let x, y;
        
        switch (watermark.position) {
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
            case 'center':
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
            default: // top-right
                x = canvasWidth - wmWidth - padding;
                y = padding;
        }
        
        // Save current context
        ctx.save();
        
        // Set opacity
        ctx.globalAlpha = watermark.opacity;
        
        // Draw watermark
        ctx.drawImage(watermark.image, x, y, wmWidth, wmHeight);
        
        // Restore context
        ctx.restore();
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
            this.saveToStorage(); // Save after processing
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
            
            // Reset filter
            ctx.filter = 'none';
            
            // Draw watermark if available
            if (this.settings.watermark.image) {
                this.drawWatermarkOnCanvas(ctx, width, height);
            }
            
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
        
        // Apply maximum dimension constraint (2048px)
        const maxDimension = 2048;
        if (width > maxDimension || height > maxDimension) {
            const scale = Math.min(maxDimension / width, maxDimension / height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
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
                <div class="placeholder-image"></div>
                <div class="processing-overlay">
                    <div class="spinner"></div>
                    <div class="processing-text">กำลังประมวลผล...</div>
                </div>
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
        
        // Get original image data URL
        const originalImage = this.images[index];
        let originalDataUrl = '';
        if (originalImage && originalImage.img) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = originalImage.img.naturalWidth;
            canvas.height = originalImage.img.naturalHeight;
            ctx.drawImage(originalImage.img, 0, 0);
            originalDataUrl = canvas.toDataURL('image/png');
        }
        
        // Update content
        item.innerHTML = `
            <div class="result-image-container">
                ${originalDataUrl ? `<img src="${originalDataUrl}" alt="ภาพต้นฉบับ" class="original-image">` : ''}
                <img src="${result.dataUrl}" alt="${result.filename}" class="result-image" draggable="true" data-filename="${result.filename}" data-download-url="${result.dataUrl}">
                ${originalDataUrl ? `<div class="result-image-overlay">ภาพประมวลผลแล้ว</div>` : ''}
                <div class="drag-hint">
                    <i class="fas fa-mouse"></i> ลากเพื่อดาวน์โหลด
                </div>
            </div>
            <div class="result-info">
                <h3>${result.filename}</h3>
                <p>${result.width} × ${result.height}</p>
                <div class="result-actions">
                    <button class="action-btn download-btn" onclick="this.nextElementSibling.click()" title="ดาวน์โหลด">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 16px; height: 16px;">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                    </button>
                    <a href="${result.dataUrl}" download="${result.filename}" style="display: none;"></a>
                    <button class="action-btn delete-btn" onclick="ImageEditor.instance.deleteResult(${index})" title="ลบรูป">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 16px; height: 16px;">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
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
                <div class="placeholder-image"></div>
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
            this.downloadAllBtn.innerHTML = `
                <svg class="w-4 h-4 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 16px; height: 16px;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                ดาวน์โหลดทั้งหมด
            `;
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

    deleteResult(index) {
        const item = document.getElementById(`result-item-${index}`);
        if (!item) return;
        
        // Remove from processed results
        if (this.processedResults[index]) {
            this.processedResults.splice(index, 1);
        }
        
        // Add delete animation
        item.style.transform = 'scale(0.8)';
        item.style.opacity = '0';
        item.style.transition = 'all 0.3s ease';
        
        setTimeout(() => {
            if (item.parentNode) {
                item.parentNode.removeChild(item);
            }
            
            // Hide download all button if no results left
            if (this.processedResults.length === 0) {
                this.downloadAllBtn.style.display = 'none';
            }
            
            // Re-index remaining items
            this.reindexResults();
        }, 300);
    }

    reindexResults() {
        const items = this.resultsGrid.querySelectorAll('.result-item');
        items.forEach((item, newIndex) => {
            if (!item.classList.contains('processing')) {
                item.id = `result-item-${newIndex}`;
                
                // Update delete button onclick
                const deleteBtn = item.querySelector('.delete-btn');
                if (deleteBtn) {
                    deleteBtn.setAttribute('onclick', `ImageEditor.instance.deleteResult(${newIndex})`);
                }
            }
        });
    }

    // localStorage Functions
    saveToStorage() {
        try {
            const data = {
                timestamp: Date.now(),
                settings: this.settings,
                processedResults: this.processedResults.map(result => ({
                    ...result,
                    // Don't save actual image data, just metadata
                    imageData: null
                })),
                imagesMetadata: this.images.map(img => ({
                    name: img.file ? img.file.name : 'unknown',
                    size: img.file ? img.file.size : 0,
                    type: img.file ? img.file.type : 'unknown'
                }))
            };
            
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('💾 Data saved to localStorage');
        } catch (error) {
            console.warn('⚠️ Failed to save to localStorage:', error);
        }
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (!stored) return;

            const data = JSON.parse(stored);
            
            // Check if data is expired (24 hours)
            if (Date.now() - data.timestamp > this.storageExpiry) {
                console.log('🕒 Stored data expired, clearing...');
                this.clearStorageData();
                return;
            }

            // Restore settings
            if (data.settings) {
                this.settings = { ...this.settings, ...data.settings };
                this.restoreSettingsUI();
            }

            console.log('📂 Data loaded from localStorage');
        } catch (error) {
            console.warn('⚠️ Failed to load from localStorage:', error);
            this.clearStorageData();
        }
    }

    restoreSettingsUI() {
        // Restore slider values
        if (this.brightnessSlider) {
            this.brightnessSlider.value = this.settings.brightness;
            this.brightnessInput.value = this.settings.brightness;
        }
        
        if (this.contrastSlider) {
            this.contrastSlider.value = this.settings.contrast;
            this.contrastInput.value = this.settings.contrast;
        }
        
        if (this.saturationSlider) {
            this.saturationSlider.value = this.settings.saturation;
            this.saturationInput.value = this.settings.saturation;
        }
        
        if (this.temperatureSlider) {
            this.temperatureSlider.value = this.settings.temperature;
            this.temperatureInput.value = this.settings.temperature;
        }

        if (this.watermarkOpacity) {
            this.watermarkOpacity.value = this.settings.watermark.opacity * 100;
            this.watermarkOpacityInput.value = this.settings.watermark.opacity * 100;
        }

        if (this.watermarkSize) {
            this.watermarkSize.value = this.settings.watermark.size;
            this.watermarkSizeInput.value = this.settings.watermark.size;
        }

        // Restore active buttons
        this.setActiveByValue('[data-crop]', this.settings.crop);
        this.setActiveByValue('[data-filter]', this.settings.filter);
        this.setActiveByValue('[data-format]', this.settings.format);
        this.setActiveByValue('[data-watermark-position]', this.settings.watermark.position);
        
        // Update watermark toggle instead of old buttons
        const watermarkToggle = document.getElementById('watermarkToggle');
        const watermarkStatus = document.getElementById('watermarkStatus');
        if (watermarkToggle && watermarkStatus) {
            if (this.settings.watermark.enabled) {
                watermarkToggle.classList.add('active');
                watermarkStatus.textContent = 'เปิด';
            } else {
                watermarkToggle.classList.remove('active');
                watermarkStatus.textContent = 'ปิด';
            }
        }
        
        // Update watermark controls state
        this.toggleWatermarkControls();
    }

    setActiveByValue(selector, value) {
        const buttons = document.querySelectorAll(selector);
        buttons.forEach(btn => btn.classList.remove('active'));
        
        let dataAttribute;
        if (selector.includes('crop')) {
            dataAttribute = 'data-crop';
        } else if (selector.includes('filter')) {
            dataAttribute = 'data-filter';
        } else if (selector.includes('format')) {
            dataAttribute = 'data-format';
        } else if (selector.includes('watermark-position')) {
            dataAttribute = 'data-watermark-position';
        }
        // ลบ condition สำหรับ watermark-enabled เพราะใช้ toggle แล้ว
        
        const activeBtn = document.querySelector(`${selector}[${dataAttribute}="${value}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
    }

    // Method สำหรับอัปเดต watermark state
    updateWatermarkState() {
        this.toggleWatermarkControls();
    }

    clearStorageData() {
        localStorage.removeItem(this.storageKey);
        console.log('🗑️ Storage data cleared');
    }

    clearAllData() {
        if (confirm('คุณต้องการลบข้อมูลทั้งหมดใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
            // Clear images
            this.images = [];
            this.currentIndex = 0;
            
            // Clear processed results
            this.processedResults = [];
            
            // Reset settings to default
            this.settings = {
                crop: 'original',
                filter: 'none',
                brightness: 0,
                contrast: 0,
                temperature: 6500,
                format: 'webp',
                watermark: {
                    enabled: true, // เปิดใช้ลายน้ำตั้งต้น
                    image: null,
                    opacity: 0.5,
                    size: 5,
                    position: 'top-right'
                }
            };
            
            // Clear UI
            this.editor.style.display = 'none';
            this.results.style.display = 'none';
            this.resultsGrid.innerHTML = '';
            this.downloadAllBtn.style.display = 'none';
            
            // Clear file input
            this.fileInput.value = '';
            this.watermarkInput.value = '';
            
            // Clear localStorage
            this.clearStorageData();
            
            // Restore UI to defaults
            this.restoreSettingsUI();
            
            // Reload default watermark
            this.loadDefaultWatermark().then(() => {
                if (this.images.length > 0) {
                    this.updatePreview();
                }
            });
            
            console.log('🧹 All data cleared successfully');
            
            // Show success message
            const originalText = this.clearDataBtn.innerHTML;
            this.clearDataBtn.innerHTML = `
                <svg class="w-4 h-4 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 16px; height: 16px;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                ลบข้อมูลเรียบร้อย
            `;
            
            setTimeout(() => {
                this.clearDataBtn.innerHTML = originalText;
            }, 2000);
        }
    }

    setupDragAndDrop() {
        // Setup drag and drop for result images
        document.addEventListener('dragstart', (e) => {
            const target = e.target;
            if (target.classList.contains('result-image') && target.dataset.filename) {
                const filename = target.dataset.filename;
                const downloadUrl = target.dataset.downloadUrl;
                
                // Create a virtual file for drag and drop
                e.dataTransfer.setData('DownloadURL', `image/${filename.split('.').pop()}:${filename}:${downloadUrl}`);
                e.dataTransfer.effectAllowed = 'copy';
                
                // Add visual feedback
                target.style.opacity = '0.5';
                
                console.log(`🖱️ Started dragging: ${filename}`);
            }
        });

        document.addEventListener('dragend', (e) => {
            const target = e.target;
            if (target.classList.contains('result-image')) {
                // Remove visual feedback
                target.style.opacity = '';
            }
        });
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.imageProcessor = new ImageEditor();
});
