// ระบบปรับแต่งรูปภาพ - Main Application
// ไฟล์หลักของแอปพลิเคชัน

// Global Variables
let uploadedImages = [];
let selectedImages = [];
let processedImages = [];
let currentImageIndex = -1;
let watermarkImage = null;
let watermarkFileName = '';
let watermarkPosition = 'top-right';
let cropRatio = 'original';
let activeFilter = 'none';
let allSelected = false;
let onlyEditImages = {}; // เก็บรายการรูปภาพที่มีการแก้ไขแยก

// Ensure global variables are accessible from window object
window.cropRatio = cropRatio;
window.activeFilter = activeFilter;
window.watermarkPosition = watermarkPosition;

// Global settings (ค่าปรับแต่งแบบ Global)
let globalSettings = { ...DEFAULT_GLOBAL_SETTINGS };

// DOM Elements
let dropzone, fileInput, selectFilesBtn, editorSection, thumbnailsContainer;
let toggleSelectionBtn, selectedCountEl, totalCountEl, previewImage, noSelectionMessage;
let processButton, resultsSection, resultsContainer, watermarkInput, watermarkDropzone;
let watermarkControls, watermarkPreview, watermarkImageEl, watermarkThumbnail, watermarkFilename;
let downloadZipBtn, downloadAllBtn, processedCountEl, processingProgress, progressBar, progressText;
let previewPrevBtn, previewNextBtn, previewCounter, cropOutline, clearAllDataBtn, clearResultsBtn;
let toggleEditModeBtn, toggleEditModeText, editModeBadge, themeToggleBtn;

// Theme settings
let currentTheme = 'dark'; // default to dark theme

/**
 * เริ่มต้นแอปพลิเคชัน
 */
function initApp() {
    console.log('✅ Starting app initialization');
    console.log('📊 DOM ready state:', document.readyState);
    console.log('📊 Document fully loaded:', document.readyState === 'complete');
    
    // โหลด DOM elements
    loadDOMElements();
    
    // สร้างฟังก์ชัน update buttons ใน app.js
    createLocalUpdateFunctions();
    
    // เริ่มต้น event listeners
    initEventListeners();
    
    // โหลดธีมที่บันทึกไว้
    loadSavedTheme();
    
    // ตรวจสอบสถานะ localStorage
    checkLocalStorageStatus();
    
    // โหลดสถานะเริ่มต้นของปุ่มต่างๆ
    initializeButtonStates();
    
    // พยายามโหลดข้อมูลจาก localStorage
    const savedData = loadFromLocalStorage();
    if (savedData && savedData.uploadedImages && savedData.uploadedImages.length > 0) {
        restoreFromSavedData(savedData);
    }
    
    // เพิ่มการตรวจสอบปุ่มหลังจากทุกอย่างเสร็จ
    setTimeout(() => {
        console.log('🔍 Final check of crop buttons after full initialization...');
        const cropButtons = document.querySelectorAll('.crop-option');
        console.log('📊 Found crop buttons:', cropButtons.length);
        
        cropButtons.forEach((btn, i) => {
            console.log(`  Button ${i}:`, {
                ratio: btn.dataset.ratio,
                text: btn.textContent.trim(),
                hasListener: btn._hasEventListener || false,
                style: btn.style.border
            });
        });
        
        // ลอง setup อีกครั้งถ้ายังไม่มี
        if (cropButtons.length > 0) {
            const hasListeners = Array.from(cropButtons).some(btn => btn._hasEventListener);
            if (!hasListeners) {
                console.log('🔄 No listeners found, setting up again...');
                initCropButtonHandlers();
            }
        }
        
        // บังคับ update ปุ่มทั้งหมด
        console.log('🔄 Force updating all buttons...');
        updateFilterButtons();
        updateCropButtons();
        updateWatermarkButtons();
        
        // บังคับให้ปุ่ม 16:9 active ถ้า cropRatio เป็น original
        if (cropRatio === 'original') {
            console.log('🔄 Forcing cropRatio to 16:9 to show outline...');
            cropRatio = '16:9';
            window.cropRatio = cropRatio;
            updateCropButtons();
            updateCropOutline();
        }
    }, 3000);
    
    console.log('ระบบปรับแต่งรูปภาพเริ่มต้นแล้ว');
}

/**
 * สร้างฟังก์ชัน update buttons ภายใน app.js
 */
