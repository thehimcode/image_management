// ระบบปรับแต่งรูปภาพ - Utility Functions
// ฟังก์ชันช่วยเหลือต่างๆ

/**
 * ตัดชื่อไฟล์ให้สั้นลง
 * @param {string} filename - ชื่อไฟล์
 * @param {number} maxLength - ความยาวสูงสุด
 * @returns {string} ชื่อไฟล์ที่ตัดแล้ว
 */
function truncateFilename(filename, maxLength) {
    if (filename.length <= maxLength) return filename;
    
    const extension = filename.split('.').pop();
    const name = filename.substring(0, filename.length - extension.length - 1);
    
    if (name.length <= maxLength - 3 - extension.length) {
        return name + '.' + extension;
    }
    
    return name.substring(0, maxLength - 3 - extension.length) + '...' + extension;
}

/**
 * คำนวณขนาดไฟล์ทั้งหมด
 * @param {FileList} files - รายการไฟล์
 * @returns {number} ขนาดรวม (bytes)
 */
function calculateTotalSize(files) {
    let totalSize = 0;
    for (let i = 0; i < files.length; i++) {
        totalSize += files[i].size;
    }
    return totalSize;
}

/**
 * กรองเฉพาะไฟล์รูปภาพ
 * @param {FileList} files - รายการไฟล์
 * @returns {Array} ไฟล์รูปภาพที่ถูกต้อง
 */
function filterImageFiles(files) {
    return Array.from(files).filter(file => file.type.startsWith('image/'));
}

/**
 * คำนวณขนาดภาพที่จำกัดไม่เกิน maxSize
 * @param {number} width - ความกว้างเดิม
 * @param {number} height - ความสูงเดิม
 * @param {number} maxSize - ขนาดสูงสุด
 * @returns {Object} ขนาดใหม่ {width, height}
 */
function calculateMaxSize(width, height, maxSize = CONFIG.MAX_OUTPUT_SIZE) {
    // ถ้าทั้งความกว้างและความสูงไม่เกิน maxSize ให้ใช้ขนาดเดิม
    if (width <= maxSize && height <= maxSize) {
        return { width, height };
    }

    // คำนวณอัตราส่วน
    const aspectRatio = width / height;

    // หาด้านที่ใหญ่กว่าเพื่อใช้เป็นตัวกำหนด
    if (width >= height) {
        // ความกว้างใหญ่กว่าหรือเท่ากับความสูง - ใช้ความกว้างเป็นตัวกำหนด
        return {
            width: maxSize,
            height: Math.round(maxSize / aspectRatio)
        };
    } else {
        // ความสูงใหญ่กว่าความกว้าง - ใช้ความสูงเป็นตัวกำหนด
        return {
            width: Math.round(maxSize * aspectRatio),
            height: maxSize
        };
    }
}

/**
 * สร้าง Loading Element
 * @param {string} message - ข้อความที่แสดง
 * @returns {HTMLElement} Element ที่สร้างขึ้น
 */
function createLoadingElement(message) {
    const loadingEl = document.createElement('div');
    loadingEl.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    loadingEl.innerHTML = `
        <div class="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
            <div class="loading-spinner mb-4"></div>
            <p class="text-gray-700">${message}</p>
        </div>
    `;
    return loadingEl;
}

/**
 * แปลง Data URL เป็น Blob
 * @param {string} dataURL - Data URL
 * @returns {Blob} Blob object
 */
function dataURLtoBlob(dataURL) {
    const byteString = atob(dataURL.split(',')[1]);
    const mimeString = dataURL.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    
    return new Blob([ab], { type: mimeString });
}

/**
 * สร้าง Download Link และ Download ไฟล์
 * @param {string} url - URL ของไฟล์
 * @param {string} filename - ชื่อไฟล์
 */
function downloadFile(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    setTimeout(() => {
        if (url.startsWith('blob:')) {
            URL.revokeObjectURL(url);
        }
        document.body.removeChild(link);
    }, 100);
}

/**
 * คำนวณ Crop Dimensions
 * @param {number} imageWidth - ความกว้างภาพ
 * @param {number} imageHeight - ความสูงภาพ
 * @param {string} cropRatio - อัตราส่วนการครอป
 * @param {number} cropOffsetX - ระยะเลื่อนแนวนอนของครอป
 * @param {number} cropOffsetY - ระยะเลื่อนแนวตั้งของครอป
 * @returns {Object} ข้อมูลการครอป
 */
