// ระบบปรับแต่งรูปภาพ - Image Processor
// จัดการการประมวลผลและปรับแต่งรูปภาพ

/**
 * ประมวลผลรูปภาพตามการตั้งค่า
 * @param {Array} selectedImages - รายการ index ของรูปภาพที่เลือก
 * @param {Array} uploadedImages - รายการรูปภาพทั้งหมด
 * @param {Object} globalSettings - การตั้งค่า Global
 * @param {Object} onlyEditImages - การตั้งค่าเฉพาะรูป
 * @param {string} outputFormat - รูปแบบไฟล์ที่ต้องการ
 * @returns {Promise} Promise ที่ resolve เป็นรายการรูปภาพที่ประมวลผลแล้ว
 */
async function processImages(selectedImages, uploadedImages, globalSettings, onlyEditImages, outputFormat = 'webp') {
    if (selectedImages.length === 0) {
        throw new Error(ERROR_MESSAGES.NO_IMAGES_SELECTED);
    }
    
    const processedImages = [];
    const totalImages = selectedImages.length;
    
    // แสดง progress
    showProcessingProgress(true);
    updateProgress(0, totalImages);
    
    try {
        // ประมวลผลแต่ละรูป
        for (let i = 0; i < selectedImages.length; i++) {
            const imageIndex = selectedImages[i];
            const image = uploadedImages[imageIndex];
            
            // สร้าง placeholder
            createProcessingPlaceholder(image);
            
            // ประมวลผลรูป
            const processedImage = await processImage(
                image, 
                imageIndex, 
                globalSettings, 
                onlyEditImages, 
                outputFormat
            );
            
            if (processedImage) {
                processedImages.push(processedImage);
                updateProcessedResult(processedImage, i);
            }
            
            // อัปเดต progress
            updateProgress(i + 1, totalImages);
            
            // หน่วงเวลาเล็กน้อยเพื่อไม่ให้ browser แฟรีซ
            await new Promise(resolve => setTimeout(resolve, CONFIG.PROCESSING_DELAY));
        }
        
        return processedImages;
    } catch (error) {
        console.error('Error processing images:', error);
        throw error;
    } finally {
        // ซ่อน progress
        showProcessingProgress(false);
    }
}

/**
 * ประมวลผลรูปภาพเดียว
 * @param {Object} image - ข้อมูลรูปภาพ
 * @param {number} imageIndex - Index ของรูปภาพ
 * @param {Object} globalSettings - การตั้งค่า Global
 * @param {Object} onlyEditImages - การตั้งค่าเฉพาะรูป
 * @param {string} outputFormat - รูปแบบไฟล์ที่ต้องการ
 * @returns {Promise} Promise ที่ resolve เป็นรูปภาพที่ประมวลผลแล้ว
 */
