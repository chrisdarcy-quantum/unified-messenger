const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const CacheManager = require('./cache-manager');

/**
 * Unified Messenger - Main Process
 * Clean and secure Electron application
 * @version 2.0.0
 */
class UnifiedMessengerApp {
  constructor() {
    this.mainWindow = null;
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.cacheManager = new CacheManager();
    this.allowedDomains = [
      'web.whatsapp.com',
      'instagram.com',
      'mail.google.com',
      'accounts.google.com',
      'outlook.live.com',
      'outlook.office.com',
      'outlook.office365.com',
      'login.microsoftonline.com',
      'login.live.com',
      'account.live.com',
      'login.windows.net',
      'teams.microsoft.com',
      // Additional Microsoft domains for complete Outlook integration
      'office.com',
      'office365.com',
      'microsoftonline.com',
      'live.com',
      'hotmail.com',
      'msn.com',
      'graph.microsoft.com',
      'graph.windows.net',
      // Additional Microsoft static and auth domains
      'res.public.onecdn.static.microsoft',
      'logincdn.msauth.net',
      'secure.aadcdn.microsoftonline-p.com',
      'aadcdn.msauth.net',
      'aadcdn.msftauth.net'
    ];
    
    // Franz's Chrome command line switches for Gmail compatibility
    this.setupChromeFlags();
  }
  
  /**
   * Setup Chrome flags for better Gmail/Outlook compatibility (Franz approach)
   */
  setupChromeFlags() {
    // Franz's Chrome flags for better webview compatibility
    app.commandLine.appendSwitch('disable-features', 'CrossOriginOpenerPolicy');
    app.commandLine.appendSwitch('disable-site-isolation-trials');
    app.commandLine.appendSwitch('disable-web-security'); // For specific webviews
    app.commandLine.appendSwitch('disable-features', 'VizDisplayCompositor');
    app.commandLine.appendSwitch('disable-background-timer-throttling');
    app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
    app.commandLine.appendSwitch('disable-renderer-backgrounding');
  }

  /**
   * Create the main application window
   */
  createWindow() {
    this.mainWindow = new BrowserWindow({
      width: 1400,
      height: 900,
      minWidth: 1000,
      minHeight: 700,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
        webviewTag: true,
        webSecurity: true, // Enable web security for the main window
        enableRemoteModule: false,
        experimentalFeatures: true,
        allowRunningInsecureContent: false // Only allow for specific webviews
      },
      titleBarStyle: 'default',
      show: false,
      backgroundColor: '#1a1a1a',
      icon: path.join(__dirname, 'icons', 'app-icon.ico')
    });

    // Load the application
    this.mainWindow.loadFile('index.html');

    // Show window when ready to prevent visual flash
    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow.show();
      
