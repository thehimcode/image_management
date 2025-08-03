// ระบบปรับแต่งรูปภาพ - Download Management
// จัดการการดาวน์โหลดไฟล์

/**
 * ล้างผลลัพธ์ทั้งหมด
 */
function clearResults() {
    if (processedImages.length === 0) return;

    if (confirm('คุณต้องการล้างผลลัพธ์ทั้งหมดใช่หรือไม่?')) {
        processedImages = [];
        resultsContainer.innerHTML = '';
        processedCountEl.textContent = '0';
        resultsSection.classList.add('hidden');

        // ล้างข้อมูลผลลัพธ์ใน localStorage (ทั้งเก่าและใหม่)
        localStorage.removeItem('processedImages'); // เก่า
        localStorage.removeItem('processedImagesMetadata'); // ใหม่
    }
}

/**
 * ดาวน์โหลดเป็นไฟล์ ZIP
 */
async function downloadAsZip() {
    if (processedImages.length === 0) {
        showAlert(ERROR_MESSAGES.NO_PROCESSED_IMAGES, 'warning');
        return;
    }
    
    // แสดง loading indicator
    const loadingEl = createLoadingElement('กำลังสร้างไฟล์ ZIP...');
    document.body.appendChild(loadingEl);
    
    try {
        // สร้าง ZIP file
        const zip = new JSZip();
        
        // เพิ่มแต่ละไฟล์เข้าไป ZIP
        const promises = processedImages.map(async (image, index) => {
            const blob = dataURLtoBlob(image.processed);
            zip.file(image.fileName, blob);
        });
        
        await Promise.all(promises);
        
        // สร้างไฟล์ ZIP
        const content = await zip.generateAsync({ type: "blob" });
        
        // สร้างชื่อไฟล์ ZIP
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const zipFileName = `processed_images_${timestamp}.zip`;
        
        // ดาวน์โหลด
        downloadFile(URL.createObjectURL(content), zipFileName);
        
        showAlert(`ดาวน์โหลด ZIP สำเร็จ (${processedImages.length} ไฟล์)`, 'success');
        
    } catch (error) {
        console.error('Error creating ZIP:', error);
        showAlert('เกิดข้อผิดพลาดในการสร้างไฟล์ ZIP', 'error');
    } finally {
        // ลบ loading indicator
        document.body.removeChild(loadingEl);
    }
}

/**
 * ดาวน์โหลดไฟล์ทีละไฟล์
 */
function downloadAllImages() {
    if (processedImages.length === 0) {
        showAlert(ERROR_MESSAGES.NO_PROCESSED_IMAGES, 'warning');
        return;
    }
    
    if (processedImages.length > 10) {
        if (!confirm(`คุณต้องการดาวน์โหลด ${processedImages.length} ไฟล์ใช่หรือไม่? การดาวน์โหลดจำนวนมากอาจใช้เวลานาน`)) {
            return;
        }
    }
    
    // ดาวน์โหลดทีละไฟล์พร้อมหน่วงเวลา
    processedImages.forEach((image, index) => {
        setTimeout(() => {
            downloadFile(image.processed, image.fileName);
        }, index * CONFIG.DOWNLOAD_DELAY);
    });
    
    showAlert(`เริ่มดาวน์โหลด ${processedImages.length} ไฟล์`, 'info');
}

/**
 * ดาวน์โหลดรูปภาพเดียว
 * @param {number} index - Index ของรูปภาพใน processedImages
 */
function downloadSingleImage(index) {
    if (index >= 0 && index < processedImages.length) {
        const image = processedImages[index];
        downloadFile(image.processed, image.fileName);
        showAlert(`ดาวน์โหลด ${image.fileName} แล้ว`, 'success');
    }
}

/**
 * สร้างรายงานการประมวลผล
 * @returns {Object} ข้อมูลรายงาน
 */
function generateProcessingReport() {
    const report = {
        summary: {
            totalUploaded: uploadedImages.length,
            totalSelected: selectedImages.length,
            totalProcessed: processedImages.length,
            processingDate: new Date().toISOString()
        },
        images: processedImages.map((image, index) => ({
            index: index + 1,
            originalName: image.original.name,
            processedName: image.fileName,
            originalSize: `${image.original.width}x${image.original.height}`,
            settings: image.settings || {},
            timestamp: image.timestamp
        })),
        globalSettings: { ...globalSettings },
        onlyEditCount: Object.keys(onlyEditImages).length
    };
    
    return report;
}

