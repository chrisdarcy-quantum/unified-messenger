#!/bin/bash

echo "🐧 Unified Desktop Messaging - Linux Packager"
echo "=============================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "Please install Node.js first: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js $(node --version) detected"
echo ""

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed!"
    exit 1
fi

echo "✅ npm $(npm --version) detected"
echo ""

# Run the packaging setup
echo "📦 Configuring Linux packaging..."
node package-for-linux.js

if [ $? -ne 0 ]; then
    echo "❌ Configuration failed!"
    exit 1
fi

echo ""
echo "✅ Configuration complete!"
echo ""

# Ask user what to build
echo "What would you like to build?"
echo "1) .deb package (Ubuntu/Debian)"
echo "2) AppImage (Universal Linux)"
echo "3) Snap package"
echo "4) All formats"
echo "5) Just install dependencies and exit"
echo ""
read -p "Enter your choice (1-5): " choice

case $choice in
    1)
        echo ""
        echo "📦 Building .deb package..."
        npm install && npm run build:deb
        ;;
    2)
        echo ""
        echo "📦 Building AppImage..."
        npm install && npm run build:appimage
        ;;
    3)
        echo ""
        echo "📦 Building Snap package..."
        npm install && npm run build:snap
        ;;
    4)
        echo ""
        echo "📦 Building all formats..."
        npm install && npm run build:all
        ;;
    5)
        echo ""
        echo "📦 Installing dependencies..."
        npm install
        echo ""
        echo "✅ Dependencies installed!"
        echo "You can now run:"
        echo "  npm run build:deb       - Build .deb package"
        echo "  npm run build:appimage  - Build AppImage"
        echo "  npm run build:snap      - Build Snap"
        echo "  npm run build:all       - Build all formats"
        ;;
    *)
        echo "❌ Invalid choice!"
        exit 1
        ;;
esac

if [ $? -eq 0 ] && [ $choice -ne 5 ]; then
    echo ""
    echo "✅ Build complete!"
    echo ""
    echo "📁 Your packages are in the dist/ folder:"
    ls -lh dist/ 2>/dev/null | grep -E "\.(deb|AppImage|snap)$" || echo "No packages found"
    echo ""
    echo "💡 To install the .deb package:"
    echo "   sudo dpkg -i dist/*.deb"
fi
