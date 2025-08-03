// ระบบปรับแต่งรูปภาพ - File Handler
// จัดการการอัปโหลดและประมวลผลไฟล์

/**
 * จัดการการ Drag Over
 * @param {Event} e - Event object
 * @param {HTMLElement} dropzone - Element ที่เป็น dropzone
 */
function handleDragOver(e, dropzone) {
    e.preventDefault();
    dropzone.classList.add('active');
}

/**
 * จัดการการ Drag Leave
 * @param {Event} e - Event object
 * @param {HTMLElement} dropzone - Element ที่เป็น dropzone
 */
function handleDragLeave(e, dropzone) {
    e.preventDefault();
    dropzone.classList.remove('active');
}

/**
 * จัดการการ Drop ไฟล์
 * @param {Event} e - Event object
 * @param {HTMLElement} dropzone - Element ที่เป็น dropzone
 */
function handleDrop(e, dropzone) {
    e.preventDefault();
    dropzone.classList.remove('active');
    
    const files = e.dataTransfer.files;
    processFiles(files);
}

/**
 * จัดการการเลือกไฟล์
 * @param {Event} e - Event object
 */
function handleFileSelect(e) {
    const files = e.target.files;
    processFiles(files);
}

/**
 * ประมวลผลไฟล์ที่อัปโหลด
 * @param {FileList} files - รายการไฟล์
 */
function processFiles(files) {
    // ตรวจสอบจำนวนไฟล์
    if (files.length > CONFIG.MAX_FILES) {
        showAlert(ERROR_MESSAGES.TOO_MANY_FILES, 'error');
        return;
    }
    
    // ตรวจสอบขนาดไฟล์รวม
    const totalSize = calculateTotalSize(files);
    if (totalSize > CONFIG.MAX_SIZE) {
        showAlert(ERROR_MESSAGES.FILE_TOO_LARGE, 'error');
        return;
    }
    
    // กรองเฉพาะไฟล์รูปภาพ
    const validFiles = filterImageFiles(files);
    
    if (validFiles.length === 0) {
        showAlert(ERROR_MESSAGES.INVALID_FILE_TYPE, 'error');
        return;
    }
    
    // ประมวลผลแต่ละไฟล์
    const promises = validFiles.map(file => loadImageFile(file));
    
    Promise.all(promises).then(images => {
        // เพิ่มรูปภาพใหม่เข้าไปในรายการ
        const newImages = images.filter(img => img !== null);
        
        if (newImages.length > 0) {
            // อัปเดต global uploadedImages
            if (typeof uploadedImages !== 'undefined') {
                uploadedImages.push(...newImages);
            }
            
            // แสดง editor section
            const editorSection = document.getElementById('editor-section');
            if (editorSection) {
                editorSection.classList.remove('hidden');
            }
            
            // อัปเดตจำนวนรูปภาพ
            updateImageCounts();
            
            // สร้าง thumbnails
            createThumbnails();
            
            // บันทึกรูปภาพลง localStorage
            saveUploadedImagesToLocalStorage(uploadedImages);
            
            showAlert(`อัปโหลดรูปภาพสำเร็จ ${newImages.length} รูป`, 'success');
        }
    }).catch(error => {
        console.error('Error processing files:', error);
        showAlert('เกิดข้อผิดพลาดในการอัปโหลดไฟล์', 'error');
    });
}

/**
 * โหลดไฟล์รูปภาพ
 * @param {File} file - ไฟล์รูปภาพ
 * @returns {Promise} Promise ที่ resolve เป็น image object
 */
function loadImageFile(file) {
    return new Promise((resolve) => {
        // ตรวจสอบขนาดไฟล์
        const fileSizeMB = file.size / (1024 * 1024);
        console.log(`File size: ${fileSizeMB.toFixed(2)} MB`);
        
        // แสดงเตือนถ้าไฟล์ใหญ่เกิน 2MB
        if (fileSizeMB > 2) {
            if (typeof showImageSizeWarning === 'function') {
                showImageSizeWarning();
            } else {
                console.warn('รูปภาพมีขนาดใหญ่เกินไป อาจไม่สามารถบันทึกลง localStorage ได้');
            }
        }
        
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            
            img.onload = () => {
                resolve({
                    src: e.target.result,
                    name: file.name,
                    width: img.width,
                    height: img.height,
                    size: file.size,
                    type: file.type,
                    lastModified: file.lastModified
                });
            };
            
            img.onerror = () => {
                console.error(`ไม่สามารถโหลดรูปภาพ: ${file.name}`);
                resolve(null);
            };
            
            img.src = e.target.result;
        };
        
        reader.onerror = () => {
            console.error(`ไม่สามารถอ่านไฟล์: ${file.name}`);
            resolve(null);
        };
        
        reader.readAsDataURL(file);
    });
}