function processImage(image, imageIndex, globalSettings, onlyEditImages, outputFormat) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // สร้าง image element
        const img = new Image();
        
        img.onload = () => {
            try {
                // เลือกการตั้งค่าที่จะใช้
                const settings = isImageOnlyEdit(imageIndex, onlyEditImages) 
                    ? onlyEditImages[imageIndex] 
                    : globalSettings;
                
                // คำนวณขนาดการครอป
                // คำนวณข้อมูลการครอปพร้อมตำแหน่งที่เลื่อน
                const cropOffsetX = settings.cropOffsetX || 0;
                const cropOffsetY = settings.cropOffsetY || 0;
                
                // แปลงค่า offset จากขนาด preview เป็นขนาดจริงของรูป
                const previewImage = document.getElementById('preview-image');
                let scaledOffsetX = 0;
                let scaledOffsetY = 0;
                
                if (previewImage && previewImage.offsetWidth > 0 && previewImage.offsetHeight > 0 && settings.cropRatio !== 'original') {
                    // คำนวณขนาด crop area ใน preview
                    const previewWidth = previewImage.offsetWidth;
                    const previewHeight = previewImage.offsetHeight;
                    const [widthRatio, heightRatio] = settings.cropRatio.split(':').map(Number);
                    const targetRatio = widthRatio / heightRatio;
                    const previewRatio = previewWidth / previewHeight;
                    
                    let previewCropWidth, previewCropHeight;
                    if (previewRatio > targetRatio) {
                        // Preview is wider than target ratio
                        previewCropHeight = previewHeight;
                        previewCropWidth = previewHeight * targetRatio;
                    } else {
                        // Preview is taller than target ratio
                        previewCropWidth = previewWidth;
                        previewCropHeight = previewWidth / targetRatio;
                    }
                    
                    // คำนวณขนาด crop area ใน image จริง
                    const imageRatio = img.width / img.height;
                    let imageCropWidth, imageCropHeight;
                    if (imageRatio > targetRatio) {
                        // Image is wider than target ratio
                        imageCropHeight = img.height;
                        imageCropWidth = img.height * targetRatio;
                    } else {
                        // Image is taller than target ratio
                        imageCropWidth = img.width;
                        imageCropHeight = img.width / targetRatio;
                    }
                    
                    // คำนวณ scale ratio จาก crop area (ไม่ใช่จาก image เต็ม)
                    const scaleX = imageCropWidth / previewCropWidth;
                    const scaleY = imageCropHeight / previewCropHeight;
                    
                    scaledOffsetX = cropOffsetX * scaleX;
                    scaledOffsetY = cropOffsetY * scaleY;
                }
                
                const cropData = calculateCropDimensions(img.width, img.height, settings.cropRatio, scaledOffsetX, scaledOffsetY);
                console.log('Original size:', img.width, 'x', img.height);
                console.log('Crop offset (preview):', cropOffsetX, cropOffsetY);
                console.log('Crop offset (scaled):', scaledOffsetX, scaledOffsetY);
                console.log('Crop data:', cropData);
                
                // คำนวณขนาดสุดท้ายที่จำกัดไม่เกิน 2048px
                const finalSize = calculateMaxSize(cropData.width, cropData.height);
                console.log('Final size:', finalSize);
                
                // ตั้งค่าขนาด canvas
                canvas.width = finalSize.width;
                canvas.height = finalSize.height;
                
                // วาดรูปภาพพร้อมครอป
                ctx.drawImage(
                    img, 
                    cropData.sourceX, 
                    cropData.sourceY, 
                    cropData.sourceWidth, 
                    cropData.sourceHeight,
                    0, 
                    0, 
                    finalSize.width, 
                    finalSize.height
                );
                
                // ใช้ filters
                applyFilters(ctx, canvas, settings);
                
                // เพิ่มลายน้ำ (ถ้ามี)
                addWatermark(ctx, canvas, settings).then(() => {
                    // แปลงเป็นรูปแบบที่ต้องการ
                    const formatInfo = OUTPUT_FORMATS[outputFormat] || OUTPUT_FORMATS.webp;
                    const processedImageData = canvas.toDataURL(formatInfo.mime, formatInfo.quality);
                    
                    // สร้างชื่อไฟล์
                    const extension = outputFormat === 'jpeg' ? 'jpg' : outputFormat;
                    const fileName = image.name.replace(/\.[^/.]+$/, '') + '.' + extension;
                    
                    const result = {
                        original: image,
                        processed: processedImageData,
                        fileName: fileName,
                        timestamp: new Date().getTime(),
                        settings: { ...settings }
                    };
                    
                    resolve(result);
                });
                
            } catch (error) {
                console.error('Error processing image:', error);
                resolve(null);
            }
        };
        
        img.onerror = () => {
            console.error('Error loading image for processing');
            resolve(null);
        };
        
        img.src = image.src;
    });
}

/**
 * ใช้ filters กับรูปภาพ
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {Object} settings - การตั้งค่า
 */
function applyFilters(ctx, canvas, settings) {
    // สร้าง filter string
    const filterString = createFilterString(settings);
    
    if (filterString) {
        // สร้าง temporary canvas สำหรับใช้ filter
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        
        // คัดลอกภาพไป temp canvas
        tempCtx.drawImage(canvas, 0, 0);
        
        // ล้าง canvas หลัก
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // ใช้ filter และวาดกลับ
        ctx.filter = filterString;
        ctx.drawImage(tempCanvas, 0, 0);
        ctx.filter = 'none';
    }
}