function createLocalUpdateFunctions() {
    console.log('🔧 Creating local update functions...');
    
    // Update Filter Buttons Function
    window.updateFilterButtons = function() {
        console.log('🎯 updateFilterButtons called, activeFilter:', activeFilter);
        const filterButtons = document.querySelectorAll('.filter-option');
        console.log('Found filter buttons:', filterButtons.length);
        
        filterButtons.forEach((btn, index) => {
            const filterValue = btn.dataset.filter || btn.id.replace('filter-', '');
            const isActive = filterValue === activeFilter;
            
            console.log(`Filter Button ${index}: value="${filterValue}", active=${isActive}, element:`, btn);
            
            // 🔥 FORCE RESET: ลบ ALL classes และ styles ที่เป็นปัญหา
            btn.removeAttribute('class');
            btn.removeAttribute('style');
            
            // ใส่ base classes กลับ (ที่จำเป็น)
            btn.className = 'filter-option px-3 py-2 text-sm rounded border cursor-pointer transition-all duration-200';
            
            if (isActive) {
                // Set as active with DIRECT styling
                btn.style.cssText = `
                    background-color: #1e3a8a !important;
                    color: #93c5fd !important;
                    border-color: #3b82f6 !important;
                    border-width: 2px !important;
                    font-weight: 600 !important;
                    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5) !important;
                    transform: scale(1.02) !important;
                `;
                btn.classList.add('active');
                console.log(`✅ Set filter button ${index} as ACTIVE with FORCE styling`);
            } else {
                // Set as inactive with DIRECT styling
                btn.style.cssText = `
                    background-color: #374151 !important;
                    color: #d1d5db !important;
                    border-color: #6b7280 !important;
                    border-width: 1px !important;
                    font-weight: 400 !important;
                    box-shadow: none !important;
                    transform: scale(1) !important;
                `;
                console.log(`⭕ Set filter button ${index} as INACTIVE with FORCE styling`);
            }
        });
    };
    
    // Update Crop Buttons Function  
    window.updateCropButtons = function() {
        console.log('🎯 updateCropButtons called, cropRatio:', cropRatio);
        const cropButtons = document.querySelectorAll('.crop-option');
        console.log('Found crop buttons:', cropButtons.length);
        
        cropButtons.forEach((btn, i) => {
            const btnRatio = btn.dataset.ratio;
            const isActive = btnRatio === cropRatio;
            
            console.log(`Crop Button ${i}: ratio="${btnRatio}", cropRatio="${cropRatio}", active=${isActive}, element:`, btn);
            
            // 🔥 FORCE RESET: ลบ ALL classes และ styles ที่เป็นปัญหา
            btn.removeAttribute('class');
            btn.removeAttribute('style');
            
            // ใส่ base classes กลับ (ที่จำเป็น)
            btn.className = 'crop-option px-3 py-2 text-sm rounded border cursor-pointer transition-all duration-200';
            
            if (isActive) {
                // Set as active with DIRECT styling
                btn.style.cssText = `
                    background-color: #1e3a8a !important;
                    color: #93c5fd !important;
                    border-color: #3b82f6 !important;
                    border-width: 2px !important;
                    font-weight: 600 !important;
                    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5) !important;
                    transform: scale(1.02) !important;
                `;
                btn.classList.add('active');
                console.log(`✅ Set crop button ${i} as ACTIVE with FORCE styling`);
            } else {
                // Set as inactive with DIRECT styling
                btn.style.cssText = `
                    background-color: #374151 !important;
                    color: #d1d5db !important;
                    border-color: #6b7280 !important;
                    border-width: 1px !important;
                    font-weight: 400 !important;
                    box-shadow: none !important;
                    transform: scale(1) !important;
                `;
                console.log(`⭕ Set crop button ${i} as INACTIVE with FORCE styling`);
            }
            
            // Debug: แสดงค่า computed style หลังจาก force reset
            setTimeout(() => {
                const computedStyle = window.getComputedStyle(btn);
                console.log(`  Button ${i} AFTER FORCE RESET:`, {
                    backgroundColor: computedStyle.backgroundColor,
                    color: computedStyle.color,
                    borderColor: computedStyle.borderColor,
                    fontWeight: computedStyle.fontWeight,
                    boxShadow: computedStyle.boxShadow
                });
            }, 50);
        });
    };
    
    // Update Watermark Buttons Function
    window.updateWatermarkButtons = function() {
        console.log('🎯 updateWatermarkButtons called, watermarkPosition:', watermarkPosition);
        const watermarkButtons = document.querySelectorAll('.watermark-position');
        console.log('Found watermark buttons:', watermarkButtons.length);
        
        watermarkButtons.forEach((btn, index) => {
            const btnPosition = btn.dataset.position;
            const isActive = btnPosition === watermarkPosition;
            
            console.log(`Watermark Button ${index}: position="${btnPosition}", watermarkPosition="${watermarkPosition}", active=${isActive}, element:`, btn);
            
            // 🔥 FORCE RESET: ลบ ALL classes และ styles ที่เป็นปัญหา
            btn.removeAttribute('class');
            btn.removeAttribute('style');
            
            // ใส่ base classes กลับ (ที่จำเป็น)
            btn.className = 'watermark-position px-3 py-2 text-sm rounded border cursor-pointer transition-all duration-200';
            
            if (isActive) {
                // Set as active with DIRECT styling
                btn.style.cssText = `
                    background-color: #1e3a8a !important;
                    color: #93c5fd !important;
                    border-color: #3b82f6 !important;
                    border-width: 2px !important;
                    font-weight: 600 !important;
                    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5) !important;
                    transform: scale(1.02) !important;
                `;
                btn.classList.add('active');
                console.log(`✅ Set watermark button ${index} as ACTIVE with FORCE styling`);
            } else {
                // Set as inactive with DIRECT styling
                btn.style.cssText = `
                    background-color: #374151 !important;
                    color: #d1d5db !important;
                    border-color: #6b7280 !important;
                    border-width: 1px !important;
                    font-weight: 400 !important;
                    box-shadow: none !important;
                    transform: scale(1) !important;
                `;
                console.log(`⭕ Set watermark button ${index} as INACTIVE with FORCE styling`);
            }
        });
    };
    
    // Update Crop Outline Function
    window.updateCropOutline = function() {
        console.log('🎯 updateCropOutline called, cropRatio:', cropRatio);
        
        if (!cropOutline || !previewImage) {
            console.log('❌ Missing elements');
            return;
        }
        
        if (cropRatio === 'original') {
            console.log('📏 Crop ratio is original, hiding outline');
            cropOutline.classList.add('hidden');
            
            // แสดงข้อความแจ้งเตือนว่าไม่มีการครอป
            const infoDiv = document.getElementById('crop-info') || createCropInfoDiv();
            infoDiv.textContent = '🖼️ รูปภาพจะไม่ถูกครอป (ขนาดต้นฉบับ)';
            infoDiv.style.display = 'block';
            return;
        }
        
        // ซ่อนข้อความแจ้งเตือน
        const infoDiv = document.getElementById('crop-info');
        if (infoDiv) {
            infoDiv.style.display = 'none';
        }
        
        console.log('📏 Showing crop outline for ratio:', cropRatio);
        cropOutline.classList.remove('hidden');
        
        const imgWidth = previewImage.offsetWidth;
        const imgHeight = previewImage.offsetHeight;
        
        if (imgWidth === 0 || imgHeight === 0) {
            console.log('⚠️ Preview image has no dimensions, retrying...');
            setTimeout(() => window.updateCropOutline(), 100);
            return;
        }
        
        const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
        const targetRatio = widthRatio / heightRatio;
        const imageRatio = imgWidth / imgHeight;
        
        let outlineWidth, outlineHeight;
        
        if (imageRatio > targetRatio) {
            outlineHeight = imgHeight;
            outlineWidth = imgHeight * targetRatio;
        } else {
            outlineWidth = imgWidth;
            outlineHeight = imgWidth / targetRatio;
        }
        
        cropOutline.style.width = `${outlineWidth}px`;
        cropOutline.style.height = `${outlineHeight}px`;
        cropOutline.style.left = '0px';
        cropOutline.style.top = '0px';
        cropOutline.style.display = 'block';
        cropOutline.style.position = 'absolute';
        cropOutline.style.border = '2px solid #3b82f6';
        cropOutline.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
        
        console.log('✅ Crop outline updated successfully');
    };
    
    // สร้าง div สำหรับแสดงข้อมูลการครอป
    function createCropInfoDiv() {
        const infoDiv = document.createElement('div');
        infoDiv.id = 'crop-info';
        infoDiv.style.cssText = `
            position: absolute;
            top: 10px;
            left: 10px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 14px;
            z-index: 100;
            display: none;
        `;
        
        const previewContainer = previewImage.parentElement;
        if (previewContainer) {
            previewContainer.style.position = 'relative';
            previewContainer.appendChild(infoDiv);
        }
        
        return infoDiv;
    }
    
    // Create aliases for backward compatibility
    updateFilterButtons = window.updateFilterButtons;
    updateCropButtons = window.updateCropButtons;
    updateWatermarkButtons = window.updateWatermarkButtons;
    updateCropOutline = window.updateCropOutline;
    
    console.log('✅ Local update functions created successfully');
}

