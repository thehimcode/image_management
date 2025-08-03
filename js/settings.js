// ระบบปรับแต่งรูปภาพ - Settings Management
// จัดการการตั้งค่าและโหมดการแก้ไข

/**
 * บันทึกการตั้งค่าปัจจุบัน (Global หรือ Only)
 * @param {string} setting - ชื่อการตั้งค่า
 * @param {*} value - ค่าที่จะบันทึก
 */
function saveCurrentSetting(setting, value) {
    if (currentImageIndex === -1) return;
    
    if (isImageOnlyEdit(currentImageIndex, onlyEditImages)) {
        // บันทึกเป็นการตั้งค่าเฉพาะ
        onlyEditImages[currentImageIndex][setting] = value;
    } else {
        // บันทึกเป็นการตั้งค่า Global
        globalSettings[setting] = value;
    }
    
    // บันทึกลง localStorage
    saveSettingsToLocalStorage(globalSettings, onlyEditImages);
}

/**
 * สลับโหมดการแก้ไข (Global <-> Only)
 */
function toggleEditMode() {
    if (currentImageIndex === -1) {
        showAlert('กรุณาเลือกรูปภาพก่อน', 'warning');
        return;
    }
    
    if (isImageOnlyEdit(currentImageIndex, onlyEditImages)) {
        // เปลี่ยนจาก Only เป็น Global
        switchToGlobalMode();
    } else {
        // เปลี่ยนจาก Global เป็น Only
        switchToOnlyMode();
    }
    
    // บันทึกลง localStorage
    saveSettingsToLocalStorage(globalSettings, onlyEditImages);
    
    // อัปเดตตัวอย่าง
    updatePreview();
}

/**
 * เปลี่ยนเป็นโหมด Global
 */
function switchToGlobalMode() {
    // รับการตั้งค่าปัจจุบัน (รวมค่า offset ที่อาจปรับแล้ว)
    const currentSettings = getCurrentSettings();
    
    // อัปเดต Global settings ด้วยค่าปัจจุบัน
    Object.assign(globalSettings, currentSettings);
    
    // ลบการตั้งค่าเฉพาะ
    delete onlyEditImages[currentImageIndex];
    
    // โหลดการตั้งค่า Global ใหม่
    loadGlobalSettings();
    
    // อัปเดต UI
    updateEditModeUI(false);
    
    // อัปเดต thumbnail
    const thumbnail = document.querySelector(`.image-thumbnail[data-index="${currentImageIndex}"]`);
    if (thumbnail) {
        thumbnail.classList.remove('only-edit');
    }
    
    // บันทึกลง localStorage
    saveSettingsToLocalStorage(globalSettings, onlyEditImages);
    
    showAlert('เปลี่ยนเป็นโหมดปรับรวมแล้ว', 'info');
}

/**
 * เปลี่ยนเป็นโหมด Only Edit
 */
function switchToOnlyMode() {
    // รับการตั้งค่าปัจจุบัน (รวมค่า offset ที่อาจปรับแล้ว)
    const currentSettings = getCurrentSettings();
    
    // บันทึกเป็นการตั้งค่าเฉพาะ
    onlyEditImages[currentImageIndex] = { ...currentSettings };
    
    // อัปเดต UI
    updateEditModeUI(true);
    
    // อัปเดต thumbnail
    const thumbnail = document.querySelector(`.image-thumbnail[data-index="${currentImageIndex}"]`);
    if (thumbnail) {
        thumbnail.classList.add('only-edit');
    }
    
    // บันทึกลง localStorage
    saveSettingsToLocalStorage(globalSettings, onlyEditImages);
    
    showAlert('เปลี่ยนเป็นโหมดแก้ไขแยกแล้ว', 'info');
}

/**
 * รีเซ็ตการตั้งค่าทั้งหมด
 */
function resetAllSettings() {
    if (confirm('คุณต้องการรีเซ็ตการตั้งค่าทั้งหมดใช่หรือไม่?')) {
        // รีเซ็ต Global settings
        globalSettings = { ...DEFAULT_GLOBAL_SETTINGS };
        
        // ล้างการตั้งค่าเฉพาะทั้งหมด
        onlyEditImages = {};
        
        // อัปเดต active variables
        activeFilter = globalSettings.filter;
        cropRatio = globalSettings.cropRatio;
        watermarkPosition = globalSettings.watermarkPosition;
        
        // โหลดการตั้งค่า Global ลง UI
        loadGlobalSettings();
        
        // อัปเดต thumbnails
        document.querySelectorAll('.image-thumbnail').forEach(thumbnail => {
            thumbnail.classList.remove('only-edit');
        });
        
        // อัปเดตตัวอย่าง
        if (currentImageIndex !== -1) {
            updatePreview();
        }
        
        // บันทึกลง localStorage
        saveSettingsToLocalStorage(globalSettings, onlyEditImages);
        
        showAlert('รีเซ็ตการตั้งค่าแล้ว', 'success');
    }
}