/**
 * จัดการการเลือกลายน้ำ
 * @param {Event} e - Event object
 */
function handleWatermarkSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showAlert('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
        return;
    }
    
    // ตรวจสอบขนาดไฟล์ลายน้ำ
    const fileSizeMB = file.size / (1024 * 1024);
    console.log(`Watermark file size: ${fileSizeMB.toFixed(2)} MB`);
    
    // แสดงเตือนถ้าไฟล์ใหญ่เกิน 1MB
    if (fileSizeMB > 1) {
        if (typeof showImageSizeWarning === 'function') {
            showImageSizeWarning();
        } else {
            console.warn('ไฟล์ลายน้ำมีขนาดใหญ่เกินไป อาจไม่สามารถบันทึกลง localStorage ได้');
        }
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        const watermarkImage = new Image();
        watermarkImage.onload = () => {
            // อัปเดต global watermark variables
            if (typeof window !== 'undefined') {
                window.watermarkImage = watermarkImage;
                window.watermarkFileName = file.name;
            }
            
            // แสดง watermark controls
            const watermarkControls = document.getElementById('watermark-controls');
            if (watermarkControls) {
                watermarkControls.classList.remove('hidden');
            }
            
            // แสดงชื่อไฟล์และภาพตัวอย่าง
            const watermarkFilename = document.getElementById('watermark-filename');
            const watermarkThumbnail = document.getElementById('watermark-thumbnail');
            
            if (watermarkFilename) {
                watermarkFilename.textContent = truncateFilename(file.name, 30);
            }
            
            if (watermarkThumbnail) {
                watermarkThumbnail.src = e.target.result;
            }
            
            // บันทึกลายน้ำลง localStorage
            saveWatermarkToLocalStorage(e.target.result, file.name);
            
            // อัปเดตตัวอย่างลายน้ำ
            if (typeof updateWatermarkPreview === 'function') {
                updateWatermarkPreview();
            }
            
            showAlert('อัปโหลดลายน้ำสำเร็จ', 'success');
        };
        
        watermarkImage.onerror = () => {
            showAlert('ไม่สามารถโหลดรูปลายน้ำได้', 'error');
        };
        
        watermarkImage.src = e.target.result;
    };
    
    reader.onerror = () => {
        showAlert('ไม่สามารถอ่านไฟล์ลายน้ำได้', 'error');
    };
    
    reader.readAsDataURL(file);
}

/**
 * ลบลายน้ำ
 */
function removeWatermark() {
    if (typeof window !== 'undefined') {
        window.watermarkImage = null;
        window.watermarkFileName = '';
    }
    
    // ซ่อน watermark controls
    const watermarkControls = document.getElementById('watermark-controls');
    if (watermarkControls) {
        watermarkControls.classList.add('hidden');
    }
    
    // ซ่อน watermark preview
    const watermarkPreview = document.getElementById('watermark-preview');
    if (watermarkPreview) {
        watermarkPreview.classList.add('hidden');
    }
    
    // ล้างข้อมูลลายน้ำใน localStorage
    localStorage.removeItem(STORAGE_KEYS.WATERMARK_IMAGE);
    localStorage.removeItem(STORAGE_KEYS.WATERMARK_FILENAME);
    
    // อัปเดตตัวอย่าง
    if (typeof updatePreview === 'function') {
        updatePreview();
    }
    
    showAlert('ลบลายน้ำแล้ว', 'info');
}

/**
 * เพิ่ม Event Listeners สำหรับ File Handling
 */