/**
 * โหลด DOM Elements
 */
function loadDOMElements() {
    // Main elements
    dropzone = document.getElementById('dropzone');
    fileInput = document.getElementById('file-input');
    selectFilesBtn = document.getElementById('select-files');
    editorSection = document.getElementById('editor-section');
    thumbnailsContainer = document.getElementById('thumbnails-container');
    
    // Selection elements
    toggleSelectionBtn = document.getElementById('toggle-selection');
    selectedCountEl = document.getElementById('selected-count');
    totalCountEl = document.getElementById('total-count');
    
    // Preview elements
    previewImage = document.getElementById('preview-image');
    noSelectionMessage = document.getElementById('no-selection-message');
    previewPrevBtn = document.getElementById('preview-prev');
    previewNextBtn = document.getElementById('preview-next');
    previewCounter = document.getElementById('preview-counter');
    cropOutline = document.getElementById('crop-outline');
    
    // Process elements
    processButton = document.getElementById('process-button');
    resultsSection = document.getElementById('results-section');
    resultsContainer = document.getElementById('results-container');
    processedCountEl = document.getElementById('processed-count');
    processingProgress = document.getElementById('processing-progress');
    progressBar = document.getElementById('progress-bar');
    progressText = document.getElementById('progress-text');
    
    // Watermark elements
    watermarkInput = document.getElementById('watermark-input');
    watermarkDropzone = document.getElementById('watermark-dropzone');
    watermarkControls = document.getElementById('watermark-controls');
    watermarkPreview = document.getElementById('watermark-preview');
    watermarkImageEl = document.getElementById('watermark-image');
    watermarkThumbnail = document.getElementById('watermark-thumbnail');
    watermarkFilename = document.getElementById('watermark-filename');
    
    // Action buttons
    downloadZipBtn = document.getElementById('download-zip');
    downloadAllBtn = document.getElementById('download-all');
    clearAllDataBtn = document.getElementById('clear-all-data');
    clearResultsBtn = document.getElementById('clear-results');
    
    // Edit mode elements
    toggleEditModeBtn = document.getElementById('toggle-edit-mode');
    toggleEditModeText = document.getElementById('toggle-edit-mode-text');
    editModeBadge = document.getElementById('edit-mode-badge');
    
    // Theme toggle
    themeToggleBtn = document.getElementById('theme-toggle');
}

/**
 * ลดขนาดรูปภาพเพื่อประหยัด localStorage
 */
function resizeImageForStorage(imageSrc, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // คำนวณขนาดใหม่โดยรักษาสัดส่วน
            let { width, height } = img;
            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }
            
            canvas.width = width;
            canvas.height = height;
            
            // วาดรูปภาพที่ขนาดใหม่
            ctx.drawImage(img, 0, 0, width, height);
            
            // แปลงเป็น base64 ด้วยคุณภาพที่กำหนด
            const resizedDataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(resizedDataUrl);
        };
        img.src = imageSrc;
    });
}

/**
 * เริ่มต้น Event Listeners
 */
function initEventListeners() {
    // File handling
    initFileHandlers();
    
    // Image selection
    initSelectionHandlers();
    
    // Preview navigation
    initPreviewHandlers();
    
    // Settings controls
    initSettingsHandlers();
    
    // Process and download
    initProcessHandlers();
    
    // Edit mode
    initEditModeHandlers();
    
    // Clear data
    initClearHandlers();
}

/**
 * เริ่มต้น Selection Handlers
 */
function initSelectionHandlers() {
    if (toggleSelectionBtn) {
        toggleSelectionBtn.addEventListener('click', toggleAllSelection);
    }
}

/**
 * เริ่มต้น Preview Handlers
 */
function initPreviewHandlers() {
    if (previewPrevBtn) {
        previewPrevBtn.addEventListener('click', showPreviousImage);
    }
    
    if (previewNextBtn) {
        previewNextBtn.addEventListener('click', showNextImage);
    }
}

/**
 * เริ่มต้น Settings Handlers
 */
function initSettingsHandlers() {
    console.log('🚀 initSettingsHandlers called');
    
    // รอให้ DOM พร้อมสำหรับ crop buttons - เพิ่มเวลารอมากขึ้น
    setTimeout(() => {
        initCropButtonHandlers();
    }, 500);
    
    // ลอง setup crop buttons หลายครั้ง
    setTimeout(() => {
        console.log('🔄 Second attempt to setup crop buttons...');
        initCropButtonHandlers();
    }, 1000);
    
    setTimeout(() => {
        console.log('🔄 Third attempt to setup crop buttons...');
        initCropButtonHandlers();
    }, 2000);
    
    // Brightness
    const brightnessSlider = document.getElementById('brightness');
    const brightnessInput = document.getElementById('brightness-input');
    if (brightnessSlider && brightnessInput) {
        brightnessSlider.addEventListener('input', (e) => {
            brightnessInput.value = e.target.value;
            saveCurrentSetting('brightness', parseInt(e.target.value));
            updatePreview();
        });
        brightnessInput.addEventListener('input', (e) => {
            brightnessSlider.value = e.target.value;
            saveCurrentSetting('brightness', parseInt(e.target.value));
            updatePreview();
        });
    }
    
    // Contrast
    const contrastSlider = document.getElementById('contrast');
    const contrastInput = document.getElementById('contrast-input');
    if (contrastSlider && contrastInput) {
        contrastSlider.addEventListener('input', (e) => {
            contrastInput.value = e.target.value;
            saveCurrentSetting('contrast', parseInt(e.target.value));
            updatePreview();
        });
        contrastInput.addEventListener('input', (e) => {
            contrastSlider.value = e.target.value;
            saveCurrentSetting('contrast', parseInt(e.target.value));
            updatePreview();
        });
    }
    
    // Temperature
    const temperatureSlider = document.getElementById('temperature');
    const temperatureInput = document.getElementById('temperature-input');
    if (temperatureSlider && temperatureInput) {
        temperatureSlider.addEventListener('input', (e) => {
            temperatureInput.value = e.target.value;
            saveCurrentSetting('temperature', parseInt(e.target.value));
            updatePreview();
        });
        temperatureInput.addEventListener('input', (e) => {
            temperatureSlider.value = e.target.value;
            saveCurrentSetting('temperature', parseInt(e.target.value));
            updatePreview();
        });
    }
    
    // Filter options
    document.querySelectorAll('.filter-option').forEach(btn => {
        btn.addEventListener('click', () => {
            activeFilter = btn.dataset.filter || btn.id.replace('filter-', '');
            window.activeFilter = activeFilter; // Sync with window object
            saveCurrentSetting('filter', activeFilter);
            
            // อัปเดตปุ่มฟิลเตอร์
            updateFilterButtons();
            
            // Force update หลังจาก 100ms
            setTimeout(() => {
                console.log('🔄 Force updating filter buttons after click...');
                updateFilterButtons();
            }, 100);
            updatePreview();
        });
    });
    
    // Watermark position
    document.querySelectorAll('.watermark-position').forEach(btn => {
        btn.addEventListener('click', () => {
            watermarkPosition = btn.dataset.position;
            window.watermarkPosition = watermarkPosition; // Sync with window object
            saveCurrentSetting('watermarkPosition', watermarkPosition);
            
            // อัปเดตปุ่มวอเตอร์มาร์ก
            updateWatermarkButtons();
            
            // Force update หลังจาก 100ms
            setTimeout(() => {
                console.log('🔄 Force updating watermark buttons after click...');
                updateWatermarkButtons();
            }, 100);
            updateWatermarkPreview();
        });
    });
    
    // Watermark size
    const watermarkSizeSlider = document.getElementById('watermark-size');
    const watermarkSizeInput = document.getElementById('watermark-size-input');
    if (watermarkSizeSlider && watermarkSizeInput) {
        watermarkSizeSlider.addEventListener('input', (e) => {
            watermarkSizeInput.value = e.target.value;
            saveCurrentSetting('watermarkSize', parseInt(e.target.value));
            updateWatermarkPreview();
        });
        watermarkSizeInput.addEventListener('input', (e) => {
            watermarkSizeSlider.value = e.target.value;
            saveCurrentSetting('watermarkSize', parseInt(e.target.value));
            updateWatermarkPreview();
        });
    }
    
    // Watermark opacity
    const watermarkOpacitySlider = document.getElementById('watermark-opacity');
    const watermarkOpacityInput = document.getElementById('watermark-opacity-input');
    if (watermarkOpacitySlider && watermarkOpacityInput) {
        watermarkOpacitySlider.addEventListener('input', (e) => {
            watermarkOpacityInput.value = e.target.value;
            saveCurrentSetting('watermarkOpacity', parseInt(e.target.value));
            updateWatermarkPreview();
        });
        watermarkOpacityInput.addEventListener('input', (e) => {
            watermarkOpacitySlider.value = e.target.value;
            saveCurrentSetting('watermarkOpacity', parseInt(e.target.value));
            updateWatermarkPreview();
        });
    }
}