/**
 * คัดลอกการตั้งค่าจากรูปปัจจุบันไปยังรูปอื่น
 */
function copySettingsToOthers() {
    if (currentImageIndex === -1) {
        showAlert('กรุณาเลือกรูปภาพก่อน', 'warning');
        return;
    }
    
    if (selectedImages.length <= 1) {
        showAlert('กรุณาเลือกรูปภาพมากกว่า 1 รูป', 'warning');
        return;
    }
    
    if (confirm('คุณต้องการคัดลอกการตั้งค่าจากรูปนี้ไปยังรูปอื่นที่เลือกไว้ใช่หรือไม่?')) {
        const currentSettings = getCurrentSettings();
        
        // คัดลอกไปยังรูปอื่นที่เลือกไว้
        selectedImages.forEach(index => {
            if (index !== currentImageIndex) {
                onlyEditImages[index] = { ...currentSettings };
                
                // อัปเดต thumbnail
                const thumbnail = document.querySelector(`.image-thumbnail[data-index="${index}"]`);
                if (thumbnail) {
                    thumbnail.classList.add('only-edit');
                }
            }
        });
        
        // บันทึกลง localStorage
        saveSettingsToLocalStorage(globalSettings, onlyEditImages);
        
        showAlert(`คัดลอกการตั้งค่าไปยังรูปอื่น ${selectedImages.length - 1} รูปแล้ว`, 'success');
    }
}

/**
 * ลบการตั้งค่าเฉพาะของรูปที่เลือก
 */
function removeOnlySettings() {
    if (currentImageIndex === -1) {
        showAlert('กรุณาเลือกรูปภาพก่อน', 'warning');
        return;
    }
    
    if (!isImageOnlyEdit(currentImageIndex, onlyEditImages)) {
        showAlert('รูปนี้ไม่มีการตั้งค่าเฉพาะ', 'info');
        return;
    }
    
    if (confirm('คุณต้องการลบการตั้งค่าเฉพาะของรูปนี้ใช่หรือไม่?')) {
        switchToGlobalMode();
    }
}

/**
 * บันทึกการตั้งค่าเป็น Preset
 * @param {string} presetName - ชื่อ Preset
 */
function savePreset(presetName) {
    if (!presetName || presetName.trim() === '') {
        showAlert('กรุณาระบุชื่อ Preset', 'warning');
        return;
    }
    
    const currentSettings = getCurrentSettings();
    
    try {
        // ดึง presets ที่มีอยู่
        const savedPresets = localStorage.getItem('imageEditingPresets');
        const presets = savedPresets ? JSON.parse(savedPresets) : {};
        
        // เพิ่ม preset ใหม่
        presets[presetName] = {
            ...currentSettings,
            createdAt: new Date().getTime()
        };
        
        // บันทึกลง localStorage
        localStorage.setItem('imageEditingPresets', JSON.stringify(presets));
        
        showAlert(`บันทึก Preset "${presetName}" แล้ว`, 'success');
        
        // อัปเดตรายการ presets
        updatePresetsList();
    } catch (e) {
        console.error('Error saving preset:', e);
        showAlert('ไม่สามารถบันทึก Preset ได้', 'error');
    }
}

/**
 * โหลด Preset
 * @param {string} presetName - ชื่อ Preset
 */
function loadPreset(presetName) {
    try {
        const savedPresets = localStorage.getItem('imageEditingPresets');
        const presets = savedPresets ? JSON.parse(savedPresets) : {};
        
        if (!presets[presetName]) {
            showAlert('ไม่พบ Preset ที่ระบุ', 'error');
            return;
        }
        
        const presetSettings = presets[presetName];
        
        // ใช้การตั้งค่าจาก preset
        applySettings(presetSettings);
        
        showAlert(`โหลด Preset "${presetName}" แล้ว`, 'success');
    } catch (e) {
        console.error('Error loading preset:', e);
        showAlert('ไม่สามารถโหลด Preset ได้', 'error');
    }
}

/**
 * ใช้การตั้งค่า
 * @param {Object} settings - การตั้งค่าที่จะใช้
 */
