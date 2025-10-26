# Unified Messenger

A modern, secure, and performant desktop messaging application that unifies multiple communication platforms in one elegant interface.

## Features

- **Multi-Platform Support**: WhatsApp, Instagram, Gmail (multiple accounts), Outlook (multiple accounts), and Microsoft Teams
- **Franz-Style Integration**: Advanced Outlook/Office365 support using proven Franz authentication methods
- **Cache Management**: Comprehensive cache clearing and management tools with user-friendly interface
- **Force Reload**: Refresh webviews without clearing cache, perfect for troubleshooting
- **Fast Tab Switching**: Optimized webview management with preloading for instant switching
- **Session Persistence**: Maintains login sessions across app restarts
- **External Link Handling**: Hyperlinks open in your default system browser while keeping internal navigation in the app
- **Keyboard Shortcuts**: Quick navigation and control
- **Modern UI**: Clean, responsive design with dark theme
- **Security**: Sandboxed webviews with strict security policies and Franz-style Chrome flags
- **Performance**: Efficient memory usage and background preloading

## Installation

### Prerequisites
- Node.js 18+ and npm
- Windows 10+, macOS 10.15+, or Linux

### Setup
```bash
git clone https://github.com/unified-messenger/unified-messenger.git
cd unified-messenger
npm install
```

### Development
```bash
npm run start:dev
```

### Production
```bash
npm start
```

### Build
```bash
npm run build
```

## Usage

### Navigation
- **Click icons** in the sidebar to switch between platforms
- **Keyboard shortcuts**:
  - `Ctrl/Cmd + 1-9`: Switch to platform by number
  - `Ctrl/Cmd + R`: Reload current platform
  - `Ctrl/Cmd + Shift + D`: Show debug information (development only)

### Supported Platforms
1. **WhatsApp** - WhatsApp Web
2. **Instagram** - Instagram Direct Messages
3. **Gmail Personal** - Primary Gmail account
4. **CelerityFin** - Secondary Gmail account (work)
5. **Outlook Personal** - Personal Outlook account (Franz-style integration)
6. **Outlook Work** - Work Outlook account (Franz-style integration)
7. **Microsoft Teams** - Teams web client

*Note: Outlook integration uses Franz's proven authentication methods for reliable access to both personal and enterprise Microsoft accounts.*

### Cache Management
- **Menu → Tools → Cache Information**: View cache sizes and partition details
- **Menu → Tools → Clear Cache...**: Selective cache clearing (Outlook only or all services)
- **Menu → Tools → Open Cache Folder**: Direct access to cache directory
- **Menu → Tools → Force Reload All Services**: Refresh all webviews without clearing cache
- **Menu → Tools → Force Reload Outlook Only**: Refresh only Outlook services

### Troubleshooting
- **Outlook showing marketing pages**: Use "Clear Cache..." → "Clear Outlook Only"
- **Services not loading**: Use "Force Reload All Services" from Tools menu
- **Login issues**: Clear cache for specific services to reset authentication state
- **Performance issues**: Check cache sizes and clear if needed

## Architecture

### Main Process (`main.js`)
- Window management
- Security policies
- Menu creation
- Application lifecycle

### Renderer Process (`renderer.js`)
- Webview management
- UI interactions
- Background preloading
- Performance optimization

### Preload Script (`preload.js`)
- Secure API bridge
- Context isolation
- Environment detection

## Security Features

- **Context Isolation**: Secure separation between main and renderer processes
- **Domain Restrictions**: Only allowed domains can be navigated to (expanded for Microsoft services)
- **External Link Handling**: Safe opening of external links in system browser
- **No Node Integration**: Renderer process runs in sandboxed environment
- **CSP Headers**: Content Security Policy enforcement
- **Webview Sandboxing**: Each platform runs in isolated webview
- **Franz-Style Chrome Flags**: Proven Chrome command line switches for optimal Microsoft service compatibility

## Performance Optimizations

- **Lazy Loading**: Webviews load only when needed
- **Background Preloading**: Adjacent apps preload in background
- **Memory Management**: Efficient webview lifecycle management
- **Fast Switching**: Hide/show instead of reload for instant switching

## Configuration

### Environment Variables
- `NODE_ENV=development`: Enable development features and logging

### Customization
Edit `MESSENGER_CONFIG` in `renderer.js` to:
- Add/remove platforms
- Modify preload behavior
- Adjust performance settings

## Development

### Code Structure
```
unified-messenger/
├── main.js              # Main process
├── preload.js           # Preload script
├── renderer.js          # Renderer process
├── index.html           # Main UI
├── styles.css           # Styles
├── package.json         # Dependencies
├── icons/               # Application icons
└── README.md           # Documentation
```

### Development Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Electron DevTools**: Debugging

### Scripts
- `npm run lint`: Run ESLint
- `npm run format`: Format code with Prettier
- `npm run clean`: Clean build artifacts

