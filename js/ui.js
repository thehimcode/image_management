// ระบบปรับแต่งรูปภาพ - UI Management
// จัดการ User Interface และการโต้ตอบ

// Global crop position variables
let cropOffsetX = 0;
let cropOffsetY = 0;
let isDraggingCrop = false;
let dragStartX = 0;
let dragStartY = 0;
let initialCropOffsetX = 0;
let initialCropOffsetY = 0;

// Make functions available globally
window.updateCropOutline = null; // Will be set later
window.updateCropButtons = null; // Will be set later
window.updateFilterButtons = null; // Will be set later
window.updateWatermarkButtons = null; // Will be set later

// Forward declarations to make functions available globally
var updateCropOutline, updateCropButtons, updateFilterButtons, updateWatermarkButtons;

/**
 * สร้าง thumbnails สำหรับรูปภาพที่อัปโหลด
 */
function createThumbnails() {
    if (!thumbnailsContainer) return;
    
    // ล้างภาพเดิมก่อนเพิ่มภาพใหม่
    thumbnailsContainer.innerHTML = '';
    
    uploadedImages.forEach((image, index) => {
        const thumbnail = document.createElement('div');
        thumbnail.className = 'image-thumbnail relative cursor-pointer rounded-lg overflow-hidden';
        
        // เพิ่ม class สำหรับรูปที่มีการแก้ไขแยก
        if (isImageOnlyEdit(index, onlyEditImages)) {
            thumbnail.classList.add('only-edit');
        }
        
        thumbnail.dataset.index = index;
        
        const img = document.createElement('img');
        img.src = image.src;
        img.className = 'w-full h-24 object-cover';
        img.alt = image.name;
        
        // เพิ่ม title สำหรับแสดงชื่อไฟล์
        img.title = image.name;
        
        thumbnail.appendChild(img);
        
        // เพิ่ม click event
        thumbnail.addEventListener('click', () => {
            toggleImageSelection(index, thumbnail);
        });
        
        thumbnailsContainer.appendChild(thumbnail);
    });
    
    // ตรวจสอบว่ามีการเลือกรูปภาพไว้หรือไม่
    if (selectedImages.length > 0) {
        selectedImages.forEach(index => {
            const thumbnail = thumbnailsContainer.querySelector(`[data-index="${index}"]`);
            if (thumbnail) {
                thumbnail.classList.add('selected');
            }
        });
    }
}

/**
 * จัดการการเลือก/ยกเลิกการเลือกรูปภาพ
 * @param {number} index - Index ของรูปภาพ
 * @param {HTMLElement} thumbnailEl - Element ของ thumbnail
 */
function toggleImageSelection(index, thumbnailEl) {
    const isSelected = selectedImages.includes(index);
    
    if (isSelected) {
        // ยกเลิกการเลือก
        selectedImages = selectedImages.filter(i => i !== index);
        thumbnailEl.classList.remove('selected');
    } else {
        // เลือกรูป
        selectedImages.push(index);
        thumbnailEl.classList.add('selected');
    }
    
    // อัปเดตจำนวน
    updateImageCounts();
    
    // อัปเดตปุ่มเลือกทั้งหมด
    updateToggleSelectionButton();
    
    // อัปเดตตัวอย่าง
    if (selectedImages.length > 0) {
        currentImageIndex = selectedImages[selectedImages.length - 1];
        updatePreview();
        updatePreviewNavigation();
    } else {
        hidePreview();
    }
    
    // บันทึกสถานะการเลือกลง localStorage
    saveSelectionToLocalStorage(selectedImages, allSelected);
}

/**
 * เลือก/ยกเลิกการเลือกทั้งหมด
 */
function toggleAllSelection() {
    if (allSelected) {
        // ยกเลิกการเลือกทั้งหมด
        selectedImages = [];
        document.querySelectorAll('.image-thumbnail').forEach(thumbnail => {
            thumbnail.classList.remove('selected');
        });
        allSelected = false;
    } else {
        // เลือกทั้งหมด
        selectedImages = uploadedImages.map((_, index) => index);
        document.querySelectorAll('.image-thumbnail').forEach(thumbnail => {
            thumbnail.classList.add('selected');
        });
        allSelected = true;
    }
    
    // อัปเดตจำนวน
    updateImageCounts();
    
    // อัปเดตปุ่ม
    updateToggleSelectionButton();
    
    if (selectedImages.length > 0) {
        currentImageIndex = selectedImages[0];
        updatePreview();
        updatePreviewNavigation();
    } else {
        hidePreview();
    }
    
    // บันทึกสถานะการเลือกลง localStorage
    saveSelectionToLocalStorage(selectedImages, allSelected);
}