function applySettings(settings) {
    // อัปเดต UI controls
    const brightnessSlider = document.getElementById('brightness');
    const brightnessInput = document.getElementById('brightness-input');
    if (brightnessSlider && brightnessInput) {
        brightnessSlider.value = settings.brightness || 0;
        brightnessInput.value = settings.brightness || 0;
    }
    
    const contrastSlider = document.getElementById('contrast');
    const contrastInput = document.getElementById('contrast-input');
    if (contrastSlider && contrastInput) {
        contrastSlider.value = settings.contrast || 0;
        contrastInput.value = settings.contrast || 0;
    }
    
    const temperatureSlider = document.getElementById('temperature');
    const temperatureInput = document.getElementById('temperature-input');
    if (temperatureSlider && temperatureInput) {
        temperatureSlider.value = settings.temperature || 6500;
        temperatureInput.value = settings.temperature || 6500;
    }
    
    // อัปเดต active variables
    activeFilter = settings.filter || 'none';
    cropRatio = settings.cropRatio || 'original';
    watermarkPosition = settings.watermarkPosition || 'top-right';
    
    // อัปเดตปุ่มต่างๆ
    updateFilterButtons();
    updateCropButtons();
    updateWatermarkButtons();
    
    // อัปเดต watermark settings
    const watermarkSizeSlider = document.getElementById('watermark-size');
    const watermarkSizeInput = document.getElementById('watermark-size-input');
    if (watermarkSizeSlider && watermarkSizeInput) {
        watermarkSizeSlider.value = settings.watermarkSize || 5;
        watermarkSizeInput.value = settings.watermarkSize || 5;
    }
    
    const watermarkOpacitySlider = document.getElementById('watermark-opacity');
    const watermarkOpacityInput = document.getElementById('watermark-opacity-input');
    if (watermarkOpacitySlider && watermarkOpacityInput) {
        watermarkOpacitySlider.value = settings.watermarkOpacity || 50;
        watermarkOpacityInput.value = settings.watermarkOpacity || 50;
    }
    
    // บันทึกการตั้งค่า
    if (currentImageIndex !== -1) {
        if (isImageOnlyEdit(currentImageIndex, onlyEditImages)) {
            onlyEditImages[currentImageIndex] = { ...settings };
        } else {
            Object.assign(globalSettings, settings);
        }
        
        saveSettingsToLocalStorage(globalSettings, onlyEditImages);
    }
    
    // อัปเดตตัวอย่าง
    updatePreview();
}

/**
 * อัปเดตรายการ Presets
 */
function updatePresetsList() {
    // ฟังก์ชันนี้จะอัปเดต UI สำหรับแสดงรายการ presets
    // ในอนาคตอาจเพิ่ม dropdown หรือ modal สำหรับจัดการ presets
}

/**
 * ลบ Preset
 * @param {string} presetName - ชื่อ Preset ที่จะลบ
 */
function deletePreset(presetName) {
    if (confirm(`คุณต้องการลบ Preset "${presetName}" ใช่หรือไม่?`)) {
        try {
            const savedPresets = localStorage.getItem('imageEditingPresets');
            const presets = savedPresets ? JSON.parse(savedPresets) : {};
            
            delete presets[presetName];
            
            localStorage.setItem('imageEditingPresets', JSON.stringify(presets));
            
            showAlert(`ลบ Preset "${presetName}" แล้ว`, 'info');
            updatePresetsList();
        } catch (e) {
            console.error('Error deleting preset:', e);
            showAlert('ไม่สามารถลบ Preset ได้', 'error');
        }
    }
}

/**
 * Export การตั้งค่าปัจจุบัน
 */
function exportCurrentSettings() {
    const currentSettings = getCurrentSettings();
    const exportData = {
        settings: currentSettings,
        exportedAt: new Date().toISOString(),
        version: '1.0'
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    
    downloadFile(URL.createObjectURL(blob), 'image-editing-settings.json');
}

/**
 * Import การตั้งค่า
 * @param {File} file - ไฟล์การตั้งค่า
 */
function importSettings(file) {
    const reader = new FileReader();
    
    reader.onload = (e) => {
        try {
            const importData = JSON.parse(e.target.result);
            
            if (importData.settings) {
                applySettings(importData.settings);
                showAlert('Import การตั้งค่าสำเร็จ', 'success');
            } else {
                showAlert('ไฟล์การตั้งค่าไม่ถูกต้อง', 'error');
            }
        } catch (error) {
            console.error('Error importing settings:', error);
            showAlert('ไม่สามารถ import การตั้งค่าได้', 'error');
        }
    };
    
    reader.onerror = () => {
        showAlert('ไม่สามารถอ่านไฟล์ได้', 'error');
    };
    
    reader.readAsText(file);
}

// หมายเหตุ: ฟังก์ชัน updateFilterButtons(), updateCropButtons(), updateWatermarkButtons() 
// ได้ถูกย้ายไปยัง ui.js แล้ว เพื่อหลีกเลี่ยงการ duplicate

// หมายเหตุ: ฟังก์ชัน updateFilterButtons(), updateCropButtons(), updateWatermarkButtons() 
// ได้ถูกย้ายไปยัง ui.js แล้ว เพื่อหลีกเลี่ยงการ duplicate