/**
 * ดาวน์โหลดรายงานการประมวลผล
 */
function downloadProcessingReport() {
    if (processedImages.length === 0) {
        showAlert('ไม่มีข้อมูลการประมวลผลให้สร้างรายงาน', 'warning');
        return;
    }
    
    try {
        const report = generateProcessingReport();
        const reportJson = JSON.stringify(report, null, 2);
        const blob = new Blob([reportJson], { type: 'application/json' });
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const fileName = `processing_report_${timestamp}.json`;
        
        downloadFile(URL.createObjectURL(blob), fileName);
        
        showAlert('ดาวน์โหลดรายงานแล้ว', 'success');
    } catch (error) {
        console.error('Error generating report:', error);
        showAlert('เกิดข้อผิดพลาดในการสร้างรายงาน', 'error');
    }
}

/**
 * สร้างรายงาน HTML
 * @returns {string} HTML content
 */
function generateHTMLReport() {
    const report = generateProcessingReport();
    
    const htmlContent = `
<!DOCTYPE html>
<html lang="th">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>รายงานการประมวลผลรูปภาพ</title>
    <style>
        body { font-family: 'Prompt', 'Kanit', Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 20px; }
        .header h1 { color: #3b82f6; margin: 0; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 30px; }
        .summary-card { background: #f8fafc; padding: 15px; border-radius: 6px; border-left: 4px solid #3b82f6; }
        .summary-card h3 { margin: 0 0 5px 0; color: #374151; font-size: 14px; }
        .summary-card .value { font-size: 24px; font-weight: bold; color: #3b82f6; }
        .images-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
        .image-card { border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; }
        .image-card .header { background: #f9fafb; padding: 10px; border-bottom: 1px solid #e5e7eb; }
        .image-card .content { padding: 15px; }
        .settings { background: #f8fafc; padding: 10px; border-radius: 4px; margin-top: 10px; }
        .settings h4 { margin: 0 0 10px 0; color: #374151; }
        .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; font-size: 12px; }
        .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🖼️ รายงานการประมวลผลรูปภาพ</h1>
            <p>สร้างเมื่อ: ${new Date(report.summary.processingDate).toLocaleString('th-TH')}</p>
        </div>
        
        <div class="summary">
            <div class="summary-card">
                <h3>รูปภาพที่อัปโหลด</h3>
                <div class="value">${report.summary.totalUploaded}</div>
            </div>
            <div class="summary-card">
                <h3>รูปภาพที่เลือก</h3>
                <div class="value">${report.summary.totalSelected}</div>
            </div>
            <div class="summary-card">
                <h3>รูปภาพที่ประมวลผล</h3>
                <div class="value">${report.summary.totalProcessed}</div>
            </div>
            <div class="summary-card">
                <h3>การแก้ไขเฉพาะ</h3>
                <div class="value">${report.onlyEditCount}</div>
            </div>
        </div>
        
        <h2>📋 รายการรูปภาพที่ประมวลผล</h2>
        <div class="images-grid">
            ${report.images.map(img => `
                <div class="image-card">
                    <div class="header">
                        <strong>#${img.index} ${img.processedName}</strong>
                    </div>
                    <div class="content">
                        <p><strong>ไฟล์ต้นฉบับ:</strong> ${img.originalName}</p>
                        <p><strong>ขนาด:</strong> ${img.originalSize}</p>
                        <p><strong>เวลาประมวลผล:</strong> ${new Date(img.timestamp).toLocaleString('th-TH')}</p>
                        
                        <div class="settings">
                            <h4>การตั้งค่าที่ใช้:</h4>
                            <div class="settings-grid">
                                <div>ความสว่าง: ${img.settings.brightness || 0}</div>
                                <div>คอนทราสต์: ${img.settings.contrast || 0}</div>
                                <div>อุณหภูมิสี: ${img.settings.temperature || 6500}K</div>
                                <div>ฟิลเตอร์: ${FILTER_OPTIONS[img.settings.filter] || 'ไม่มี'}</div>
                                <div>การครอป: ${CROP_RATIOS[img.settings.cropRatio] || 'ต้นฉบับ'}</div>
                                <div>ตำแหน่งลายน้ำ: ${WATERMARK_POSITIONS[img.settings.watermarkPosition] || 'ไม่มี'}</div>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="footer">
            <p>สร้างโดยระบบปรับแต่งรูปภาพ • ${new Date().getFullYear()}</p>
        </div>
    </div>
</body>
</html>`;
    
    return htmlContent;
}

/**
 * ดาวน์โหลดรายงาน HTML
 */
function downloadHTMLReport() {
    if (processedImages.length === 0) {
        showAlert('ไม่มีข้อมูลการประมวลผลให้สร้างรายงาน', 'warning');
        return;
    }
    
    try {
        const htmlContent = generateHTMLReport();
        const blob = new Blob([htmlContent], { type: 'text/html' });
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const fileName = `processing_report_${timestamp}.html`;
        
        downloadFile(URL.createObjectURL(blob), fileName);
        
        showAlert('ดาวน์โหลดรายงาน HTML แล้ว', 'success');
    } catch (error) {
        console.error('Error generating HTML report:', error);
        showAlert('เกิดข้อผิดพลาดในการสร้างรายงาน HTML', 'error');
    }
}

/**
 * สร้างและดาวน์โหลดไฟล์ CSV สำหรับข้อมูลการประมวลผล
 */
function downloadCSVReport() {
    if (processedImages.length === 0) {
        showAlert('ไม่มีข้อมูลการประมวลผลให้สร้างรายงาน', 'warning');
        return;
    }
    
    try {
        // สร้าง CSV header
        const headers = [
            'ลำดับ',
            'ไฟล์ต้นฉบับ',
            'ไฟล์ที่ประมวลผล',
            'ขนาดต้นฉบับ',
            'ความสว่าง',
            'คอนทราสต์',
            'อุณหภูมิสี',
            'ฟิลเตอร์',
            'การครอป',
            'ตำแหน่งลายน้ำ',
            'ขนาดลายน้ำ',
            'ความโปร่งใสลายน้ำ',
            'เวลาประมวลผล'
        ];
        
        // สร้างข้อมูล CSV
        const csvData = [
            headers,
            ...processedImages.map((image, index) => [
                index + 1,
                image.original.name,
                image.fileName,
                `${image.original.width}x${image.original.height}`,
                image.settings?.brightness || 0,
                image.settings?.contrast || 0,
                image.settings?.temperature || 6500,
                FILTER_OPTIONS[image.settings?.filter] || 'ไม่มี',
                CROP_RATIOS[image.settings?.cropRatio] || 'ต้นฉบับ',
                WATERMARK_POSITIONS[image.settings?.watermarkPosition] || 'ไม่มี',
                image.settings?.watermarkSize || 0,
                image.settings?.watermarkOpacity || 0,
                new Date(image.timestamp).toLocaleString('th-TH')
            ])
        ];
        
        // แปลงเป็น CSV string
        const csvContent = csvData.map(row => 
            row.map(cell => `"${cell}"`).join(',')
        ).join('\n');
        
        // เพิ่ม BOM สำหรับ UTF-8
        const csvBlob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const fileName = `processing_report_${timestamp}.csv`;
        
        downloadFile(URL.createObjectURL(csvBlob), fileName);
        
        showAlert('ดาวน์โหลดรายงาน CSV แล้ว', 'success');
    } catch (error) {
        console.error('Error generating CSV report:', error);
        showAlert('เกิดข้อผิดพลาดในการสร้างรายงาน CSV', 'error');
    }
}

/**
 * เพิ่ม Event Listeners สำหรับการดาวน์โหลด
 */
function initDownloadHandlers() {
    // เพิ่ม event listeners สำหรับปุ่มดาวน์โหลดรายงานต่างๆ
    const downloadReportBtn = document.getElementById('download-report');
    if (downloadReportBtn) {
        downloadReportBtn.addEventListener('click', () => {
            // แสดง menu เลือกรูปแบบรายงาน
            const format = prompt('เลือกรูปแบบรายงาน:\n1. JSON\n2. HTML\n3. CSV\n\nพิมพ์ 1, 2, หรือ 3');
            
            switch (format) {
                case '1':
                    downloadProcessingReport();
                    break;
                case '2':
                    downloadHTMLReport();
                    break;
                case '3':
                    downloadCSVReport();
                    break;
                default:
                    if (format !== null) {
                        showAlert('กรุณาเลือกรูปแบบที่ถูกต้อง (1, 2, หรือ 3)', 'warning');
                    }
            }
        });
    }
}
