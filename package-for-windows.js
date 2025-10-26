/**
 * Windows Packaging Setup for Unified Desktop Messaging
 * This script configures everything needed for Windows packaging
 */

const fs = require('fs');
const path = require('path');

console.log('📦 Setting up Windows packaging for Unified Desktop Messaging...\n');

// Read current package.json
const packagePath = path.join(__dirname, 'package.json');
let packageData = {};

if (fs.existsSync(packagePath)) {
  packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  console.log('✅ Found existing package.json');
} else {
  console.log('📄 Creating new package.json...');
}

// Enhanced package.json with complete build configuration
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
    "build:win": "electron-builder --win",
    "build:win32": "electron-builder --win --ia32",
    "build:win64": "electron-builder --win --x64", 
    "build:portable": "electron-builder --win portable",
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
      "!**/convert-icon.ps1",
      "!**/package-app.bat"
    ],
    win: {
      target: [
        {
          target: "nsis",
          arch: ["x64", "ia32"]
        },
        {
          target: "portable", 
          arch: ["x64"]
        }
      ],
      icon: "icons/app-icon.ico",
      publisherName: "Unified Desktop Messaging",
      requestedExecutionLevel: "asInvoker",
      verifyUpdateCodeSignature: false,
      artifactName: "${productName}-Setup-${version}.${ext}"
    },
    nsis: {
      oneClick: false,
      allowToChangeInstallationDirectory: true,
      allowElevation: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      menuCategory: "Communication",
      shortcutName: "Unified Desktop Messaging",
      displayLanguageSelector: false,
      installerLanguages: ["en_US"],
      language: "1033",
      uninstallDisplayName: "Unified Desktop Messaging",
      license: "license.txt",
      installerIcon: "icons/app-icon.ico",
      uninstallerIcon: "icons/app-icon.ico", 
      installerHeaderIcon: "icons/app-icon.ico",
      deleteAppDataOnUninstall: false,
      runAfterFinish: true,
      guid: "12345678-1234-1234-1234-123456789012"
    },
    portable: {
      artifactName: "Unified-Desktop-Messaging-Portable-${version}.${ext}",
      requestExecutionLevel: "user"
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
console.log('✅ Updated package.json with comprehensive build configuration');

// Create license file
const licensePath = path.join(__dirname, 'license.txt');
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

// Create build directory
const buildDir = path.join(__dirname, 'build');
if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir);
  console.log('✅ Created build directory');
}

console.log('\n🎯 Next Steps:');
console.log('1. Your icon will be converted and placed in icons/app-icon.ico');
console.log('2. Run: npm install');
console.log('3. Run: npm run build:win');
console.log('4. Find your installer in the dist/ folder');
console.log('\n📱 Expected Output:');
console.log('- Unified Desktop Messaging Setup 1.0.0.exe (Full installer)');
console.log('- Unified-Desktop-Messaging-Portable-1.0.0.exe (Portable version)');