/**
 * อัปเดตปุ่มเลือกทั้งหมด
 */
function updateToggleSelectionButton() {
    if (!toggleSelectionBtn) return;
    
    if (selectedImages.length === uploadedImages.length && uploadedImages.length > 0) {
        toggleSelectionBtn.textContent = 'ยกเลิกการเลือก';
        allSelected = true;
    } else {
        toggleSelectionBtn.textContent = 'เลือกทั้งหมด';
        allSelected = false;
    }
}

/**
 * ซ่อนตัวอย่างรูปภาพ
 */
function hidePreview() {
    if (previewImage) previewImage.classList.add('hidden');
    if (noSelectionMessage) noSelectionMessage.classList.remove('hidden');
    if (watermarkPreview) watermarkPreview.classList.add('hidden');
    if (cropOutline) cropOutline.classList.add('hidden');
    if (previewPrevBtn) previewPrevBtn.classList.add('hidden');
    if (previewNextBtn) previewNextBtn.classList.add('hidden');
    if (previewCounter) previewCounter.textContent = '0/0';
    if (editModeBadge) editModeBadge.classList.add('hidden');
    currentImageIndex = -1;
}

/**
 * อัปเดตการนำทางตัวอย่าง
 */
function updatePreviewNavigation() {
    if (selectedImages.length <= 1) {
        if (previewPrevBtn) previewPrevBtn.classList.add('hidden');
        if (previewNextBtn) previewNextBtn.classList.add('hidden');
    } else {
        if (previewPrevBtn) previewPrevBtn.classList.remove('hidden');
        if (previewNextBtn) previewNextBtn.classList.remove('hidden');
    }
    
    const currentPosition = selectedImages.indexOf(currentImageIndex);
    if (currentPosition !== -1 && previewCounter) {
        previewCounter.textContent = `${currentPosition + 1}/${selectedImages.length}`;
    }
}

/**
 * แสดงรูปก่อนหน้า
 */
function showPreviousImage() {
    if (selectedImages.length <= 1) return;
    
    const currentPosition = selectedImages.indexOf(currentImageIndex);
    if (currentPosition > 0) {
        currentImageIndex = selectedImages[currentPosition - 1];
    } else {
        currentImageIndex = selectedImages[selectedImages.length - 1];
    }
    
    updatePreview();
    updatePreviewNavigation();
}

/**
 * แสดงรูปถัดไป
 */
function showNextImage() {
    if (selectedImages.length <= 1) return;
    
    const currentPosition = selectedImages.indexOf(currentImageIndex);
    if (currentPosition < selectedImages.length - 1) {
        currentImageIndex = selectedImages[currentPosition + 1];
    } else {
        currentImageIndex = selectedImages[0];
    }
    
    updatePreview();
    updatePreviewNavigation();
}

/**
 * อัปเดตตัวอย่างรูปภาพ
 */
function updatePreview() {
    if (currentImageIndex === -1 || !uploadedImages[currentImageIndex]) return;
    
    const image = uploadedImages[currentImageIndex];
    
    // โหลดการตั้งค่าตามประเภทของรูปภาพ (Global หรือ Only) ก่อน
    if (isImageOnlyEdit(currentImageIndex, onlyEditImages)) {
        // โหลดการตั้งค่าเฉพาะ
        loadOnlySettings(currentImageIndex);
        updateEditModeUI(true);
    } else {
        // โหลดการตั้งค่า Global
        loadGlobalSettings();
        updateEditModeUI(false);
    }
    
    // รับค่า offset จากการตั้งค่าหลังจากโหลดแล้ว
    const settings = getCurrentSettings();
    cropOffsetX = settings.cropOffsetX || 0;
    cropOffsetY = settings.cropOffsetY || 0;
    
    if (previewImage) {
        previewImage.src = image.src;
        previewImage.classList.remove('hidden');
    }
    
    if (noSelectionMessage) {
        noSelectionMessage.classList.add('hidden');
    }
    
    if (editModeBadge) {
        editModeBadge.classList.remove('hidden');
    }
    
    // ใช้ filters
    applyPreviewFilters();
    
    // อัปเดต crop outline
    updateCropOutline();
    
    // อัปเดตลายน้ำ (ถ้ามี)
    if (watermarkImage) {
        updateWatermarkPreview();
    }
}