function calculateCropDimensions(imageWidth, imageHeight, cropRatio, cropOffsetX = 0, cropOffsetY = 0) {
    if (cropRatio === 'original') {
        return {
            width: imageWidth,
            height: imageHeight,
            x: 0,
            y: 0,
            sourceWidth: imageWidth,
            sourceHeight: imageHeight,
            sourceX: 0,
            sourceY: 0
        };
    }
    
    const [widthRatio, heightRatio] = cropRatio.split(':').map(Number);
    const targetRatio = widthRatio / heightRatio;
    const imageRatio = imageWidth / imageHeight;
    
    let cropWidth, cropHeight, sourceX, sourceY, sourceWidth, sourceHeight;
    
    if (imageRatio > targetRatio) {
        // Image is wider than target ratio - crop width
        cropHeight = imageHeight;
        cropWidth = imageHeight * targetRatio;
        sourceHeight = imageHeight;
        sourceWidth = imageHeight * targetRatio;
        
        // คำนวณตำแหน่งเริ่มต้นแล้วบวกด้วย offset (แต่ต้องแปลงจากขนาด preview เป็น actual image)
        const maxOffsetX = imageWidth - sourceWidth;
        const normalizedOffsetX = Math.max(0, Math.min(cropOffsetX, maxOffsetX));
        
        sourceX = normalizedOffsetX;
        sourceY = 0;
    } else {
        // Image is taller than target ratio - crop height
        cropWidth = imageWidth;
        cropHeight = imageWidth / targetRatio;
        sourceWidth = imageWidth;
        sourceHeight = imageWidth / targetRatio;
        
        // คำนวณตำแหน่งเริ่มต้นแล้วบวกด้วย offset (แต่ต้องแปลงจากขนาด preview เป็น actual image)
        const maxOffsetY = imageHeight - sourceHeight;
        const normalizedOffsetY = Math.max(0, Math.min(cropOffsetY, maxOffsetY));
        
        sourceX = 0;
        sourceY = normalizedOffsetY;
    }
    
    return {
        width: cropWidth,
        height: cropHeight,
        x: 0,
        y: 0,
        sourceWidth,
        sourceHeight,
        sourceX,
        sourceY
    };
}

/**
 * คำนวณตำแหน่งลายน้ำ
 * @param {string} position - ตำแหน่งลายน้ำ
 * @param {number} canvasWidth - ความกว้าง canvas
 * @param {number} canvasHeight - ความสูง canvas
 * @param {number} watermarkWidth - ความกว้างลายน้ำ
 * @param {number} watermarkHeight - ความสูงลายน้ำ
 * @param {number} padding - ระยะห่างจากขอบ
 * @returns {Object} ตำแหน่ง x, y
 */
function calculateWatermarkPosition(position, canvasWidth, canvasHeight, watermarkWidth, watermarkHeight, padding = 10) {
    let x, y;
    
    switch (position) {
        case 'top-left':
            x = padding;
            y = padding;
            break;
        case 'top-center':
            x = (canvasWidth - watermarkWidth) / 2;
            y = padding;
            break;
        case 'top-right':
            x = canvasWidth - watermarkWidth - padding;
            y = padding;
            break;
        case 'middle-left':
        case 'center-left':
            x = padding;
            y = (canvasHeight - watermarkHeight) / 2;
            break;
        case 'middle-center':
        case 'center':
            x = (canvasWidth - watermarkWidth) / 2;
            y = (canvasHeight - watermarkHeight) / 2;
            break;
        case 'middle-right':
        case 'center-right':
            x = canvasWidth - watermarkWidth - padding;
            y = (canvasHeight - watermarkHeight) / 2;
            break;
        case 'bottom-left':
            x = padding;
            y = canvasHeight - watermarkHeight - padding;
            break;
        case 'bottom-center':
            x = (canvasWidth - watermarkWidth) / 2;
            y = canvasHeight - watermarkHeight - padding;
            break;
        case 'bottom-right':
        default:
            x = canvasWidth - watermarkWidth - padding;
            y = canvasHeight - watermarkHeight - padding;
            break;
    }
    
    // ตรวจสอบไม่ให้ลายน้ำล้นออกนอกพื้นที่
    x = Math.max(0, Math.min(x, canvasWidth - watermarkWidth));
    y = Math.max(0, Math.min(y, canvasHeight - watermarkHeight));
    
    return { x, y };
}