/**
 * เริ่มต้น Crop Button Handlers แยกต่างหาก
 */
function initCropButtonHandlers() {
    console.log('🔥 initCropButtonHandlers called');
    
    // Crop options
    const cropButtons = document.querySelectorAll('.crop-option');
    console.log('🔍 Setting up crop button event listeners. Found buttons:', cropButtons.length);
    
    // Debug: แสดงปุ่มทั้งหมดที่พบ
    cropButtons.forEach((btn, i) => {
        console.log(`  Button ${i}:`, {
            ratio: btn.dataset.ratio,
            text: btn.textContent.trim(),
            id: btn.id,
            class: btn.className,
            hasEventListener: btn._hasEventListener || false
        });
    });
    
    console.log('🔍 Available functions:');
    console.log('  - updateCropButtons:', typeof updateCropButtons);
    console.log('  - updatePreview:', typeof updatePreview);
    console.log('  - updateCropOutline:', typeof updateCropOutline);
    console.log('  - saveCurrentSetting:', typeof saveCurrentSetting);
    
    if (cropButtons.length === 0) {
        console.error('❌ No crop buttons found! Checking DOM...');
        console.log('DOM ready state:', document.readyState);
        console.log('All buttons with crop-option class:', document.querySelectorAll('.crop-option'));
        
        // ลองรอเพิ่มเติม
        setTimeout(() => {
            console.log('🔄 Retrying crop button setup after additional delay...');
            initCropButtonHandlers();
        }, 1000);
        return;
    }
    
    cropButtons.forEach((btn, index) => {
        // ตรวจสอบว่ามี event listener แล้วหรือยัง
        if (btn._hasEventListener) {
            console.log(`⚠️ Button ${index} already has event listener, skipping...`);
            return;
        }
        
        console.log(`🔧 Setting up event listener for button ${index}: ratio="${btn.dataset.ratio}", text="${btn.textContent.trim()}", id="${btn.id}"`);
        
        // เพิ่มการปิดใช้งาน default behavior
        btn.addEventListener('mousedown', function(e) {
            e.preventDefault();
        });
        
        btn.addEventListener('click', function(e) {
            console.log('🎯 CROP BUTTON CLICKED! This should be working now...');
            console.log('  - Event object:', e);
            console.log('  - Button element:', this);
            console.log('  - Button ratio:', this.dataset.ratio);
            console.log('  - Button text:', this.textContent.trim());
            
            e.preventDefault();
            e.stopPropagation();
            
            cropRatio = this.dataset.ratio;
            window.cropRatio = cropRatio; // Sync with window object
            console.log('🔄 Updated cropRatio to:', cropRatio);
            
            // รีเซ็ต crop offset เมื่อเปลี่ยน crop ratio
            if (typeof cropOffsetX !== 'undefined') {
                cropOffsetX = 0;
                cropOffsetY = 0;
                if (typeof saveCurrentSetting === 'function') {
                    saveCurrentSetting('cropOffsetX', 0);
                    saveCurrentSetting('cropOffsetY', 0);
                }
            }
            
            if (typeof saveCurrentSetting === 'function') {
                saveCurrentSetting('cropRatio', cropRatio);
            } else {
                console.error('❌ saveCurrentSetting function not found!');
            }
            
            // อัปเดตปุ่มครอป
            console.log('🔧 Calling updateCropButtons()...');
            updateCropButtons();
            
            // Force update หลายครั้ง
            setTimeout(() => {
                console.log('🔄 Force updating crop buttons after 100ms...');
                updateCropButtons();
            }, 100);
            
            setTimeout(() => {
                console.log('🔄 Force updating crop buttons after 300ms...');
                updateCropButtons();
            }, 300);
            
            // Force manual button styling as fallback with more verbose logging
            console.log('🎨 Applying manual styling fallback...');
            document.querySelectorAll('.crop-option').forEach((b, i) => {
                console.log(`  Processing button ${i}: ${b === this ? 'ACTIVE' : 'inactive'}`);
                if (b === this) {
                    b.style.setProperty('background-color', '#1e3a8a', 'important');
                    b.style.setProperty('color', '#93c5fd', 'important');
                    b.style.setProperty('border-color', '#3b82f6', 'important');
                    b.style.setProperty('font-weight', '600', 'important');
                    b.style.setProperty('box-shadow', '0 0 0 3px rgba(59, 130, 246, 0.5)', 'important');
                    b.classList.add('active');
                    console.log('    Applied ACTIVE styles with glow effect');
                } else {
                    b.style.setProperty('background-color', '#374151', 'important');
                    b.style.setProperty('color', '#d1d5db', 'important');
                    b.style.setProperty('border-color', '#6b7280', 'important');
                    b.style.setProperty('font-weight', '400', 'important');
                    b.style.setProperty('box-shadow', 'none', 'important');
                    b.classList.remove('active');
                    console.log('    Applied inactive styles');
                }
            });
            
            if (typeof updatePreview === 'function') {
                console.log('🔧 Calling updatePreview()...');
                updatePreview();
            } else {
                console.error('❌ updatePreview function not found!');
            }
            
            console.log('🔧 Calling updateCropOutline()...');
            updateCropOutline();
            
            // Force update crop outline หลายครั้ง
            setTimeout(() => {
                console.log('🔄 Force updating crop outline after 200ms...');
                updateCropOutline();
            }, 200);
            
            setTimeout(() => {
                console.log('🔄 Force updating crop outline after 500ms...');
                updateCropOutline();
            }, 500);
            
            console.log('✅ Crop button click handler completed successfully!');
            
            // แสดงการแจ้งเตือนว่าทำงานแล้ว
            showAlert(`เปลี่ยนอัตราส่วนการครอปเป็น ${cropRatio} แล้ว`, 'success');
        });        // ทำเครื่องหมายว่าปุ่มนี้มี event listener แล้ว
        btn._hasEventListener = true;
        
        // เพิ่ม visual indicator
        btn.style.border = '2px solid green';
        btn.title = 'Event listener attached - ' + new Date().toLocaleTimeString();
    });
    
    console.log('✅ Crop button handlers setup completed!');
}

