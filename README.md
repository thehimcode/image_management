# 🖼️ Modern Image Editor

แอปแก้ไขรูปภาพสุดโมเดิร์นที่เขียนด้วย Vanilla JavaScript

## ✨ ฟีเจอร์หลัก

- 📁 **อัปโหลดรูปภาพ** - Drag & Drop หรือเลือกไฟล์
- ✂️ **ครอปรูปภาพ** - อัตราส่วนต่างๆ (1:1, 4:3, 16:9, ต้นฉบับ)
- 🎨 **ฟิลเตอร์รูปภาพ** - ไม่มี, ขาวดำ, เซเปีย
- ⚡ **ปรับแสงและสี** - ความสว่าง, คอนทราสต์
- 💧 **ลายน้ำ** - 9 ตำแหน่ง, ปรับขนาด, ความโปร่งใส
- 💾 **ส่งออกไฟล์** - WebP, PNG, JPEG
- 📱 **Responsive Design** - ใช้งานได้ทุกอุปกรณ์

## 🚀 เริ่มใช้งาน

1. **Clone โปรเจค**
   ```bash
   git clone https://github.com/yourusername/modern-image-editor.git
   cd modern-image-editor
   ```

2. **เปิดในเบราว์เซอร์**
   ```bash
   # ใช้ Live Server หรือเปิดไฟล์ index.html โดยตรง
   open index.html
   ```

## 🏗️ โครงสร้างโปรเจค

```
modern-image-editor/
├── index.html                 # หน้าหลักของแอป
├── css/
│   └── styles.css            # CSS สไตล์
├── js/
│   ├── main.js               # ไฟล์หลักของแอป
│   └── modules/
│       ├── ImageUploader.js  # จัดการการอัปโหลดไฟล์
│       ├── ImageEditor.js    # จัดการการแก้ไขรูปภาพ
│       ├── ImageProcessor.js # ประมวลผลรูปภาพ
│       └── UIController.js   # จัดการ UI และ Event
└── README.md
```

## 🛠️ เทคโนโลยีที่ใช้

- **HTML5** - โครงสร้างหน้าเว็บ
- **CSS3** - การออกแบบและ Responsive
- **Vanilla JavaScript (ES6+)** - โลจิกของแอป
- **Canvas API** - การประมวลผลรูปภาพ
- **File API** - การจัดการไฟล์
- **CSS Grid & Flexbox** - Layout

## 📋 วิธีการใช้งาน

1. **อัปโหลดรูปภาพ** - ลากไฟล์หรือคลิกเพื่อเลือก
2. **แก้ไขรูปภาพ** - เลือกอัตราส่วนการครอป, ฟิลเตอร์, ปรับแสง
3. **เพิ่มลายน้ำ** (ถ้าต้องการ) - อัปโหลดลายน้ำและปรับตำแหน่ง
4. **ประมวลผล** - คลิกปุ่ม "ประมวลผลทั้งหมด"
5. **ดาวน์โหลด** - ดาวน์โหลดรูปภาพที่แก้ไขแล้ว

## 🎯 จุดเด่น

- ✅ **ไม่ต้องพึ่ง Framework** - ใช้ Vanilla JavaScript
- ✅ **Modular Architecture** - แยกความรับผิดชอบชัดเจน
- ✅ **Modern ES6+** - ใช้ Class, Module, Promise
- ✅ **Responsive Design** - ใช้งานได้ทุกหน้าจอ
- ✅ **Performance Optimized** - ประมวลผลรวดเร็ว
- ✅ **Clean Code** - อ่านง่าย บำรุงรักษาง่าย

## 🤝 การพัฒนา

### การติดตั้ง Development Environment

```bash
# ใช้ Live Server สำหรับ development
npm install -g live-server

# เริ่มต้น development server
live-server
```

### โครงสร้าง Module

แต่ละ Module มีหน้าที่ชัดเจน:

- **ImageUploader** - จัดการการอัปโหลดและ Drag & Drop
- **ImageEditor** - แสดงตัวอย่างและแก้ไขรูปภาพ
- **ImageProcessor** - ประมวลผลรูปภาพสำหรับส่งออก
- **UIController** - จัดการ UI และ Event Handling

## 📄 License

MIT License - ใช้งานได้ฟรี

## 👨‍💻 ผู้พัฒนา

สร้างด้วยความตั้งใจเพื่อเป็นแอปแก้ไขรูปภาพที่เรียบง่ายและมีประสิทธิภาพ

---

**🌟 หากชอบโปรเจคนี้ อย่าลืมกด Star ⭐**