## Troubleshooting

### Common Issues

1. **Webview not loading**
   - Check internet connection
   - Verify domain in allowed list
   - Clear application cache

2. **Performance issues**
   - Reduce number of preloaded apps
   - Increase preload delays
   - Monitor memory usage

3. **Security warnings**
   - Ensure all domains are whitelisted
   - Check CSP headers
   - Verify context isolation

4. **Outlook/Office365 "Browser not secure" errors**
   - The app uses Franz-style authentication fixes
   - Ensure Chrome flags are properly applied
   - Check user agent is set to Chrome 91.0.4472.124 for Microsoft services
   - See `FRANZ_OUTLOOK_INTEGRATION.md` for technical details

### Debug Mode
Enable debug logging by setting `NODE_ENV=development`:
```bash
NODE_ENV=development npm start
```

## Franz-Style Integration

This app implements proven authentication methods from Franz for reliable Outlook/Office365 access:

- **Chrome 91 User Agent**: Uses stable Chrome version trusted by Microsoft
- **Dynamic User Agent Switching**: Different agents for auth vs interface pages  
- **Chrome Command Line Flags**: Disables features that interfere with Microsoft auth
- **Comprehensive Domain Allowlist**: Covers all Microsoft authentication endpoints

For technical details, see `FRANZ_OUTLOOK_INTEGRATION.md`.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Code Style
- Use ES6+ features
- Follow existing patterns
- Add JSDoc comments
- Maintain security best practices

## License

MIT License - see LICENSE file for details.

## Support

- **Issues**: [GitHub Issues](https://github.com/unified-messenger/unified-messenger/issues)
- **Documentation**: [Wiki](https://github.com/unified-messenger/unified-messenger/wiki)
- **Community**: [Discussions](https://github.com/unified-messenger/unified-messenger/discussions)

## Changelog

### v2.0.0
- Complete codebase refactor
- Improved security and performance
- Cleaner architecture
- Better error handling
- Enhanced documentation

### v1.0.0
- Initial release
- Basic multi-platform support
- Webview management
- Keyboard shortcuts

- `Ctrl/Cmd + 1-9` - Switch to app (1=WhatsApp, 2=Instagram, 3=Gmail Personal, etc.)
- `Ctrl/Cmd + R` - Reload current app
- `Ctrl/Cmd + Q` - Quit application
- `F11` - Toggle fullscreen
- `Ctrl/Cmd + Shift + I` - Open Developer Tools

## 🎨 Customization

### Adding New Apps

1. **Add a new icon in the sidebar** (in `index.html`):
   ```html
   <div class="app-icon" data-url="https://your-app.com" data-name="Your App">
     <div class="icon-text">🆕</div>
     <div class="tooltip">Your App</div>
   </div>
   ```

2. **Add real icons** (optional):
   - Place PNG icons in the `icons/` folder
   - Update the HTML to use `<img src="icons/your-app.png">`

### Styling

- Modify `index.html` styles to change colors, layout, or animations
- The app uses CSS custom properties for easy theming

## 🛠️ Development

### Project Structure

```
unified-messenger/
├── main.js          # Electron main process
├── renderer.js      # UI logic and app switching
├── preload.js       # Security context bridge
├── index.html       # Main UI
├── package.json     # Dependencies and scripts
└── icons/          # App icons (optional)
```

### Building for Distribution

To package the app for distribution:

1. **Install electron-builder**:
   ```bash
   npm install --save-dev electron-builder
   ```

2. **Add build scripts to package.json**:
   ```json
   "scripts": {
     "build": "electron-builder",
     "dist": "electron-builder --publish=never"
   }
   ```

3. **Build the app**:
   ```bash
   npm run dist
   ```

## 🔧 Configuration

### Auto-Launch on Startup

To make the app start automatically when your computer boots:

1. **Add to main.js**:
   ```javascript
   app.setLoginItemSettings({
     openAtLogin: true
   });
   ```

### Window Settings

Customize the window in `main.js`:
- `width`/`height` - Initial size
- `minWidth`/`minHeight` - Minimum size
- `frame: false` - Frameless window
- `alwaysOnTop: true` - Keep on top

## 🔒 Security

- Web content runs in isolated contexts
- Node.js integration disabled in webviews
- Context isolation enabled
- Secure preload script implementation

## 🐛 Troubleshooting

### Common Issues

1. **App won't start**: Check that Node.js and npm are installed
2. **Blank screen**: Check the console for errors (Ctrl+Shift+I)
3. **Login issues**: Some services may require specific user agents
4. **Performance**: Close unused apps or restart the application

### Debug Mode

Run with debug information:
```bash
npm start -- --debug
```

## 📝 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest new features
- Submit pull requests
- Improve documentation

## 📞 Support

Having issues? Check the troubleshooting section or open an issue on GitHub.

---

Made with ❤️ for unified messaging