/**
 * ใช้ filters กับตัวอย่างรูปภาพ
 */
function applyPreviewFilters() {
    if (!previewImage) return;
    
    // รับค่าการตั้งค่าปัจจุบัน
    const settings = getCurrentSettings();
    
    // สร้าง filter string
    const filterString = createFilterString(settings);
    
    // ใช้ filter
    previewImage.style.filter = filterString;
}

/**
 * รับการตั้งค่าปัจจุบัน
 * @returns {Object} การตั้งค่าปัจจุบัน
 */
function getCurrentSettings() {
    const brightness = parseInt(document.getElementById('brightness')?.value || 0);
    const contrast = parseInt(document.getElementById('contrast')?.value || 0);
    const temperature = parseInt(document.getElementById('temperature')?.value || 6500);
    
    return {
        brightness,
        contrast,
        temperature,
        filter: activeFilter,
        cropRatio,
        cropOffsetX: cropOffsetX || 0,  // เพิ่มค่า offset ที่ปรับจากการลาก
        cropOffsetY: cropOffsetY || 0,  // เพิ่มค่า offset ที่ปรับจากการลาก
        watermarkPosition,
        watermarkSize: parseInt(document.getElementById('watermark-size')?.value || 5),
        watermarkOpacity: parseInt(document.getElementById('watermark-opacity')?.value || 50)
    };
}

/**
 * อัปเดต UI สำหรับโหมดแก้ไข
 * @param {boolean} isOnlyEdit - เป็นโหมดแก้ไขแยกหรือไม่
 */
function updateEditModeUI(isOnlyEdit) {
    if (!toggleEditModeBtn || !toggleEditModeText || !editModeBadge) return;
    
    if (isOnlyEdit) {
        // โหมดแก้ไขแยก
        toggleEditModeBtn.classList.remove('bg-purple-100', 'hover:bg-purple-200', 'text-purple-800');
        toggleEditModeBtn.classList.add('bg-green-100', 'hover:bg-green-200', 'text-green-800');
        toggleEditModeText.textContent = 'ปรับรวม';
        
        editModeBadge.classList.remove('global');
        editModeBadge.classList.add('only');
        editModeBadge.textContent = 'แก้ไขแยก';
    } else {
        // โหมด Global
        toggleEditModeBtn.classList.remove('bg-green-100', 'hover:bg-green-200', 'text-green-800');
        toggleEditModeBtn.classList.add('bg-purple-100', 'hover:bg-purple-200', 'text-purple-800');
        toggleEditModeText.textContent = 'แก้ไขแยก';
        
        editModeBadge.classList.remove('only');
        editModeBadge.classList.add('global');
        editModeBadge.textContent = 'ปรับรวม';
    }
}

/**
 * อัปเดต crop outline
 */