/**
 * เริ่มต้น Process Handlers
 */
function initProcessHandlers() {
    if (processButton) {
        processButton.addEventListener('click', handleProcessImages);
    }
    
    if (downloadZipBtn) {
        downloadZipBtn.addEventListener('click', downloadAsZip);
    }
    
    if (downloadAllBtn) {
        downloadAllBtn.addEventListener('click', downloadAllImages);
    }
}

/**
 * เริ่มต้น Edit Mode Handlers
 */
function initEditModeHandlers() {
    if (toggleEditModeBtn) {
        toggleEditModeBtn.addEventListener('click', toggleEditMode);
    }
}

/**
 * เริ่มต้น Clear Handlers
 */
function initClearHandlers() {
    if (clearAllDataBtn) {
        clearAllDataBtn.addEventListener('click', clearAllData);
    }
    
    if (clearResultsBtn) {
        clearResultsBtn.addEventListener('click', clearResults);
    }
    
    // ลบ theme toggle handler ออก - ใช้เฉพาะ Dark Theme
}

// ลบฟังก์ชัน toggleTheme ออก - ใช้เฉพาะ Dark Theme เท่านั้น

/**
 * โหลดธีมที่บันทึกไว้ - ใช้เฉพาะ Dark Theme
 */
function loadSavedTheme() {
    // ตั้งค่าเป็น Dark Theme เท่านั้น
    currentTheme = 'dark';
    
    const body = document.body;
    body.classList.add('dark', 'bg-dark-bg', 'text-gray-100');
    body.classList.remove('bg-gray-50', 'text-gray-900');
    
    console.log('🎨 Dark theme applied');
}

/**
 * เริ่มต้นสถานะของปุ่มต่างๆ
 */
function initializeButtonStates() {
    // ตั้งค่าเริ่มต้นสำหรับตัวแปร global
    activeFilter = globalSettings.filter || 'none';
    cropRatio = globalSettings.cropRatio || '16:9'; // เปลี่ยนจาก 'original' เป็น '16:9'
    watermarkPosition = globalSettings.watermarkPosition || 'top-right';
    
    // Sync with window object
    window.activeFilter = activeFilter;
    window.cropRatio = cropRatio;
    window.watermarkPosition = watermarkPosition;
    
    console.log('🚀 Initialize button states:');
    console.log('  activeFilter:', activeFilter);
    console.log('  cropRatio:', cropRatio);
    console.log('  watermarkPosition:', watermarkPosition);
    
    // ตรวจสอบว่าปุ่มมีอยู่จริง
    const cropButtons = document.querySelectorAll('.crop-option');
    console.log('  Found crop buttons:', cropButtons.length);
    cropButtons.forEach((btn, i) => {
        console.log(`    Crop button ${i}: ratio="${btn.dataset.ratio}"`);
    });
    
    // อัปเดตสถานะปุ่มต่างๆ
    console.log('🔧 Calling updateFilterButtons()...');
    updateFilterButtons();
    
    console.log('🔧 Calling updateCropButtons()...');
    updateCropButtons();
    
    console.log('🔧 Calling updateWatermarkButtons()...');
    updateWatermarkButtons();
    
    // อัปเดตปุ่มอีกครั้งหลังจาก DOM ready เล็กน้อย
    setTimeout(() => {
        console.log('🔄 Re-updating buttons after delay...');
        updateFilterButtons();
        updateCropButtons();
        updateWatermarkButtons();
    }, 100);
    
    // เพิ่มการ update อีกครั้งหลังจาก 1 วินาที เพื่อให้แน่ใจ
    setTimeout(() => {
        console.log('🔄 Final update of buttons after 1 second...');
        updateFilterButtons();
        updateCropButtons();
        updateWatermarkButtons();
    }, 1000);
}

/**
 * จัดการการประมวลผลรูปภาพ
 */
async function handleProcessImages() {
    try {
        // แสดง results section
        if (resultsSection) {
            resultsSection.classList.remove('hidden');
        }
        
        // รับรูปแบบไฟล์ที่เลือก
        const formatRadio = document.querySelector('input[name="format"]:checked');
        const outputFormat = formatRadio ? formatRadio.value : 'webp';
        
        // ประมวลผลรูปภาพ
        const results = await processImages(
            selectedImages, 
            uploadedImages, 
            globalSettings, 
            onlyEditImages, 
            outputFormat
        );
        
        // เพิ่มผลลัพธ์เข้าไปในรายการ
        processedImages.push(...results);
        
        // อัปเดตจำนวน
        if (processedCountEl) {
            processedCountEl.textContent = processedImages.length;
        }
        
        // บันทึกข้อมูล metadata ลง localStorage  
        saveProcessedImagesToLocalStorage();
        
        showAlert(`ประมวลผลเสร็จสิ้น ${results.length} รูป`, 'success');
        
    } catch (error) {
        console.error('Error in handleProcessImages:', error);
        showAlert(error.message || 'เกิดข้อผิดพลาดในการประมวลผล', 'error');
    }
}

/**
 * กู้คืนข้อมูลจากที่บันทึกไว้
 * @param {Object} savedData - ข้อมูลที่บันทึกไว้
 */
