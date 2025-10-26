/**
 * Linux/Ubuntu Packaging Setup for Unified Desktop Messaging
 * This script configures everything needed for Linux packaging
 */

const fs = require('fs');
const path = require('path');

console.log('🐧 Setting up Linux/Ubuntu packaging for Unified Desktop Messaging...\n');

// Read current package.json
const packagePath = path.join(__dirname, 'package.json');
let packageData = {};

if (fs.existsSync(packagePath)) {
  packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  console.log('✅ Found existing package.json');
} else {
  console.log('📄 Creating new package.json...');
}

// Enhanced package.json with Linux build configuration
const updatedPackage = {
  ...packageData,
  name: "unified-desktop-messaging",
  productName: "Unified Desktop Messaging",
  version: "1.0.0",
  description: "Unified messaging platform for WhatsApp, Gmail, Outlook, Instagram, and Teams",
  main: "main.js",
  author: "Unified Desktop Messaging Team",
  license: "MIT",
  homepage: "https://github.com/unified-desktop-messaging/app",
  keywords: [
    "messaging",
    "email",
    "whatsapp",
    "outlook",
    "gmail",
    "teams",
    "instagram",
    "unified",
    "desktop"
  ],
  scripts: {
    ...packageData.scripts,
    "start": "electron .",
    "dev": "cross-env NODE_ENV=development electron .",
    "build": "electron-builder",
    "build:linux": "electron-builder --linux",
    "build:deb": "electron-builder --linux deb",
    "build:appimage": "electron-builder --linux AppImage",
    "build:snap": "electron-builder --linux snap",
    "build:all": "electron-builder --linux deb AppImage snap",
    "dist": "electron-builder --publish=never",
    "pack": "electron-builder --dir",
    "clean": "rimraf dist",
    "rebuild": "npm run clean && npm run build",
    "postinstall": "electron-builder install-app-deps"
  },
  dependencies: {
    ...packageData.dependencies
  },
  devDependencies: {
    ...packageData.devDependencies,
    "electron": "^27.0.0",
    "electron-builder": "^24.6.4",
    "cross-env": "^7.0.3",
    "rimraf": "^5.0.5"
  },
  build: {
    appId: "com.unifieddesktop.messaging",
    productName: "Unified Desktop Messaging",
    artifactName: "${productName}-${version}-${arch}.${ext}",
    copyright: "Copyright © 2025 Unified Desktop Messaging",
    directories: {
      output: "dist",
      buildResources: "build"
    },
    files: [
      "**/*",
      "!**/node_modules/*/{CHANGELOG.md,README.md,README,readme.md,readme}",
      "!**/node_modules/*/{test,__tests__,tests,powered-test,example,examples}",
      "!**/node_modules/*.d.ts",
      "!**/node_modules/.bin",
      "!**/*.{iml,o,hprof,orig,pyc,pyo,rbc,swp,csproj,sln,xproj}",
      "!.editorconfig",
      "!**/._*",
      "!**/{.DS_Store,.git,.hg,.svn,CVS,RCS,SCCS,.gitignore,.gitattributes}",
      "!**/{__pycache__,thumbs.db,.flowconfig,.idea,.vs,.nyc_output}",
      "!**/{appveyor.yml,.travis.yml,circle.yml}",
      "!**/{npm-debug.log,yarn.lock,.yarn-integrity,.yarn-metadata.json}",
      "!**/test-*",
      "!**/*test*",
      "!**/package-for-windows.js",
      "!**/package-for-linux.js",
      "!**/convert-icon.ps1",
      "!**/package-app.bat"
    ],
    linux: {
      target: [
        {
          target: "deb",
          arch: ["x64", "arm64"]
        },
        {
          target: "AppImage",
          arch: ["x64", "arm64"]
        },
        {
          target: "snap",
          arch: ["x64"]
        }
      ],
      icon: "icons/",
      category: "Network;InstantMessaging;Email",
      synopsis: "Unified messaging platform",
      description: "All-in-one desktop application for WhatsApp, Gmail, Outlook, Instagram, and Microsoft Teams",
      desktop: {
        Name: "Unified Desktop Messaging",
        GenericName: "Messaging Client",
        Comment: "Unified messaging platform for multiple services",
        Categories: "Network;InstantMessaging;Email;",
        Keywords: "messaging;email;whatsapp;outlook;gmail;teams;instagram;",
        StartupWMClass: "unified-desktop-messaging"
      },
      executableName: "unified-desktop-messaging",
      artifactName: "${productName}-${version}-${arch}.${ext}",
      maintainer: "Unified Desktop Messaging Team"
    },
    deb: {
      depends: [
        "gconf2",
        "gconf-service",
        "libnotify4",
        "libappindicator1",
        "libxtst6",
        "libnss3"
      ],
      priority: "optional",
      afterInstall: "build/linux/after-install.sh",
      afterRemove: "build/linux/after-remove.sh"
    },
    appImage: {
      license: "license.txt",
      artifactName: "${productName}-${version}-${arch}.${ext}"
    },
    snap: {
      confinement: "strict",
      grade: "stable",
      summary: "Unified messaging platform for multiple services",
      plugs: [
        "default",
        "camera",
        "audio-playback",
        "audio-record",
        "desktop",
        "desktop-legacy",
        "home",
        "network",
        "network-bind",
        "pulseaudio",
        "removable-media",
        "x11"
      ],
      environment: {
        DISABLE_WAYLAND: "1"
      }
    },
    extraResources: [
      {
        from: "icons/",
        to: "icons/",
        filter: ["*.png", "*.ico"]
      }
    ]
  }
};