function updateCropOutline() {
    console.log('🔧 updateCropOutline called, cropRatio:', cropRatio);
    
    if (!cropOutline || !previewImage) {
        console.log('❌ Missing elements - cropOutline:', !!cropOutline, 'previewImage:', !!previewImage);
        return;
    }
    
    if (cropRatio === 'original') {
        console.log('📏 Crop ratio is original, hiding outline');
        cropOutline.classList.add('hidden');
        return;
    }
    
    console.log('📏 Showing crop outline for ratio:', cropRatio);
    cropOutline.classList.remove('hidden');
    
    const imgWidth = previewImage.offsetWidth;
    const imgHeight = previewImage.offsetHeight;
    
    console.log('📐 Preview image dimensions:', imgWidth, 'x', imgHeight);
    
    if (imgWidth === 0 || imgHeight === 0) {
        console.log('⚠️ Preview image has no dimensions, delaying crop outline update');
        setTimeout(() => updateCropOutline(), 100);
        return;
    }
    
    const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
    const targetRatio = widthRatio / heightRatio;
    const imageRatio = imgWidth / imgHeight;
    
    let outlineWidth, outlineHeight, maxOffsetX = 0, maxOffsetY = 0;
    
    if (imageRatio > targetRatio) {
        // Image is wider than target ratio
        outlineHeight = imgHeight;
        outlineWidth = imgHeight * targetRatio;
        maxOffsetX = imgWidth - outlineWidth;
        maxOffsetY = 0;
    } else {
        // Image is taller than target ratio
        outlineWidth = imgWidth;
        outlineHeight = imgWidth / targetRatio;
        maxOffsetX = 0;
        maxOffsetY = imgHeight - outlineHeight;
    }
    
    // จำกัด crop offset ให้อยู่ในขอบเขต
    cropOffsetX = Math.max(0, Math.min(cropOffsetX, maxOffsetX));
    cropOffsetY = Math.max(0, Math.min(cropOffsetY, maxOffsetY));
    
    console.log('📏 Crop outline dimensions:', outlineWidth, 'x', outlineHeight);
    console.log('📍 Crop offset:', cropOffsetX, ',', cropOffsetY);
    
    // ปรับขนาดและตำแหน่งของเส้นครอป
    cropOutline.style.width = `${outlineWidth}px`;
    cropOutline.style.height = `${outlineHeight}px`;
    cropOutline.style.left = `${cropOffsetX}px`;
    cropOutline.style.top = `${cropOffsetY}px`;
    cropOutline.style.display = 'block';
    cropOutline.style.position = 'absolute';
    cropOutline.style.border = '2px solid #3b82f6';
    cropOutline.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
    cropOutline.style.pointerEvents = 'auto';
    cropOutline.style.cursor = 'move';
    
    console.log('✅ Crop outline updated successfully');
    
    // เพิ่ม event listeners สำหรับการลาก
    if (!cropOutline.hasAttribute('data-drag-enabled')) {
        cropOutline.setAttribute('data-drag-enabled', 'true');
        cropOutline.style.cursor = 'move';
        
        cropOutline.addEventListener('mousedown', startCropDrag);
        document.addEventListener('mousemove', doCropDrag);
        document.addEventListener('mouseup', endCropDrag);
    }
}

// Make function available globally
window.updateCropOutline = updateCropOutline;

/**
 * เริ่มต้นการลาก crop outline
 */
function startCropDrag(e) {
    if (cropRatio === 'original') return;
    
    isDraggingCrop = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    initialCropOffsetX = cropOffsetX;
    initialCropOffsetY = cropOffsetY;
    
    e.preventDefault();
    e.stopPropagation();
}

/**
 * ลาก crop outline
 */
function doCropDrag(e) {
    if (!isDraggingCrop) return;
    
    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;
    
    cropOffsetX = initialCropOffsetX + deltaX;
    cropOffsetY = initialCropOffsetY + deltaY;
    
    // อัปเดตตำแหน่ง crop outline
    updateCropOutline();
    
    // บันทึกการตั้งค่า
    saveCurrentSetting('cropOffsetX', cropOffsetX);
    saveCurrentSetting('cropOffsetY', cropOffsetY);
    
    e.preventDefault();
}

/**
 * จบการลาก crop outline
 */
function endCropDrag(e) {
    if (!isDraggingCrop) return;
    
    isDraggingCrop = false;
    
    // อัปเดตตัวอย่างภาพ
    updatePreview();
    
    e.preventDefault();
}

/**
 * อัปเดตตัวอย่างลายน้ำ
 */