function restoreFromSavedData(savedData) {
    // กู้คืนรูปภาพที่อัปโหลด
    if (savedData.uploadedImages) {
        uploadedImages = savedData.uploadedImages;
    }
    
    // กู้คืนรูปภาพที่ประมวลผลแล้ว
    if (savedData.processedImages) {
        processedImages = savedData.processedImages;
    }
    
    // กู้คืนการเลือกรูปภาพ
    if (savedData.selectedImages) {
        selectedImages = savedData.selectedImages;
    }
    
    // กู้คืนสถานะการเลือกทั้งหมด
    if (savedData.allSelected !== undefined) {
        allSelected = savedData.allSelected;
    }
    
    // กู้คืนการตั้งค่า Global
    if (savedData.globalSettings) {
        globalSettings = { ...DEFAULT_GLOBAL_SETTINGS, ...savedData.globalSettings };
    }
    
    // กู้คืนการตั้งค่าเฉพาะ
    if (savedData.onlyEditImages) {
        onlyEditImages = savedData.onlyEditImages;
    }
    
    // กู้คืนรูปลายน้ำ
    if (savedData.watermarkImage) {
        watermarkImage = new Image();
        watermarkImage.onload = () => {
            if (watermarkControls) {
                watermarkControls.classList.remove('hidden');
            }
            
            // แสดงชื่อไฟล์และภาพตัวอย่าง
            watermarkFileName = savedData.watermarkFileName || 'watermark.png';
            if (watermarkFilename) {
                watermarkFilename.textContent = truncateFilename(watermarkFileName, 30);
            }
            if (watermarkThumbnail) {
                watermarkThumbnail.src = savedData.watermarkImage;
            }
        };
        watermarkImage.src = savedData.watermarkImage;
    }
    
    // กู้คืน UI
    restoreUI();
}

/**
 * กู้คืน UI ตามข้อมูลที่บันทึกไว้
 */
function restoreUI() {
    // แสดง editor section
    if (editorSection) {
        editorSection.classList.remove('hidden');
    }
    
    // อัปเดตจำนวนรูปภาพ
    updateImageCounts();
    
    // สร้าง thumbnails
    createThumbnails();
    
    // อัปเดตปุ่มเลือกทั้งหมด
    updateToggleSelectionButton();
    
    // แสดงรูปภาพที่ประมวลผลแล้ว
    if (processedImages.length > 0) {
        showProcessedResults();
    }
    
    // แสดงตัวอย่างรูปภาพ
    if (selectedImages.length > 0) {
        currentImageIndex = selectedImages[0];
        updatePreview();
        updatePreviewNavigation();
    }
}

/**
 * ประมวลผลรูปภาพที่เลือก
 */
