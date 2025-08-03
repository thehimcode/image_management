// ระบบปรับแต่งรูปภาพ - Local Storage Management
// จัดการการบันทึกและโหลดข้อมูลจาก localStorage

/**
 * บันทึกรูป        // โหลดข้อมูลอัปโหลด
        const savedUploadedImages = localStorage.getItem('uploadedImages');
        if (savedUploadedImages) {
            uploadedImages = JSON.parse(savedUploadedImages);
        }

        // หมายเหตุ: ไม่โหลดรูปภาพที่ประมวลผลแล้วจาก localStorage เนื่องจากข้อมูลมีขนาดใหญ่
        // ข้อมูลรูปภาพที่ประมวลผลจะถูกล้างเมื่อรีเฟรชหน้า
        
        // ล้างข้อมูลเก่าที่อาจมีขนาดใหญ่
        const oldProcessedImages = localStorage.getItem('processedImages');
        if (oldProcessedImages) {
            console.log('พบข้อมูลรูปภาพเก่าขนาดใหญ่ - กำลังล้างออก...');
            localStorage.removeItem('processedImages');
        }
        
        // โหลด metadata ของรูปภาพที่ประมวลผล (ถ้ามี)
        const savedMetadata = localStorage.getItem('processedImagesMetadata');
        if (savedMetadata) {
            const metadata = JSON.parse(savedMetadata);
            console.log(`พบ metadata ของรูปภาพที่ประมวลผล: ${metadata.count || 0} รูป (ข้อมูลรูปภาพจริงไม่ถูกเก็บไว้)`);
        }ลดลง localStorage
 */
function saveUploadedImagesToLocalStorage() {
    try {
        // เก็บเฉพาะข้อมูลที่จำเป็น เพื่อประหยัดพื้นที่
        const imagesToSave = uploadedImages.map(img => ({
            src: img.src,
            name: img.name,
            width: img.width,
            height: img.height
        }));

        // ตรวจสอบขนาดข้อมูลก่อนบันทึก
        const dataToSave = JSON.stringify(imagesToSave);
        const sizeInMB = (dataToSave.length * 2) / (1024 * 1024);
        
        console.log(`ขนาดรูปภาพที่อัปโหลด: ${sizeInMB.toFixed(2)} MB`);
        
        // ถ้าข้อมูลใหญ่เกิน 3MB ให้ข้าม localStorage
        if (sizeInMB > 3) {
            console.warn('รูปภาพมีขนาดใหญ่เกินไป จึงไม่บันทึกลง localStorage');
            return;
        }

        localStorage.setItem('uploadedImages', dataToSave);
        localStorage.setItem('lastSaved', new Date().getTime());
        console.log('บันทึกรูปภาพที่อัปโหลดสำเร็จ');
    } catch (e) {
        if (e.name === 'QuotaExceededError') {
            console.warn('พื้นที่ localStorage เต็ม - ข้ามการบันทึกรูปภาพที่อัปโหลด');
            // ลองทำความสะอาดและบันทึกใหม่
            cleanupLocalStorage();
        } else {
            console.error('ไม่สามารถบันทึกรูปภาพลง localStorage ได้:', e);
        }
    }
}

/**
 * บันทึกข้อมูล metadata ของรูปภาพที่ประมวลผลแล้วลง localStorage
 * หมายเหตุ: ไม่บันทึกข้อมูลรูปภาพจริง (base64) เพื่อประหยัดพื้นที่
 */
function saveProcessedImagesToLocalStorage() {
    try {
        // บันทึกเฉพาะ metadata ของรูปภาพที่ประมวลผล
        const metadata = processedImages.map(img => ({
            fileName: img.fileName,
            timestamp: img.timestamp,
            originalName: img.original?.name || 'unknown',
            // ไม่บันทึก processed และ original.src เพื่อประหยัดพื้นที่
        }));
        
        const dataToSave = JSON.stringify({
            count: processedImages.length,
            metadata: metadata,
            lastSaved: new Date().getTime()
        });
        
        const sizeInKB = Math.round(dataToSave.length / 1024);
        console.log(`บันทึก metadata ของรูปภาพที่ประมวลผล: ${metadata.length} รูป (${sizeInKB} KB)`);
        
        localStorage.setItem('processedImagesMetadata', dataToSave);
        
    } catch (e) {
        if (e.name === 'QuotaExceededError') {
            console.warn('พื้นที่ localStorage เต็ม - ข้ามการบันทึก metadata');
        } else {
            console.error('ไม่สามารถบันทึก metadata ลง localStorage ได้:', e);
        }
    }
}

/**
 * บันทึกการเลือกรูปภาพลง localStorage
 */
function saveSelectionToLocalStorage() {
    try {
        localStorage.setItem('selectedImages', JSON.stringify(selectedImages));
        localStorage.setItem('allSelected', allSelected);
    } catch (e) {
        console.error('ไม่สามารถบันทึกการเลือกรูปภาพลง localStorage ได้:', e);
    }
}

