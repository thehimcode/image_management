# 🖼️ Modern Image Editor

Modern, simple and powerful image processing tool built with vanilla JavaScript and modern web standards.

## ✨ Features

- **📤 Multiple Image Upload**: Support for drag & drop and file selection
- **✂️ Smart Cropping**: Various aspect ratios (1:1, 4:3, 16:9, 3:4)
- **🎨 Image Filters**: Grayscale, Sepia, and more
- **🔧 Real-time Adjustments**: Brightness and contrast controls
- **💾 Multiple Formats**: Export to WebP, PNG, or JPEG
- **📱 Responsive Design**: Works perfectly on mobile and desktop
- **🚀 Batch Processing**: Process multiple images at once

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Image Processing**: Canvas API
- **Design**: CSS Grid, Flexbox, CSS Variables
- **No Dependencies**: Pure web standards, no external libraries

## 🎯 Quick Start

1. Clone the repository:
```bash
git clone https://github.com/yourusername/modern-image-editor.git
cd modern-image-editor
```

2. Open in your browser:
```bash
# Simple HTTP server
python -m http.server 8000
# or
npx serve .
```

3. Navigate to `http://localhost:8000`

## 📖 How to Use

1. **Upload Images**: Drag & drop or click to select image files
2. **Adjust Settings**: Choose crop ratio, filters, and adjustments
3. **Preview**: See real-time preview of your changes
4. **Process**: Click "ประมวลผลทั้งหมด" to generate all images
5. **Download**: Download individual images or all at once

## 🎨 Features in Detail

### Crop Ratios
- **Original**: Keep original dimensions
- **1:1**: Perfect square (Instagram posts)
- **4:3**: Standard photo ratio
- **16:9**: Widescreen/YouTube format
- **3:4**: Portrait orientation

### Filters
- **Normal**: No filter applied
- **Grayscale**: Black and white conversion
- **Sepia**: Vintage warm tone

### Adjustments
- **Brightness**: -50 to +50 range
- **Contrast**: -50 to +50 range

### Export Formats
- **WebP**: Modern format, excellent compression
- **PNG**: Lossless, supports transparency
- **JPEG**: Universal compatibility

## 🏗️ Architecture

```
├── index.html          # Main HTML file with embedded CSS
├── app.js             # Main JavaScript application
└── README.md          # Documentation
```

### Key Components

1. **ImageEditor Class**: Main application controller
2. **File Handling**: Drag & drop and file input processing
3. **Canvas Processing**: Real-time image manipulation
4. **UI Controls**: Dynamic button states and slider controls
5. **Batch Processing**: Multiple image processing pipeline

## 🔧 Development

### Code Structure

```javascript
class ImageEditor {
    constructor()        // Initialize application
    init()              // Setup elements and events
    handleFiles()       // Process uploaded files
    updatePreview()     // Real-time canvas updates
    processImages()     // Batch processing
}
```

### Adding New Features

1. **New Filter**: Add case in `getFilterString()` method
2. **New Crop Ratio**: Add button with `data-crop` attribute
3. **New Export Format**: Add case in `getFormatSettings()` method

## 🚀 Performance

- **Lazy Loading**: Images processed only when needed
- **Memory Efficient**: Canvas reuse and proper cleanup
- **Responsive**: Automatic image scaling for preview
- **Fast Processing**: Optimized canvas operations

## 🌐 Browser Support

- ✅ Chrome 60+
- ✅ Firefox 55+
- ✅ Safari 11+
- ✅ Edge 79+

## 📱 Mobile Support

- Touch-friendly interface
- Responsive grid layout
- Mobile-optimized file picker
- Gesture support for navigation

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Modern CSS gradients and animations
- Canvas API for image processing
- Web standards for accessibility

---

Made with ❤️ for modern web development