function processImages() {
    if (selectedImages.length === 0) {
        alert(ERROR_MESSAGES.NO_IMAGES_SELECTED);
        return;
    }

    // Show results section
    resultsSection.classList.remove('hidden');

    // Show progress
    processingProgress.classList.remove('hidden');
    progressBar.style.width = '0%';
    progressText.textContent = '0%';

    // Get default settings
    const defaultFormat = document.querySelector('input[name="format"]:checked').value;

    // Process each selected image
    let processed = 0;
    const imagesToProcess = selectedImages.length;

    // Process images one by one to avoid browser freezing
    function processNext(index) {
        if (index >= selectedImages.length) {
            processingProgress.classList.add('hidden');
            saveProcessedImagesToLocalStorage();
            return;
        }

        const imageIndex = selectedImages[index];
        const image = uploadedImages[imageIndex];

        // Create a placeholder for this image
        const resultItem = document.createElement('div');
        resultItem.className = 'relative bg-gray-800 rounded-lg overflow-hidden border border-gray-700';
        resultItem.innerHTML = `
            <div class="flex items-center justify-center h-48 bg-gray-900">
                <div class="loading-spinner"></div>
            </div>
            <div class="p-3 bg-gray-800">
                <p class="text-sm text-gray-200 truncate">${image.name}</p>
                <p class="text-xs text-gray-400">กำลังประมวลผล...</p>
            </div>
        `;
        resultsContainer.appendChild(resultItem);

        // Process the image
        setTimeout(() => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Create image element
            const img = new Image();
            img.onload = () => {
                // ตรวจสอบว่าใช้การตั้งค่าแบบ Global หรือ Only
                let settings;
                if (isImageOnlyEdit(imageIndex)) {
                    settings = onlyEditImages[imageIndex];
                } else {
                    settings = globalSettings;
                }

                // Set canvas dimensions based on crop ratio
                let canvasWidth = img.width;
                let canvasHeight = img.height;
                let sourceX = 0;
                let sourceY = 0;
                let sourceWidth = img.width;
                let sourceHeight = img.height;

                if (settings.cropRatio !== 'original') {
                    // ใช้ฟังก์ชัน calculateCropDimensions แทนการคำนวณเอง
                    const cropOffsetX = settings.cropOffsetX || 0;
                    const cropOffsetY = settings.cropOffsetY || 0;
                    
                    // แปลงค่า offset จากขนาด preview เป็นขนาดจริงของรูป
                    const previewImage = document.getElementById('preview-image');
                    let scaledOffsetX = 0;
                    let scaledOffsetY = 0;
                    
                    if (previewImage && previewImage.offsetWidth > 0 && previewImage.offsetHeight > 0) {
                        const scaleX = img.width / previewImage.offsetWidth;
                        const scaleY = img.height / previewImage.offsetHeight;
                        scaledOffsetX = cropOffsetX * scaleX;
                        scaledOffsetY = cropOffsetY * scaleY;
                    }
                    
                    const cropData = calculateCropDimensions(img.width, img.height, settings.cropRatio, scaledOffsetX, scaledOffsetY);
                    
                    sourceX = cropData.sourceX;
                    sourceY = cropData.sourceY;
                    sourceWidth = cropData.sourceWidth;
                    sourceHeight = cropData.sourceHeight;
                    canvasWidth = cropData.width;
                    canvasHeight = cropData.height;
                    
                    console.log('Crop with offset - sourceX:', sourceX, 'sourceY:', sourceY);
                }

                // จำกัดขนาดสูงสุดไม่เกิน 2048px
                const maxSize = CONFIG.MAX_OUTPUT_SIZE;
                if (canvasWidth > maxSize || canvasHeight > maxSize) {
                    const aspectRatio = canvasWidth / canvasHeight;
                    if (canvasWidth >= canvasHeight) {
                        canvasWidth = maxSize;
                        canvasHeight = Math.round(maxSize / aspectRatio);
                    } else {
                        canvasHeight = maxSize;
                        canvasWidth = Math.round(maxSize * aspectRatio);
                    }
                }

                console.log('Original size:', img.width, 'x', img.height);
                console.log('After crop:', sourceWidth, 'x', sourceHeight);
                console.log('Final size:', canvasWidth, 'x', canvasHeight);

                canvas.width = canvasWidth;
                canvas.height = canvasHeight;

                // Draw image with crop
                ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvasWidth, canvasHeight);

                // Apply filters
                let filterString = '';
                filterString += `brightness(${100 + settings.brightness}%) `;
                filterString += `contrast(${100 + settings.contrast}%) `;

                // Add temperature
                const tempNormalized = (settings.temperature - 6500) / 100;
                if (tempNormalized > 0) {
                    filterString += `sepia(${tempNormalized / 40}) `;
                } else if (tempNormalized < 0) {
                    filterString += `hue-rotate(${Math.abs(tempNormalized) * 0.9}deg) saturate(${100 + Math.abs(tempNormalized) * 0.2}%) `;
                }

                // Add selected filter
                if (settings.filter === 'grayscale') {
                    filterString += 'grayscale(100%) ';
                } else if (settings.filter === 'sepia') {
                    filterString += 'sepia(70%) ';
                }

                if (filterString) {
                    ctx.filter = filterString;
                    const tempCanvas = document.createElement('canvas');
                    tempCanvas.width = canvasWidth;
                    tempCanvas.height = canvasHeight;
                    const tempCtx = tempCanvas.getContext('2d');
                    tempCtx.drawImage(canvas, 0, 0);

                    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
                    ctx.drawImage(tempCanvas, 0, 0);
                    ctx.filter = 'none';
                }

                // Add watermark if available
                if (watermarkImage) {
                    const cropArea = canvasWidth * canvasHeight;
                    const watermarkSizePercent = settings.watermarkSize / 100;
                    const watermarkSizePixels = Math.sqrt(cropArea * watermarkSizePercent);
                    const watermarkRatio = watermarkImage.width / watermarkImage.height;

                    let watermarkW, watermarkH;
                    if (watermarkRatio >= 1) {
                        watermarkW = watermarkSizePixels;
                        watermarkH = watermarkW / watermarkRatio;
                    } else {
                        watermarkH = watermarkSizePixels;
                        watermarkW = watermarkH * watermarkRatio;
                    }

                    // Set watermark position
                    let watermarkX, watermarkY;
                    const padding = 10;
                    switch (settings.watermarkPosition) {
                        case 'top-left':
                            watermarkX = padding;
                            watermarkY = padding;
                            break;
                        case 'top-center':
                            watermarkX = (canvasWidth - watermarkW) / 2;
                            watermarkY = padding;
                            break;
                        case 'top-right':
                            watermarkX = canvasWidth - watermarkW - padding;
                            watermarkY = padding;
                            break;
                        case 'middle-left':
                            watermarkX = padding;
                            watermarkY = (canvasHeight - watermarkH) / 2;
                            break;
                        case 'middle-center':
                            watermarkX = (canvasWidth - watermarkW) / 2;
                            watermarkY = (canvasHeight - watermarkH) / 2;
                            break;
                        case 'middle-right':
                            watermarkX = canvasWidth - watermarkW - padding;
                            watermarkY = (canvasHeight - watermarkH) / 2;
                            break;
                        case 'bottom-left':
                            watermarkX = padding;
                            watermarkY = canvasHeight - watermarkH - padding;
                            break;
                        case 'bottom-center':
                            watermarkX = (canvasWidth - watermarkW) / 2;
                            watermarkY = canvasHeight - watermarkH - padding;
                            break;
                        case 'bottom-right':
                            watermarkX = canvasWidth - watermarkW - padding;
                            watermarkY = canvasHeight - watermarkH - padding;
                            break;
                    }

                    ctx.globalAlpha = settings.watermarkOpacity / 100;
                    ctx.drawImage(watermarkImage, watermarkX, watermarkY, watermarkW, watermarkH);
                    ctx.globalAlpha = 1.0;
                }

                // Convert to selected format
                let outputFormat, quality;
                switch (defaultFormat) {
                    case 'webp':
                        outputFormat = 'image/webp';
                        quality = 0.8;
                        break;
                    case 'png':
                        outputFormat = 'image/png';
                        quality = 1;
                        break;
                    case 'jpeg':
                        outputFormat = 'image/jpeg';
                        quality = 0.9;
                        break;
                }

                const processedImageData = canvas.toDataURL(outputFormat, quality);
                const extension = defaultFormat === 'jpeg' ? 'jpg' : defaultFormat;
                const fileName = image.name.replace(/\.[^/.]+$/, '') + '.' + extension;

                processedImages.push({
                    original: image,
                    processed: processedImageData,
                    fileName: fileName,
                    timestamp: new Date().getTime()
                });

                // Update result item
                resultItem.innerHTML = `
                    <div class="processed-image-container relative h-48 overflow-hidden">
                        <img src="${processedImageData}" class="w-full h-full object-contain" alt="${fileName}">
                        <div class="original-image absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                            <img src="${image.src}" class="w-full h-full object-contain" alt="Original">
                            <span class="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">ภาพต้นฉบับ</span>
                        </div>
                    </div>
                    <div class="p-3 bg-gray-800">
                        <p class="text-sm text-gray-200 truncate">${fileName}</p>
                        <div class="flex justify-between mt-2">
                            <a href="${processedImageData}" download="${fileName}" class="download-btn bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 px-3 rounded transition duration-200">
                                ดาวน์โหลด
                            </a>
                            <button class="delete-btn bg-red-600 hover:bg-red-700 text-white text-xs py-1 px-3 rounded transition duration-200" data-index="${processedImages.length - 1}">
                                ลบ
                            </button>
                        </div>
                    </div>
                `;

                // Add event listener to delete button
                resultItem.querySelector('.delete-btn').addEventListener('click', function () {
                    const index = parseInt(this.dataset.index);
                    deleteProcessedImage(index, resultItem);
                });

                // Update progress
                processed++;
                const progress = Math.round((processed / imagesToProcess) * 100);
                progressBar.style.width = `${progress}%`;
                progressText.textContent = `${progress}%`;
                processedCountEl.textContent = processedImages.length;

                // Process next image
                processNext(index + 1);
            };
            img.src = image.src;
        }, 100);
    }

    // Start processing
    processNext(0);
}

/**
 * ตรวจสอบว่ารูปภาพเป็นการแก้ไขแยกหรือไม่
 */
function isImageOnlyEdit(index) {
    return onlyEditImages.hasOwnProperty(index);
}

/**
 * ลบรูปภาพที่ประมวลผลแล้ว
 */