function updateWatermarkPreview() {
    if (!watermarkImage || currentImageIndex === -1 || !watermarkImageEl || !watermarkPreview || !previewImage) return;
    
    const settings = getCurrentSettings();
    
    watermarkImageEl.src = watermarkImage.src;
    watermarkPreview.classList.remove('hidden');
    
    // รอให้ image โหลดเสร็จก่อน
    if (previewImage.offsetWidth === 0 || previewImage.offsetHeight === 0) {
        setTimeout(() => updateWatermarkPreview(), 100);
        return;
    }
    
    // รับตำแหน่งและขนาดของ preview image
    const imageRect = previewImage.getBoundingClientRect();
    const containerRect = previewImage.parentElement.getBoundingClientRect();
    
    // คำนวณตำแหน่งจริงของรูปภาพใน container
    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;
    
    const previewWidth = previewImage.offsetWidth;
    const previewHeight = previewImage.offsetHeight;
    
    // ดึงข้อมูลขนาดและตำแหน่งของ crop outline
    let cropWidth, cropHeight, cropLeft, cropTop;
    
    if (cropRatio === 'original') {
        // ถ้าเป็นขนาดต้นฉบับ ใช้ขนาดเต็มของรูปภาพ
        cropWidth = previewWidth;
        cropHeight = previewHeight;
        cropLeft = imageOffsetX;
        cropTop = imageOffsetY;
    } else {
        // คำนวณขนาดและตำแหน่งของพื้นที่ครอป
        const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
        const targetRatio = widthRatio / heightRatio;
        const imageRatio = previewWidth / previewHeight;
        
        if (imageRatio > targetRatio) {
            // Image is wider than target ratio
            cropHeight = previewHeight;
            cropWidth = previewHeight * targetRatio;
            cropLeft = imageOffsetX + (previewWidth - cropWidth) / 2;
            cropTop = imageOffsetY;
        } else {
            // Image is taller than target ratio
            cropWidth = previewWidth;
            cropHeight = previewWidth / targetRatio;
            cropLeft = imageOffsetX;
            cropTop = imageOffsetY + (previewHeight - cropHeight) / 2;
        }
    }
    
    // คำนวณขนาดลายน้ำ (ใช้ scale ตาม crop area)
    const cropArea = cropWidth * cropHeight;
    const watermarkRatio = watermarkImage.width / watermarkImage.height;
    const watermarkSize = calculateWatermarkSize(cropArea, settings.watermarkSize, watermarkRatio);
    
    // ปรับขนาดลายน้ำให้เหมาะสมกับการแสดงผล
    const displayScale = Math.min(1, cropWidth / 300); // จำกัดขนาดสำหรับการแสดงผล
    const displayWidth = watermarkSize.width * displayScale;
    const displayHeight = watermarkSize.height * displayScale;
    
    watermarkImageEl.style.width = `${displayWidth}px`;
    watermarkImageEl.style.height = `${displayHeight}px`;
    watermarkImageEl.style.opacity = settings.watermarkOpacity / 100;
    
    // ตำแหน่งลายน้ำ
    watermarkPreview.style.position = 'absolute';
    
    // ใช้ padding ที่ปรับตาม scale
    const padding = Math.max(5, CONFIG.WATERMARK_PADDING * displayScale);
    
    // Reset transform และ positioning
    watermarkPreview.style.transform = '';
    watermarkPreview.style.left = 'auto';
    watermarkPreview.style.top = 'auto';
    watermarkPreview.style.right = 'auto';
    watermarkPreview.style.bottom = 'auto';
    
    // คำนวณตำแหน่งลายน้ำ
    const position = calculateWatermarkPosition(
        settings.watermarkPosition,
        cropWidth,
        cropHeight,
        displayWidth,
        displayHeight,
        padding
    );
    
    // ตั้งตำแหน่งแบบ absolute ภายใน container
    watermarkPreview.style.left = `${cropLeft + position.x}px`;
    watermarkPreview.style.top = `${cropTop + position.y}px`;
    
    // แน่ใจว่า watermark อยู่เหนือ image
    watermarkPreview.style.zIndex = '30';
}

/**
 * แสดงผลลัพธ์ที่ประมวลผลแล้ว
 */
function showProcessedResults() {
    if (!resultsSection || !resultsContainer) return;
    
    resultsSection.classList.remove('hidden');
    
    if (processedCountEl) {
        processedCountEl.textContent = processedImages.length;
    }
    
    // สร้าง result items
    resultsContainer.innerHTML = '';
    processedImages.forEach((image, index) => {
        const resultItem = createProcessedImageElement(image, index);
        resultsContainer.appendChild(resultItem);
    });
}

/**
 * สร้าง element สำหรับรูปภาพที่ประมวลผลแล้ว
 * @param {Object} image - ข้อมูลรูปภาพ
 * @param {number} index - Index ของรูป
 * @returns {HTMLElement} Element ที่สร้างขึ้น
 */
function createProcessedImageElement(image, index) {
    const resultItem = document.createElement('div');
    resultItem.className = 'relative bg-gray-100 rounded-lg overflow-hidden';
    resultItem.innerHTML = `
        <div class="processed-image-container relative h-48 overflow-hidden">
            <img src="${image.processed}" class="w-full h-full object-contain" alt="${image.fileName}">
            <div class="original-image absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <img src="${image.original.src}" class="w-full h-full object-contain" alt="Original">
                <span class="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">ภาพต้นฉบับ</span>
            </div>
        </div>
        <div class="p-3 bg-white">
            <p class="text-sm text-gray-700 truncate" title="${image.fileName}">${image.fileName}</p>
            <div class="flex justify-between mt-2">
                <a href="${image.processed}" download="${image.fileName}" class="download-btn bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs py-1 px-3 rounded transition duration-200">
                    ดาวน์โหลด
                </a>
                <button class="delete-btn bg-red-100 hover:bg-red-200 text-red-800 text-xs py-1 px-3 rounded transition duration-200" data-index="${index}">
                    ลบ
                </button>
            </div>
        </div>
    `;
    
    // เพิ่ม event listener สำหรับปุ่มลบ
    const deleteBtn = resultItem.querySelector('.delete-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            deleteProcessedImage(index, resultItem);
        });
    }
    
    return resultItem;
}