/**
 * บันทึกการตั้งค่าลง localStorage
 */
function saveSettingsToLocalStorage() {
    try {
        localStorage.setItem('globalSettings', JSON.stringify(globalSettings));
        localStorage.setItem('onlyEditImages', JSON.stringify(onlyEditImages));
    } catch (e) {
        console.error('ไม่สามารถบันทึกการตั้งค่าลง localStorage ได้:', e);
    }
}

/**
 * โหลดข้อมูลจาก localStorage
 */
function loadFromLocalStorage() {
    try {
        const lastSaved = localStorage.getItem('lastSaved');
        if (!lastSaved) return false;

        // ตรวจสอบว่าข้อมูลเก่าเกิน 24 ชั่วโมงหรือไม่
        const now = new Date().getTime();
        const hours24 = 24 * 60 * 60 * 1000;

        if (now - parseInt(lastSaved) > hours24) {
            // ข้อมูลเก่าเกิน 24 ชั่วโมง ให้ล้างข้อมูล
            clearLocalStorage();
            return false;
        }

        // โหลดรูปภาพที่อัปโหลด
        const savedUploadedImages = localStorage.getItem('uploadedImages');
        if (savedUploadedImages) {
            uploadedImages = JSON.parse(savedUploadedImages);
        }

        // โหลดรูปภาพที่ประมวลผลแล้ว
        const savedProcessedImages = localStorage.getItem('processedImages');
        if (savedProcessedImages) {
            processedImages = JSON.parse(savedProcessedImages);
        }

        // โหลดการเลือกรูปภาพ
        const savedSelectedImages = localStorage.getItem('selectedImages');
        if (savedSelectedImages) {
            selectedImages = JSON.parse(savedSelectedImages);
        }

        // โหลดสถานะการเลือกทั้งหมด
        const savedAllSelected = localStorage.getItem('allSelected');
        if (savedAllSelected) {
            allSelected = savedAllSelected === 'true';
        }

        // โหลดการตั้งค่า Global
        const savedGlobalSettings = localStorage.getItem('globalSettings');
        if (savedGlobalSettings) {
            globalSettings = JSON.parse(savedGlobalSettings);
        }

        // โหลดการตั้งค่าเฉพาะ
        const savedOnlyEditImages = localStorage.getItem('onlyEditImages');
        if (savedOnlyEditImages) {
            onlyEditImages = JSON.parse(savedOnlyEditImages);
        }

        // โหลดรูปลายน้ำ
        const savedWatermarkImage = localStorage.getItem('watermarkImage');
        const savedWatermarkFileName = localStorage.getItem('watermarkFileName');
        if (savedWatermarkImage) {
            watermarkImage = new Image();
            watermarkImage.onload = () => {
                watermarkControls.classList.remove('hidden');

                // แสดงชื่อไฟล์และภาพตัวอย่าง
                watermarkFileName = savedWatermarkFileName || 'watermark.png';
                watermarkFilename.textContent = truncateFilename(watermarkFileName, 30);
                watermarkThumbnail.src = savedWatermarkImage;
            };
            watermarkImage.src = savedWatermarkImage;
        }

        return uploadedImages.length > 0;
    } catch (e) {
        console.error('ไม่สามารถโหลดข้อมูลจาก localStorage ได้:', e);
        return false;
    }
}

/**
 * ล้างข้อมูลทั้งหมดใน localStorage
 */
function clearLocalStorage() {
    localStorage.removeItem('uploadedImages');
    localStorage.removeItem('processedImages'); // เก่า - สำหรับความเข้ากันได้
    localStorage.removeItem('processedImagesMetadata'); // ใหม่ - เก็บเฉพาะ metadata
    localStorage.removeItem('selectedImages');
    localStorage.removeItem('allSelected');
    localStorage.removeItem('globalSettings');
    localStorage.removeItem('onlyEditImages');
    localStorage.removeItem('watermarkImage');
    localStorage.removeItem('watermarkFileName');
    localStorage.removeItem('lastSaved');
}

/**
 * ฟังก์ชันตัวช่วยในการ truncate ชื่อไฟล์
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
function getStorageInfo() {
    let totalSize = 0;
    let itemCount = 0;
    
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            totalSize += localStorage[key].length;
            itemCount++;
        }
    }
    
    // แปลงเป็น MB
    const sizeInMB = (totalSize / 1024 / 1024).toFixed(2);
    
    return {
        itemCount,
        totalSize,
        sizeInMB
    };
}

/**
 * ลบข้อมูลเก่าที่หมดอายุ
 */
function cleanExpiredData() {
    const data = loadFromLocalStorage();
    if (!data) {
        clearLocalStorage();
    }
}

/**
 * Export ข้อมูลทั้งหมดเป็น JSON
 * @returns {string} JSON string ของข้อมูลทั้งหมด
 */