function deleteProcessedImage(index, element) {
    processedImages.splice(index, 1);
    element.remove();

    // Update indices for remaining buttons
    document.querySelectorAll('.delete-btn').forEach(btn => {
        const btnIndex = parseInt(btn.dataset.index);
        if (btnIndex > index) {
            btn.dataset.index = btnIndex - 1;
        }
    });

    // Update count
    processedCountEl.textContent = processedImages.length;

    // บันทึกการเปลี่ยนแปลงลง localStorage
    saveProcessedImagesToLocalStorage();

    // ซ่อนส่วนผลลัพธ์ถ้าไม่มีรูปภาพที่ประมวลผลแล้ว
    if (processedImages.length === 0) {
        resultsSection.classList.add('hidden');
    }
}

/**
 * ตรวจสอบสถานะ localStorage และแสดงรายงาน
 */
function checkLocalStorageStatus() {
    try {
        const usage = reportLocalStorageUsage();
        
        // ถ้าใช้งานเกิน 80% ให้แสดงข้อความเตือน
        const usagePercent = parseFloat(usage.usagePercentage);
        
        // อัปเดตการแสดงผลในหน้าเว็บ
        const storageStatus = document.getElementById('storage-status');
        const storageUsage = document.getElementById('storage-usage');
        
        if (storageStatus && storageUsage) {
            storageUsage.textContent = `${usagePercent.toFixed(1)}%`;
            
            // แสดงสถานะถ้าใช้งานเกิน 50%
            if (usagePercent > 50) {
                storageStatus.classList.remove('hidden');
                
                // เปลี่ยนสีตามระดับการใช้งาน
                if (usagePercent > 95) {
                    storageStatus.className = 'text-sm text-red-400';
                } else if (usagePercent > 80) {
                    storageStatus.className = 'text-sm text-orange-400';
                } else {
                    storageStatus.className = 'text-sm text-yellow-400';
                }
            } else {
                storageStatus.classList.add('hidden');
            }
        }
        
        if (usagePercent > 80) {
            console.warn('⚠️ localStorage ใกล้เต็มแล้ว (' + usage.usagePercentage + ') - แนะนำให้ล้างข้อมูลเก่า');
            
            // แสดงข้อความเตือนให้ผู้ใช้
            if (usagePercent > 95) {
                alert('⚠️ พื้นที่เก็บข้อมูลเกือบเต็มแล้ว!\n\nกรุณาล้างข้อมูลเก่าหรือลบรูปภาพบางส่วน\nเพื่อให้ระบบทำงานได้อย่างปกติ');
            }
        }
        
        console.log('💾 localStorage Usage:', usage.usagePercentage);
        return usage;
    } catch (error) {
        console.error('❌ Error checking localStorage:', error);
        alert('⚠️ มีปัญหาในการเข้าถึงพื้นที่เก็บข้อมูล\nรูปภาพขนาดใหญ่เกินไปอาจไม่สามารถบันทึกได้');
        return null;
    }
}

/**
 * ล้างข้อมูลที่ไม่จำเป็นออกจาก localStorage
 */
function cleanupStorageData() {
    if (confirm('ต้องการล้างข้อมูลขนาดใหญ่ (รูปภาพที่ประมวลผล) ออกจาก localStorage หรือไม่?\n\nการดำเนินการนี้จะไม่ลบการตั้งค่าและรูปภาพที่อัปโหลด')) {
        const success = cleanupLocalStorage();
        if (success) {
            alert('ล้างข้อมูลขนาดใหญ่สำเร็จแล้ว');
            checkLocalStorageStatus();
        } else {
            alert('เกิดข้อผิดพลาดในการล้างข้อมูล');
        }
    }
}

/**
 * แสดงข้อความเตือนเกี่ยวกับขนาดรูปภาพ
 */
function showImageSizeWarning() {
    const warningDiv = document.createElement('div');
    warningDiv.id = 'size-warning';
    warningDiv.innerHTML = `
        <div style="
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #f59e0b, #d97706);
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1000;
            max-width: 350px;
            font-size: 14px;
            line-height: 1.4;
        ">
            <div style="font-weight: bold; margin-bottom: 8px;">⚠️ รูปภาพขนาดใหญ่</div>
            <div>รูปภาพที่อัปโหลดมีขนาดใหญ่เกินไป อาจไม่สามารถบันทึกลง localStorage ได้</div>
            <div style="margin-top: 8px; font-size: 12px; opacity: 0.9;">
                แนะนำ: ใช้รูปภาพขนาดไม่เกิน 2MB
            </div>
            <button onclick="document.getElementById('size-warning').remove()" 
                    style="
                        position: absolute;
                        top: 8px;
                        right: 8px;
                        background: none;
                        border: none;
                        color: white;
                        font-size: 16px;
                        cursor: pointer;
                        opacity: 0.7;
                    ">×</button>
        </div>
    `;
    
    document.body.appendChild(warningDiv);
    
    // ลบข้อความเตือนอัตโนมัติหลังจาก 8 วินาที
    setTimeout(() => {
        const warning = document.getElementById('size-warning');
        if (warning) {
            warning.remove();
        }
    }, 8000);
}

/**
 * แสดงข้อความแจ้งเตือน
 */
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.id = 'alert-notification';
    
    let bgColor, textColor, icon;
    switch(type) {
        case 'success':
            bgColor = '#10b981';
            textColor = 'white';
            icon = '✅';
            break;
        case 'error':
            bgColor = '#ef4444';
            textColor = 'white';
            icon = '❌';
            break;
        case 'warning':
            bgColor = '#f59e0b';
            textColor = 'white';
            icon = '⚠️';
            break;
        default:
            bgColor = '#3b82f6';
            textColor = 'white';
            icon = 'ℹ️';
    }
    
    alertDiv.innerHTML = `
        <div style="
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${bgColor};
            color: ${textColor};
            padding: 12px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1000;
            font-size: 14px;
            font-weight: 500;
            animation: slideDown 0.3s ease-out;
        ">
            ${icon} ${message}
        </div>
    `;
    
    // เพิ่ม CSS animation
    if (!document.getElementById('alert-styles')) {
        const style = document.createElement('style');
        style.id = 'alert-styles';
        style.textContent = `
            @keyframes slideDown {
                from { transform: translateX(-50%) translateY(-20px); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(alertDiv);
    
    // ลบ alert อัตโนมัติหลังจาก 3 วินาที
    setTimeout(() => {
        if (alertDiv) {
            alertDiv.style.opacity = '0';
            alertDiv.style.transform = 'translateX(-50%) translateY(-20px)';
            setTimeout(() => alertDiv.remove(), 300);
        }
    }, 3000);
}

/**
 * ล้างข้อมูลทั้งหมด
 */
function clearAllData() {
    if (confirm(ERROR_MESSAGES.CONFIRM_CLEAR_ALL)) {
        clearLocalStorage();
        location.reload();
    }
}

// เริ่มต้นแอปพลิเคชันเมื่อ DOM พร้อม
document.addEventListener('DOMContentLoaded', initApp);