      if (this.isDevelopment) {
        this.mainWindow.webContents.openDevTools();
      }
    });

    // Create application menu
    this.createApplicationMenu();

    // Handle window events
    this.setupWindowEventHandlers();
  }

  /**
   * Setup window event handlers
   */
  setupWindowEventHandlers() {
    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    // Handle window minimize/maximize
    this.mainWindow.on('minimize', () => {
      if (process.platform === 'darwin') {
        this.mainWindow.hide();
      }
    });
  }

  /**
   * Create application menu
   */
  createApplicationMenu() {
    const template = [
      {
        label: 'File',
        submenu: [
          {
            label: 'Quit',
            accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
            click: () => app.quit()
          }
        ]
      },
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Tools',
        submenu: [
          {
            label: 'Cache Information',
            click: () => this.cacheManager.showCacheInfoDialog(this.mainWindow)
          },
          {
            label: 'Clear Cache...',
            click: () => this.cacheManager.showClearCacheDialog(this.mainWindow)
          },
          {
            label: 'Open Cache Folder',
            click: () => this.cacheManager.openCacheDirectory()
          },
          { type: 'separator' },
          {
            label: 'Force Reload All Services',
            click: () => {
              this.mainWindow.webContents.send('force-reload-all-services');
            }
          },
          {
            label: 'Force Reload Outlook Only',
            click: () => {
              this.mainWindow.webContents.send('force-reload-outlook');
            }
          }
        ]
      },
      {
        label: 'Window',
        submenu: [
          { role: 'minimize' },
          { role: 'close' }
        ]
      }
    ];

    // Add macOS specific menu items
    if (process.platform === 'darwin') {
      template.unshift({
        label: app.getName(),
        submenu: [
          { role: 'about' },
          { type: 'separator' },
          { role: 'services' },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' }
        ]
      });
    }

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  /**
   * Setup application event handlers
   */
  setupAppEventHandlers() {
    app.whenReady().then(() => {
      this.createWindow();

      // macOS: Re-create window when dock icon is clicked
      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          this.createWindow();
        }
      });
    });

    // Quit when all windows are closed
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // Security handlers
    this.setupSecurityHandlers();
  }

  /**
   * Setup security event handlers
   */
  setupSecurityHandlers() {
    app.on('web-contents-created', (event, contents) => {
      // Handle webview creation
      contents.on('did-create-window', (window, details) => {
        // Allow popups for email services
        if (this.isEmailService(details.url)) {
          console.log('Allowing popup for email service:', details.url);
          return;
        }
      });

      // Prevent new window creation for non-email services
      contents.on('new-window', (event, url) => {
        if (!this.isAllowedDomain(url)) {
          event.preventDefault();
          console.warn('Blocked new window creation:', url);
        }
      });

      // Control navigation - handle external links
      contents.on('will-navigate', (event, url) => {
        if (!this.isAllowedDomain(url)) {
          event.preventDefault();
          
          // Check if it's an external link that should be opened in system browser
          if (this.isExternalLink(url)) {
            console.log('Opening external link in system browser:', url);
            shell.openExternal(url);
          } else {
            console.warn('Blocked navigation to:', url);
          }
        }
      });

      // Handle window.open calls - open external links in system browser
      contents.setWindowOpenHandler(({ url }) => {
        if (this.isEmailService(url)) {
          return { action: 'allow' };
        }
        
        if (!this.isAllowedDomain(url)) {
          // Check if it's an external link that should be opened in system browser
          if (this.isExternalLink(url)) {
            console.log('Opening external link in system browser:', url);
            shell.openExternal(url);
          } else {
            console.warn('Blocked window.open to:', url);
          }
          return { action: 'deny' };
        }
        return { action: 'allow' };
      });

      // Handle permission requests
      contents.on('permission-request', (event, permissionType, callback) => {
        // Allow common permissions for email services
        if (['notifications', 'clipboard-read', 'clipboard-write', 'camera', 'microphone'].includes(permissionType)) {
          callback(true);
        } else {
          callback(false);
        }
      });
    });
  }

  /**
   * Check if URL is an email service
   */
  isEmailService(url) {
    try {
      const urlDomain = new URL(url).hostname;
      const emailDomains = [
        'mail.google.com',
        'accounts.google.com',
        'outlook.live.com',
        'outlook.office.com',
        'outlook.office365.com',
        'login.microsoftonline.com'
      ];
      
      return emailDomains.some(domain => 
        urlDomain === domain || urlDomain.endsWith(`.${domain}`)
      );
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if URL is a Microsoft/Outlook authentication page
   */
  isOutlookAuthPage(url) {
    try {
      const urlObj = new URL(url);
      const authDomains = [
        'login.microsoftonline.com',
        'login.live.com',
        'account.live.com',
        'login.windows.net'
      ];
      
      return authDomains.some(domain => 
        urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`)
      );
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if URL is an external link that should be opened in system browser
   */
  isExternalLink(url) {
    try {
      const urlObj = new URL(url);
      const protocol = urlObj.protocol;
      
      // Only handle http/https links
      if (!['http:', 'https:'].includes(protocol)) {
        return false;
      }
      
      // Don't open allowed domains in external browser
      if (this.isAllowedDomain(url)) {
        return false;
      }
      
      // Common external link patterns
      const externalDomains = [
        'github.com',
        'stackoverflow.com',
        'youtube.com',
        'twitter.com',
        'x.com',
        'facebook.com',
        'linkedin.com',
        'reddit.com',
        'medium.com',
        'docs.google.com',
        'drive.google.com',
        'onedrive.live.com',
        'dropbox.com',
        'zoom.us',
        'meet.google.com',
        'calendly.com',
        'slack.com',
        'discord.com',
        'notion.so',
        'trello.com',
        'asana.com',
        'figma.com',
        'canva.com'
      ];
      
      const urlDomain = urlObj.hostname;
      
      // Check if it's a commonly external domain
      const isCommonExternal = externalDomains.some(domain => 
        urlDomain === domain || urlDomain.endsWith(`.${domain}`)
      );
      
      if (isCommonExternal) {
        return true;
      }
      
      // If it's not an allowed domain and has a different hostname, treat as external
      // This catches most legitimate external links
      return !this.isAllowedDomain(url);
      
    } catch (error) {
      console.warn('Invalid URL for external link check:', url);
      return false;
    }
  }

  /**
   * Check if domain is allowed
   */
  isAllowedDomain(url) {
    try {
      const urlDomain = new URL(url).hostname;
      return this.allowedDomains.some(domain => 
        urlDomain === domain || urlDomain.endsWith(`.${domain}`)
      );
    } catch (error) {
      console.warn('Invalid URL:', url);
      return false;
    }
  }

  /**
   * Initialize the application
   */
  init() {
    this.setupAppEventHandlers();
    
    // Enable live reload in development
    if (this.isDevelopment) {
      try {
        require('electron-reload')(__dirname, {
          electron: path.join(__dirname, '..', 'node_modules', '.bin', 'electron'),
          hardResetMethod: 'exit'
        });
      } catch (error) {
        console.log('Electron reload not available');
      }
    }
  }
}

// Initialize and start the application
const messengerApp = new UnifiedMessengerApp();
messengerApp.init();