/**
 * โหลดการตั้งค่า Global ลง UI
 */
function loadGlobalSettings() {
    // โหลดการตั้งค่าความสว่าง
    const brightnessSlider = document.getElementById('brightness');
    const brightnessInput = document.getElementById('brightness-input');
    if (brightnessSlider) brightnessSlider.value = globalSettings.brightness;
    if (brightnessInput) brightnessInput.value = globalSettings.brightness;
    
    // โหลดการตั้งค่าคอนทราสต์
    const contrastSlider = document.getElementById('contrast');
    const contrastInput = document.getElementById('contrast-input');
    if (contrastSlider) contrastSlider.value = globalSettings.contrast;
    if (contrastInput) contrastInput.value = globalSettings.contrast;
    
    // โหลดการตั้งค่าอุณหภูมิสี
    const temperatureSlider = document.getElementById('temperature');
    const temperatureInput = document.getElementById('temperature-input');
    if (temperatureSlider) temperatureSlider.value = globalSettings.temperature;
    if (temperatureInput) temperatureInput.value = globalSettings.temperature;
    
    // โหลดการตั้งค่าฟิลเตอร์
    activeFilter = globalSettings.filter;
    updateFilterButtons();
    
    // โหลดการตั้งค่าครอป
    cropRatio = globalSettings.cropRatio;
    cropOffsetX = globalSettings.cropOffsetX || 0;  // โหลดค่า offset ด้วย
    cropOffsetY = globalSettings.cropOffsetY || 0;  // โหลดค่า offset ด้วย
    updateCropButtons();
    
    // โหลดการตั้งค่าลายน้ำ
    watermarkPosition = globalSettings.watermarkPosition;
    updateWatermarkButtons();
    
    const watermarkSizeSlider = document.getElementById('watermark-size');
    const watermarkSizeInput = document.getElementById('watermark-size-input');
    if (watermarkSizeSlider) watermarkSizeSlider.value = globalSettings.watermarkSize;
    if (watermarkSizeInput) watermarkSizeInput.value = globalSettings.watermarkSize;
    
    const watermarkOpacitySlider = document.getElementById('watermark-opacity');
    const watermarkOpacityInput = document.getElementById('watermark-opacity-input');
    if (watermarkOpacitySlider) watermarkOpacitySlider.value = globalSettings.watermarkOpacity;
    if (watermarkOpacityInput) watermarkOpacityInput.value = globalSettings.watermarkOpacity;
}

/**
 * โหลดการตั้งค่าเฉพาะสำหรับรูปภาพ
 * @param {number} index - Index ของรูปภาพ
 */
function loadOnlySettings(index) {
    if (!onlyEditImages[index]) return;
    
    const settings = onlyEditImages[index];
    
    // โหลดการตั้งค่าความสว่าง
    const brightnessSlider = document.getElementById('brightness');
    const brightnessInput = document.getElementById('brightness-input');
    if (brightnessSlider) brightnessSlider.value = settings.brightness;
    if (brightnessInput) brightnessInput.value = settings.brightness;
    
    // โหลดการตั้งค่าคอนทราสต์
    const contrastSlider = document.getElementById('contrast');
    const contrastInput = document.getElementById('contrast-input');
    if (contrastSlider) contrastSlider.value = settings.contrast;
    if (contrastInput) contrastInput.value = settings.contrast;
    
    // โหลดการตั้งค่าอุณหภูมิสี
    const temperatureSlider = document.getElementById('temperature');
    const temperatureInput = document.getElementById('temperature-input');
    if (temperatureSlider) temperatureSlider.value = settings.temperature;
    if (temperatureInput) temperatureInput.value = settings.temperature;
    
    // โหลดการตั้งค่าฟิลเตอร์
    activeFilter = settings.filter;
    updateFilterButtons();
    
    // โหลดการตั้งค่าครอป
    cropRatio = settings.cropRatio;
    cropOffsetX = settings.cropOffsetX || 0;  // โหลดค่า offset ด้วย
    cropOffsetY = settings.cropOffsetY || 0;  // โหลดค่า offset ด้วย
    updateCropButtons();
    
    // โหลดการตั้งค่าลายน้ำ
    watermarkPosition = settings.watermarkPosition;
    updateWatermarkButtons();
    
    const watermarkSizeSlider = document.getElementById('watermark-size');
    const watermarkSizeInput = document.getElementById('watermark-size-input');
    if (watermarkSizeSlider) watermarkSizeSlider.value = settings.watermarkSize;
    if (watermarkSizeInput) watermarkSizeInput.value = settings.watermarkSize;
    
    const watermarkOpacitySlider = document.getElementById('watermark-opacity');
    const watermarkOpacityInput = document.getElementById('watermark-opacity-input');
    if (watermarkOpacitySlider) watermarkOpacitySlider.value = settings.watermarkOpacity;
    if (watermarkOpacityInput) watermarkOpacityInput.value = settings.watermarkOpacity;
}