/**
 * เพิ่มลายน้ำในรูปภาพ
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {Object} settings - การตั้งค่า
 * @returns {Promise} Promise ที่ resolve เมื่อเสร็จสิ้น
 */
function addWatermark(ctx, canvas, settings) {
    return new Promise((resolve) => {
        // ตรวจสอบว่ามีลายน้ำหรือไม่
        const watermarkImage = window.watermarkImage;
        if (!watermarkImage) {
            resolve();
            return;
        }
        
        try {
            // คำนวณขนาดลายน้ำ
            const cropArea = canvas.width * canvas.height;
            const watermarkRatio = watermarkImage.width / watermarkImage.height;
            const watermarkSize = calculateWatermarkSize(cropArea, settings.watermarkSize, watermarkRatio);
            
            // คำนวณตำแหน่งลายน้ำ
            const position = calculateWatermarkPosition(
                settings.watermarkPosition,
                canvas.width,
                canvas.height,
                watermarkSize.width,
                watermarkSize.height,
                CONFIG.WATERMARK_PADDING
            );
            
            // ตั้งค่าความโปร่งใส
            ctx.globalAlpha = settings.watermarkOpacity / 100;
            
            // วาดลายน้ำ
            ctx.drawImage(
                watermarkImage,
                position.x,
                position.y,
                watermarkSize.width,
                watermarkSize.height
            );
            
            // รีเซ็ตความโปร่งใส
            ctx.globalAlpha = 1.0;
            
            resolve();
        } catch (error) {
            console.error('Error adding watermark:', error);
            resolve();
        }
    });
}

/**
 * ตรวจสอบว่ารูปภาพเป็นการแก้ไขแยกหรือไม่
 * @param {number} index - Index ของรูปภาพ
 * @param {Object} onlyEditImages - การตั้งค่าเฉพาะรูป
 * @returns {boolean} ผลการตรวจสอบ
 */
function isImageOnlyEdit(index, onlyEditImages) {
    return onlyEditImages && onlyEditImages.hasOwnProperty(index);
}

/**
 * แสดง/ซ่อน progress bar
 * @param {boolean} show - แสดงหรือซ่อน
 */
function showProcessingProgress(show) {
    const processingProgress = document.getElementById('processing-progress');
    if (processingProgress) {
        if (show) {
            processingProgress.classList.remove('hidden');
        } else {
            processingProgress.classList.add('hidden');
        }
    }
}

/**
 * อัปเดต progress bar
 * @param {number} current - จำนวนที่เสร็จแล้ว
 * @param {number} total - จำนวนทั้งหมด
 */
function updateProgress(current, total) {
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    
    const percentage = Math.round((current / total) * 100);
    
    if (progressBar) {
        progressBar.style.width = `${percentage}%`;
    }
    
    if (progressText) {
        progressText.textContent = `${percentage}%`;
    }
}

/**
 * สร้าง placeholder ขณะประมวลผล
 * @param {Object} image - ข้อมูลรูปภาพ
 */
function createProcessingPlaceholder(image) {
    const resultsContainer = document.getElementById('results-container');
    if (!resultsContainer) return;
    
    const resultItem = document.createElement('div');
    resultItem.className = 'relative bg-gray-100 rounded-lg overflow-hidden processing-item';
    resultItem.innerHTML = `
        <div class="flex items-center justify-center h-48">
            <div class="loading-spinner"></div>
        </div>
        <div class="p-3 bg-white">
            <p class="text-sm text-gray-700 truncate">${image.name}</p>
            <p class="text-xs text-gray-500">กำลังประมวลผล...</p>
        </div>
    `;
    
    resultsContainer.appendChild(resultItem);
}

