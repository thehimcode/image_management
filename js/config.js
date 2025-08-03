// ระบบปรับแต่งรูปภาพ - Configuration
// การตั้งค่าและค่าคงที่ต่างๆ

// Global Constants
const CONFIG = {
    MAX_FILES: 20,
    MAX_SIZE: 500 * 1024 * 1024, // 500MB
    AUTO_CLEAN_HOURS: 24, // ล้างข้อมูลอัตโนมัติหลัง 24 ชั่วโมง
    PROCESSING_DELAY: 100, // มิลลิวินาที ระหว่างการประมวลผลแต่ละภาพ
    DOWNLOAD_DELAY: 300, // มิลลิวินาที ระหว่างการดาวน์โหลดแต่ละไฟล์
    WATERMARK_PADDING: 10, // ระยะห่างลายน้ำจากขอบ
    MAX_OUTPUT_SIZE: 2048 // ขนาดสูงสุดของภาพที่ประมวลผล (px)
};

// Default Settings
const DEFAULT_GLOBAL_SETTINGS = {
    brightness: 0,
    contrast: 0,
    temperature: 6500, // เคลวิน (6500K เป็นค่ากลาง)
    filter: 'none',
    cropRatio: 'original',
    cropOffsetX: 0, // ตำแหน่งครอปแนวนอน
    cropOffsetY: 0, // ตำแหน่งครอปแนวตั้ง
    watermarkPosition: 'top-right',
    watermarkSize: 5,
    watermarkOpacity: 50
};

// Filter Options
const FILTER_OPTIONS = {
    'none': 'ไม่มีฟิลเตอร์',
    'grayscale': 'ขาวดำ',
    'sepia': 'โทนน้ำตาล',
    'vintage': 'วินเทจ',
    'blur': 'เบลอ',
    'sharpen': 'คมชัด'
};

// Crop Ratio Options
const CROP_RATIOS = {
    'original': 'ขนาดต้นฉบับ',
    '1:1': 'สี่เหลี่ยมจัตุรัส (1:1)',
    '4:3': 'แนวนอน (4:3)',
    '16:9': 'แนวนอนกว้าง (16:9)',
    '3:4': 'แนวตั้ง (3:4)',
    '9:16': 'แนวตั้งยาว (9:16)'
};

// Watermark Positions
const WATERMARK_POSITIONS = {
    'top-left': 'บนซ้าย',
    'top-center': 'บนกลาง',
    'top-right': 'บนขวา',
    'middle-left': 'กลางซ้าย',
    'middle-center': 'กลางกลาง',
    'middle-right': 'กลางขวา',
    'bottom-left': 'ล่างซ้าย',
    'bottom-center': 'ล่างกลาง',
    'bottom-right': 'ล่างขวา'
};

// Output Format Options
const OUTPUT_FORMATS = {
    'webp': { mime: 'image/webp', quality: 0.9 },
    'png': { mime: 'image/png', quality: 1.0 },
    'jpeg': { mime: 'image/jpeg', quality: 0.9 }
};

// Local Storage Keys
const STORAGE_KEYS = {
    UPLOADED_IMAGES: 'uploadedImages',
    PROCESSED_IMAGES: 'processedImages',
    SELECTED_IMAGES: 'selectedImages',
    ALL_SELECTED: 'allSelected',
    GLOBAL_SETTINGS: 'globalSettings',
    ONLY_EDIT_IMAGES: 'onlyEditImages',
    WATERMARK_IMAGE: 'watermarkImage',
    WATERMARK_FILENAME: 'watermarkFileName',
    LAST_SAVED: 'lastSaved'
};

// Error Messages
const ERROR_MESSAGES = {
    TOO_MANY_FILES: `กรุณาเลือกไม่เกิน ${CONFIG.MAX_FILES} ไฟล์`,
    FILE_TOO_LARGE: 'ขนาดไฟล์รวมต้องไม่เกิน 500MB',
    INVALID_FILE_TYPE: 'กรุณาเลือกไฟล์รูปภาพเท่านั้น',
    NO_IMAGES_SELECTED: 'กรุณาเลือกรูปภาพอย่างน้อย 1 รูป',
    NO_PROCESSED_IMAGES: 'ไม่มีรูปภาพที่ประมวลผลแล้ว',
    CONFIRM_CLEAR_RESULTS: 'คุณต้องการล้างผลลัพธ์ทั้งหมดใช่หรือไม่?',
    CONFIRM_CLEAR_ALL: 'คุณต้องการล้างข้อมูลทั้งหมดใช่หรือไม่?'
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CONFIG,
        DEFAULT_GLOBAL_SETTINGS,
        FILTER_OPTIONS,
        CROP_RATIOS,
        WATERMARK_POSITIONS,
        OUTPUT_FORMATS,
        STORAGE_KEYS,
        ERROR_MESSAGES
    };
}