/**
 * อัปเดตปุ่มฟิลเตอร์ให้แสดง active state ที่ถูกต้อง
 */
function updateFilterButtons() {
    document.querySelectorAll('.filter-option').forEach(btn => {
        const filterValue = btn.dataset.filter || btn.id.replace('filter-', '');
        
        if (filterValue === activeFilter) {
            // Set as active - Dark theme compatible
            btn.style.backgroundColor = '#1e3a8a'; // dark blue
            btn.style.color = '#93c5fd'; // light blue text
            btn.style.borderColor = '#3b82f6'; // blue border
            btn.style.fontWeight = '600';
        } else {
            // Set as inactive - Dark theme compatible
            btn.style.backgroundColor = '#374151'; // dark gray
            btn.style.color = '#d1d5db'; // light gray text
            btn.style.borderColor = '#6b7280'; // gray border
            btn.style.fontWeight = '400';
        }
    });
}

// Make functions available globally
window.updateFilterButtons = updateFilterButtons;

/**
 * อัปเดตปุ่มครอปให้แสดง active state ที่ถูกต้อง
 */
function updateCropButtons() {
    console.log('🔥 updateCropButtons called, cropRatio:', cropRatio);
    
    document.querySelectorAll('.crop-option').forEach((btn, i) => {
        const btnRatio = btn.dataset.ratio;
        const isActive = btnRatio === cropRatio;
        
        console.log(`Crop Button ${i}: dataset.ratio="${btnRatio}", cropRatio="${cropRatio}", isActive=${isActive}`);
        
        if (isActive) {
            // Set as active - Dark theme compatible
            btn.style.backgroundColor = '#1e3a8a'; // dark blue
            btn.style.color = '#93c5fd'; // light blue text
            btn.style.borderColor = '#3b82f6'; // blue border
            btn.style.fontWeight = '600';
            console.log(`✅ Set crop button ${i} (${btnRatio}) as ACTIVE`);
        } else {
            // Set as inactive - Dark theme compatible
            btn.style.backgroundColor = '#374151'; // dark gray
            btn.style.color = '#d1d5db'; // light gray text
            btn.style.borderColor = '#6b7280'; // gray border
            btn.style.fontWeight = '400';
            console.log(`⭕ Set crop button ${i} (${btnRatio}) as INACTIVE`);
        }
    });
}

// Make function available globally
window.updateCropButtons = updateCropButtons;

/**
 * อัปเดตปุ่มตำแหน่งลายน้ำให้แสดง active state ที่ถูกต้อง
 */
function updateWatermarkButtons() {
    document.querySelectorAll('.watermark-position').forEach(btn => {
        if (btn.dataset.position === watermarkPosition) {
            // Set as active - Dark theme compatible
            btn.style.backgroundColor = '#1e3a8a'; // dark blue
            btn.style.color = '#93c5fd'; // light blue text
            btn.style.borderColor = '#3b82f6'; // blue border
            btn.style.fontWeight = '600';
        } else {
            // Set as inactive - Dark theme compatible
            btn.style.backgroundColor = '#374151'; // dark gray
            btn.style.color = '#d1d5db'; // light gray text
            btn.style.borderColor = '#6b7280'; // gray border
            btn.style.fontWeight = '400';
        }
    });
}
  
// Make function available globally  
window.updateWatermarkButtons = updateWatermarkButtons; 