/**
 * อัปเดตผลลัพธ์ที่ประมวลผลเสร็จแล้ว
 * @param {Object} processedImage - รูปภาพที่ประมวลผลแล้ว
 * @param {number} index - Index ของรูป
 */
function updateProcessedResult(processedImage, index) {
    const processingItems = document.querySelectorAll('.processing-item');
    if (processingItems[index]) {
        const item = processingItems[index];
        
        item.innerHTML = `
            <div class="processed-image-container relative h-48 overflow-hidden">
                <img src="${processedImage.processed}" class="w-full h-full object-contain" alt="${processedImage.fileName}">
                <div class="original-image absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <img src="${processedImage.original.src}" class="w-full h-full object-contain" alt="Original">
                    <span class="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">ภาพต้นฉบับ</span>
                </div>
            </div>
            <div class="p-3 bg-white">
                <p class="text-sm text-gray-700 truncate">${processedImage.fileName}</p>
                <div class="flex justify-between mt-2">
                    <a href="${processedImage.processed}" download="${processedImage.fileName}" class="download-btn bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs py-1 px-3 rounded transition duration-200">
                        ดาวน์โหลด
                    </a>
                    <button class="delete-btn bg-red-100 hover:bg-red-200 text-red-800 text-xs py-1 px-3 rounded transition duration-200" data-index="${index}">
                        ลบ
                    </button>
                </div>
            </div>
        `;
        
        // เอา class processing-item ออก
        item.classList.remove('processing-item');
        
        // เพิ่ม event listener สำหรับปุ่มลบ
        const deleteBtn = item.querySelector('.delete-btn');
        if (deleteBtn && typeof deleteProcessedImage === 'function') {
            deleteBtn.addEventListener('click', function() {
                const index = parseInt(this.dataset.index);
                deleteProcessedImage(index, item);
            });
        }
    }
}

/**
 * ลบรูปภาพที่ประมวลผลแล้ว
 * @param {number} index - Index ของรูป
 * @param {HTMLElement} element - Element ที่จะลบ
 */
function deleteProcessedImage(index, element) {
    if (typeof processedImages !== 'undefined') {
        processedImages.splice(index, 1);
        element.remove();
        
        // อัปเดต indices สำหรับปุ่มที่เหลือ
        document.querySelectorAll('.delete-btn').forEach(btn => {
            const btnIndex = parseInt(btn.dataset.index);
            if (btnIndex > index) {
                btn.dataset.index = btnIndex - 1;
            }
        });
        
        // อัปเดตจำนวน
        const processedCountEl = document.getElementById('processed-count');
        if (processedCountEl) {
            processedCountEl.textContent = processedImages.length;
        }
        
        // บันทึกการเปลี่ยนแปลงลง localStorage (เฉพาะ metadata)
        saveProcessedImagesToLocalStorage();
        
        // ซ่อนส่วนผลลัพธ์ถ้าไม่มีรูปภาพที่ประมวลผลแล้ว
        if (processedImages.length === 0) {
            const resultsSection = document.getElementById('results-section');
            if (resultsSection) {
                resultsSection.classList.add('hidden');
            }
        }
    }
}

/**
 * ล้างผลลัพธ์ทั้งหมด
 */
function clearResults() {
    if (typeof processedImages === 'undefined' || processedImages.length === 0) return;
    
    if (confirm(ERROR_MESSAGES.CONFIRM_CLEAR_RESULTS)) {
        processedImages.length = 0; // ล้าง array
        
        const resultsContainer = document.getElementById('results-container');
        if (resultsContainer) {
            resultsContainer.innerHTML = '';
        }
        
        const processedCountEl = document.getElementById('processed-count');
        if (processedCountEl) {
            processedCountEl.textContent = '0';
        }
        
        const resultsSection = document.getElementById('results-section');
        if (resultsSection) {
            resultsSection.classList.add('hidden');
        }
        
        // ล้างข้อมูลผลลัพธ์ใน localStorage
        localStorage.removeItem(STORAGE_KEYS.PROCESSED_IMAGES);
        
        showAlert('ล้างผลลัพธ์แล้ว', 'info');
    }
}