/**
 * คำนวณขนาดลายน้ำ
 * @param {number} cropArea - พื้นที่ของภาพที่ครอป
 * @param {number} sizePercent - ขนาดเป็นเปอร์เซ็นต์
 * @param {number} watermarkRatio - อัตราส่วนของลายน้ำ
 * @returns {Object} ความกว้างและความสูงลายน้ำ
 */
function calculateWatermarkSize(cropArea, sizePercent, watermarkRatio) {
    const watermarkSizePixels = Math.sqrt(cropArea * (sizePercent / 100));
    
    let width, height;
    
    if (watermarkRatio >= 1) {
        // ลายน้ำแนวนอนหรือสี่เหลี่ยมจัตุรัส
        width = watermarkSizePixels;
        height = watermarkSizePixels / watermarkRatio;
    } else {
        // ลายน้ำแนวตั้ง
        height = watermarkSizePixels;
        width = watermarkSizePixels * watermarkRatio;
    }
    
    return { width, height };
}

/**
 * สร้าง Filter String สำหรับ CSS
 * @param {Object} settings - การตั้งค่า
 * @returns {string} Filter string
 */
function createFilterString(settings) {
    let filterString = '';
    
    // Add brightness and contrast
    filterString += `brightness(${100 + settings.brightness}%) `;
    filterString += `contrast(${100 + settings.contrast}%) `;
    
    // Add temperature (using sepia and hue-rotate for warm/cool effect)
    const tempNormalized = (settings.temperature - 6500) / 100;
    
    if (tempNormalized > 0) {
        // Warm (yellow/orange) - อุณหภูมิสูง (มากกว่า 6500K)
        filterString += `sepia(${tempNormalized / 40}) `;
    } else if (tempNormalized < 0) {
        // Cool (blue) - อุณหภูมิต่ำ (น้อยกว่า 6500K)
        filterString += `hue-rotate(${Math.abs(tempNormalized) * 0.9}deg) saturate(${100 + Math.abs(tempNormalized) * 0.2}%) `;
    }
    
    // Add selected filter
    switch (settings.filter) {
        case 'grayscale':
            filterString += 'grayscale(100%) ';
            break;
        case 'sepia':
            filterString += 'sepia(70%) ';
            break;
        case 'vintage':
            filterString += 'sepia(50%) contrast(120%) brightness(110%) ';
            break;
        case 'blur':
            filterString += 'blur(2px) ';
            break;
        case 'sharpen':
            filterString += 'contrast(120%) brightness(105%) ';
            break;
    }
    
    return filterString.trim();
}

/**
 * แสดง Alert Message
 * @param {string} message - ข้อความที่จะแสดง
 * @param {string} type - ประเภท (success, error, warning, info)
 */
function showAlert(message, type = 'info') {
    // สำหรับตอนนี้ใช้ alert ธรรมดา ในอนาคตอาจเปลี่ยนเป็น custom notification
    alert(message);
}

/**
 * Debounce Function
 * @param {Function} func - ฟังก์ชันที่จะ debounce
 * @param {number} wait - เวลารอ (มิลลิวินาที)
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * คำนวณขนาดภาพที่จำกัดไม่เกิน 2048px
 * @param {number} width - ความกว้างเดิม
 * @param {number} height - ความสูงเดิม
 * @param {number} maxSize - ขนาดสูงสุด (default: 2048)
 * @returns {Object} ขนาดใหม่ {width, height}
 */
function calculateMaxSize(width, height, maxSize = 2048) {
    // ถ้าทั้งความกว้างและความสูงไม่เกิน maxSize ให้ใช้ขนาดเดิม
    if (width <= maxSize && height <= maxSize) {
        return { width, height };
    }
    
    // คำนวณอัตราส่วน
    const aspectRatio = width / height;
    
    // หาด้านที่ใหญ่กว่าเพื่อใช้เป็นตัวกำหนด
    if (width >= height) {
        // ความกว้างใหญ่กว่าหรือเท่ากับความสูง - ใช้ความกว้างเป็นตัวกำหนด
        return {
            width: maxSize,
            height: Math.round(maxSize / aspectRatio)
        };
    } else {
        // ความสูงใหญ่กว่าความกว้าง - ใช้ความสูงเป็นตัวกำหนด
        return {
            width: Math.round(maxSize * aspectRatio),
            height: maxSize
        };
    }
}