function initFileHandlers() {
    // ป้องกันการเรียกซ้ำ
    if (window.fileHandlersInitialized) {
        console.log('⚠️ File handlers already initialized, skipping...');
        return;
    }
    
    console.log('🔧 Initializing file handlers...');
    
    // Dropzone event listeners
    const dropzone = document.getElementById('dropzone');
    if (dropzone) {
        // ลบ event listeners เก่าก่อน (ถ้ามี)
        dropzone.removeEventListener('dragover', dropzone._dragOverHandler);
        dropzone.removeEventListener('dragleave', dropzone._dragLeaveHandler);
        dropzone.removeEventListener('drop', dropzone._dropHandler);
        
        // สร้าง handlers ใหม่
        dropzone._dragOverHandler = (e) => handleDragOver(e, dropzone);
        dropzone._dragLeaveHandler = (e) => handleDragLeave(e, dropzone);
        dropzone._dropHandler = (e) => handleDrop(e, dropzone);
        
        dropzone.addEventListener('dragover', dropzone._dragOverHandler);
        dropzone.addEventListener('dragleave', dropzone._dragLeaveHandler);
        dropzone.addEventListener('drop', dropzone._dropHandler);
    }
    
    // File input event listener
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
        // ลบ event listener เก่าก่อน
        fileInput.removeEventListener('change', fileInput._changeHandler);
        
        fileInput._changeHandler = (e) => {
            console.log('📁 File input changed, files:', e.target.files.length);
            handleFileSelect(e);
        };
        fileInput.addEventListener('change', fileInput._changeHandler);
    }
    
    // Select files button
    const selectFilesBtn = document.getElementById('select-files');
    if (selectFilesBtn && fileInput) {
        // ลบ event listener เก่าก่อน
        selectFilesBtn.removeEventListener('click', selectFilesBtn._clickHandler);
        
        selectFilesBtn._clickHandler = () => {
            console.log('📁 Select files button clicked');
            fileInput.click();
        };
        selectFilesBtn.addEventListener('click', selectFilesBtn._clickHandler);
    }
    
    // Watermark input event listener
    const watermarkInput = document.getElementById('watermark-input');
    if (watermarkInput) {
        // ลบ event listener เก่าก่อน
        watermarkInput.removeEventListener('change', watermarkInput._changeHandler);
        
        watermarkInput._changeHandler = (e) => {
            console.log('🎨 Watermark input changed, files:', e.target.files.length);
            handleWatermarkSelect(e);
        };
        watermarkInput.addEventListener('change', watermarkInput._changeHandler);
    }
    
    // Watermark dropzone
    const watermarkDropzone = document.getElementById('watermark-dropzone');
    if (watermarkDropzone && watermarkInput) {
        // ลบ event listeners เก่าก่อน
        watermarkDropzone.removeEventListener('click', watermarkDropzone._clickHandler);
        watermarkDropzone.removeEventListener('dragover', watermarkDropzone._dragOverHandler);
        watermarkDropzone.removeEventListener('dragleave', watermarkDropzone._dragLeaveHandler);
        watermarkDropzone.removeEventListener('drop', watermarkDropzone._dropHandler);
        
        watermarkDropzone._clickHandler = () => {
            console.log('🎨 Watermark dropzone clicked');
            watermarkInput.click();
        };
        watermarkDropzone.addEventListener('click', watermarkDropzone._clickHandler);
        
        watermarkDropzone._dragOverHandler = (e) => {
            e.preventDefault();
            watermarkDropzone.classList.add('active');
        };
        watermarkDropzone.addEventListener('dragover', watermarkDropzone._dragOverHandler);
        
        watermarkDropzone._dragLeaveHandler = (e) => {
            e.preventDefault();
            watermarkDropzone.classList.remove('active');
        };
        watermarkDropzone.addEventListener('dragleave', watermarkDropzone._dragLeaveHandler);
        
        watermarkDropzone._dropHandler = (e) => {
            e.preventDefault();
            watermarkDropzone.classList.remove('active');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                const file = files[0];
                if (file.type.startsWith('image/')) {
                    // จำลอง event สำหรับ watermark input
                    const event = { target: { files: [file] } };
                    handleWatermarkSelect(event);
                } else {
                    showAlert('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
                }
            }
        };
        watermarkDropzone.addEventListener('drop', watermarkDropzone._dropHandler);
    }
    
    // Remove watermark button
    const removeWatermarkBtn = document.getElementById('remove-watermark');
    if (removeWatermarkBtn) {
        // ลบ event listener เก่าก่อน
        removeWatermarkBtn.removeEventListener('click', removeWatermarkBtn._clickHandler);
        
        removeWatermarkBtn._clickHandler = removeWatermark;
        removeWatermarkBtn.addEventListener('click', removeWatermarkBtn._clickHandler);
    }
    
    // ทำเครื่องหมายว่าได้เริ่มต้นแล้ว
    window.fileHandlersInitialized = true;
    console.log('✅ File handlers initialized successfully');
}

/**
 * อัปเดตจำนวนรูปภาพ
 */
function updateImageCounts() {
    const totalCountEl = document.getElementById('total-count');
    const selectedCountEl = document.getElementById('selected-count');
    
    if (totalCountEl && typeof uploadedImages !== 'undefined') {
        totalCountEl.textContent = uploadedImages.length;
    }
    
    if (selectedCountEl && typeof selectedImages !== 'undefined') {
        selectedCountEl.textContent = selectedImages.length;
    }
}