// Write updated package.json
fs.writeFileSync(packagePath, JSON.stringify(updatedPackage, null, 2));
console.log('✅ Updated package.json with Linux build configuration');

// Create license file if it doesn't exist
const licensePath = path.join(__dirname, 'license.txt');
if (!fs.existsSync(licensePath)) {
  const licenseContent = `MIT License

Copyright (c) 2025 Unified Desktop Messaging

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
  
  fs.writeFileSync(licensePath, licenseContent);
  console.log('✅ Created license.txt');
}

// Create build/linux directory
const buildLinuxDir = path.join(__dirname, 'build', 'linux');
if (!fs.existsSync(buildLinuxDir)) {
  fs.mkdirSync(buildLinuxDir, { recursive: true });
  console.log('✅ Created build/linux directory');
}

// Create after-install script
const afterInstallScript = `#!/bin/bash

# Update icon cache
if command -v gtk-update-icon-cache > /dev/null 2>&1; then
    gtk-update-icon-cache -f -t /usr/share/icons/hicolor || true
fi

# Update desktop database
if command -v update-desktop-database > /dev/null 2>&1; then
    update-desktop-database /usr/share/applications || true
fi

echo "Unified Desktop Messaging installed successfully!"
`;

fs.writeFileSync(path.join(buildLinuxDir, 'after-install.sh'), afterInstallScript, { mode: 0o755 });
console.log('✅ Created after-install.sh script');

// Create after-remove script
const afterRemoveScript = `#!/bin/bash

# Update icon cache
if command -v gtk-update-icon-cache > /dev/null 2>&1; then
    gtk-update-icon-cache -f -t /usr/share/icons/hicolor || true
fi

# Update desktop database
if command -v update-desktop-database > /dev/null 2>&1; then
    update-desktop-database /usr/share/applications || true
fi

echo "Unified Desktop Messaging removed successfully!"
`;

fs.writeFileSync(path.join(buildLinuxDir, 'after-remove.sh'), afterRemoveScript, { mode: 0o755 });
console.log('✅ Created after-remove.sh script');

// Create .desktop file template
const desktopFile = `[Desktop Entry]
Name=Unified Desktop Messaging
Comment=Unified messaging platform for multiple services
GenericName=Messaging Client
Exec=unified-desktop-messaging %U
Icon=unified-desktop-messaging
Type=Application
StartupNotify=true
Categories=Network;InstantMessaging;Email;
MimeType=x-scheme-handler/unified-desktop-messaging;
Keywords=messaging;email;whatsapp;outlook;gmail;teams;instagram;
StartupWMClass=unified-desktop-messaging
`;

fs.writeFileSync(path.join(buildLinuxDir, 'unified-desktop-messaging.desktop'), desktopFile);
console.log('✅ Created .desktop file');

// Ensure PNG icons exist
const iconsDir = path.join(__dirname, 'icons');
const requiredSizes = [16, 32, 48, 64, 128, 256, 512];
const missingIcons = [];

for (const size of requiredSizes) {
  const iconPath = path.join(iconsDir, `app-icon-${size}x${size}.png`);
  if (!fs.existsSync(iconPath)) {
    missingIcons.push(`app-icon-${size}x${size}.png`);
  }
}

if (missingIcons.length > 0) {
  console.log('\n⚠️  Missing icon files (required for Linux):');
  missingIcons.forEach(icon => console.log(`   - icons/${icon}`));
  console.log('\n📝 You need to create these PNG icons from your app icon.');
  console.log('   You can use ImageMagick or an online converter.');
  console.log('   Example with ImageMagick:');
  console.log('   convert app-icon.png -resize 512x512 app-icon-512x512.png');
} else {
  console.log('✅ All required PNG icons found');
}

console.log('\n🎯 Next Steps:');
console.log('1. Make sure you have PNG icons in the icons/ folder');
console.log('2. Run: npm install');
console.log('3. Choose your build command:');
console.log('   - npm run build:deb       (Ubuntu/Debian .deb package)');
console.log('   - npm run build:appimage  (Universal Linux AppImage)');
console.log('   - npm run build:snap      (Ubuntu Snap package)');
console.log('   - npm run build:all       (All Linux formats)');
console.log('4. Find your packages in the dist/ folder');
console.log('\n📱 Expected Output:');
console.log('- Unified Desktop Messaging-1.0.0-amd64.deb (Debian package)');
console.log('- Unified Desktop Messaging-1.0.0-x86_64.AppImage (AppImage)');
console.log('- unified-desktop-messaging_1.0.0_amd64.snap (Snap package)');
console.log('\n💡 Installation on Ubuntu:');
console.log('   sudo dpkg -i "Unified Desktop Messaging-1.0.0-amd64.deb"');
console.log('   or just double-click the .deb file to install via Software Center');