function exportData() {
    const data = loadFromLocalStorage();
    return JSON.stringify(data, null, 2);
}

/**
 * Import ข้อมูลจาก JSON
 * @param {string} jsonData - JSON string ของข้อมูล
 * @returns {boolean} สำเร็จหรือไม่
 */
function importData(jsonData) {
    try {
        const data = JSON.parse(jsonData);
        
        // บันทึกข้อมูลแต่ละประเภท
        if (data.uploadedImages) {
            localStorage.setItem(STORAGE_KEYS.UPLOADED_IMAGES, JSON.stringify(data.uploadedImages));
        }
        
        if (data.processedImages) {
            localStorage.setItem(STORAGE_KEYS.PROCESSED_IMAGES, JSON.stringify(data.processedImages));
        }
        
        if (data.selectedImages) {
            localStorage.setItem(STORAGE_KEYS.SELECTED_IMAGES, JSON.stringify(data.selectedImages));
        }
        
        if (data.allSelected !== undefined) {
            localStorage.setItem(STORAGE_KEYS.ALL_SELECTED, data.allSelected);
        }
        
        if (data.globalSettings) {
            localStorage.setItem(STORAGE_KEYS.GLOBAL_SETTINGS, JSON.stringify(data.globalSettings));
        }
        
        if (data.onlyEditImages) {
            localStorage.setItem(STORAGE_KEYS.ONLY_EDIT_IMAGES, JSON.stringify(data.onlyEditImages));
        }
        
        if (data.watermarkImage) {
            localStorage.setItem(STORAGE_KEYS.WATERMARK_IMAGE, data.watermarkImage);
        }
        
        if (data.watermarkFileName) {
            localStorage.setItem(STORAGE_KEYS.WATERMARK_FILENAME, data.watermarkFileName);
        }
        
        // อัปเดตเวลาบันทึกล่าสุด
        localStorage.setItem(STORAGE_KEYS.LAST_SAVED, new Date().getTime());
        
        return true;
    } catch (e) {
        console.error('ไม่สามารถ import ข้อมูลได้:', e);
        return false;
    }
}

/**
 * ตรวจสอบพื้นที่ localStorage ที่ใช้
 */
function getLocalStorageUsage() {
    let totalSize = 0;
    let details = {};
    
    for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
            const value = localStorage.getItem(key);
            const size = value ? value.length : 0;
            totalSize += size;
            details[key] = {
                size: size,
                sizeInKB: (size / 1024).toFixed(2),
                sizeInMB: (size / (1024 * 1024)).toFixed(2)
            };
        }
    }
    
    return {
        totalSize: totalSize,
        totalSizeInKB: (totalSize / 1024).toFixed(2),
        totalSizeInMB: (totalSize / (1024 * 1024)).toFixed(2),
        details: details,
        quotaApproximation: '5-10 MB', // ขนาดโดยประมาณของ localStorage quota
        usagePercentage: ((totalSize / (5 * 1024 * 1024)) * 100).toFixed(2) + '%' // คิดจาก 5MB
    };
}

/**
 * ล้างข้อมูลที่ไม่จำเป็นออกจาก localStorage
 */
function cleanupLocalStorage() {
    try {
        // ลบข้อมูลรูปภาพที่ประมวลผลแล้ว (เพราะใช้พื้นที่มาก)
        localStorage.removeItem('processedImages');
        
        // ลบข้อมูลรูปภาพที่อัปโหลด (ถ้ามี)
        localStorage.removeItem('uploadedImages');
        
        console.log('ล้างข้อมูลขนาดใหญ่ออกจาก localStorage แล้ว');
        
        // แสดงการใช้งานหลังจากล้าง
        const usage = getLocalStorageUsage();
        console.log('การใช้งาน localStorage หลังล้าง:', usage.totalSizeInMB, 'MB');
        
        return true;
    } catch (e) {
        console.error('ไม่สามารถล้างข้อมูล localStorage ได้:', e);
        return false;
    }
}

/**
 * แสดงรายงานการใช้งาน localStorage
 */
function reportLocalStorageUsage() {
    const usage = getLocalStorageUsage();
    
    console.group('📊 รายงานการใช้งาน localStorage');
    console.log('ขนาดรวม:', usage.totalSizeInMB, 'MB');
    console.log('เปอร์เซ็นต์การใช้งาน:', usage.usagePercentage);
    console.log('Quota โดยประมาณ:', usage.quotaApproximation);
    
    console.group('รายละเอียดแต่ละ key:');
    for (let key in usage.details) {
        const detail = usage.details[key];
        if (parseFloat(detail.sizeInKB) > 10) { // แสดงเฉพาะ key ที่ใหญ่กว่า 10KB
            console.log(`${key}: ${detail.sizeInKB} KB`);
        }
    }
    console.groupEnd();
    console.groupEnd();
    
    return usage;
}
