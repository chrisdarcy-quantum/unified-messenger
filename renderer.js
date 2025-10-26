/**
 * Unified Messenger - Renderer Process
 * Clean, maintainable, and bug-free implementation
 * @version 2.0.0
 */

'use strict';

// Configuration constants
const MESSENGER_CONFIG = {
  APPS: [
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      url: 'https://web.whatsapp.com',
      partition: 'persist:whatsapp',
      icon: 'whatsapp'
    },
    {
      id: 'instagram',
      name: 'Instagram',
      url: 'https://www.instagram.com/direct/inbox/',
      partition: 'persist:instagram',
      icon: 'instagram'
    },
    {
      id: 'gmail-personal',
      name: 'Gmail Personal',
      url: 'https://mail.google.com',
      partition: 'persist:gmail-personal',
      icon: 'gmail'
    },
    {
      id: 'gmail-work',
      name: 'Gmail Work',
      url: 'https://mail.google.com/mail/u/1/',
      partition: 'persist:gmail-work',
      icon: 'gmail'
    },
    {
      id: 'gmail-business',
      name: 'Gmail Business',
      url: 'https://mail.google.com/mail/u/2/',
      partition: 'persist:gmail-business',
      icon: 'gmail'
    },
    {
      id: 'outlook-personal',
      name: 'Imperial College',
      url: 'https://outlook.office.com/owa/',
      partition: 'persist:outlook-personal',
      icon: 'outlook'
    },
    {
      id: 'outlook-work',
      name: 'Outlook Work',
      url: 'https://outlook.office.com/owa/',
      partition: 'persist:outlook-work',
      icon: 'outlook'
    },
    {
      id: 'teams',
      name: 'Microsoft Teams',
      url: 'https://teams.microsoft.com',
      partition: 'persist:teams',
      icon: 'teams'
    }
  ],
  
  PRELOAD_ORDER: ['whatsapp','instagram', 'outlook-personal', 'outlook-work', 'gmail-personal', 'gmail-work', 'teams'],
  PRELOAD_DELAY: 1000, // Reduced from 2000ms for faster startup
  PRELOAD_INTERVAL: 800, // Reduced from 1000ms for faster preloading
  STATS_INTERVAL: 30000,
  IS_DEVELOPMENT: window.electronAPI?.isDevelopment || false
};

/**
 * Utility logging class
 */
class Logger {
  static log(message, ...args) {
    if (MESSENGER_CONFIG.IS_DEVELOPMENT) {
      console.log(`[UnifiedMessenger] ${message}`, ...args);
    }
  }

  static warn(message, ...args) {
    console.warn(`[UnifiedMessenger] ${message}`, ...args);
  }

  static error(message, ...args) {
    console.error(`[UnifiedMessenger] ${message}`, ...args);
  }
}

/**
 * Manages webview lifecycle and switching
 */
class WebviewManager {
  constructor() {
    this.webviews = new Map();
    this.loadedApps = new Set();
    this.container = this.getContainer();
    this.currentApp = null;
    this.gmailHackApplied = new Map(); // Track when Gmail hack was last applied
    
    this.init();
  }

  init() {
    if (!this.container) {
      throw new Error('Webview container not found');
    }
    
    this.createWebviews();
    this.setInitialApp();
  }

  getContainer() {
    const container = document.getElementById('webview-container');
    if (!container) {
      Logger.error('Webview container element not found');
      return null;
    }
    return container;
  }

  createWebviews() {
    MESSENGER_CONFIG.APPS.forEach(app => {
      const webview = this.createWebview(app);
      this.webviews.set(app.id, webview);
    });
    
    Logger.log(`Created ${this.webviews.size} webviews`);
  }

  createWebview(app) {
    const webview = document.createElement('webview');
    webview.id = `webview-${app.id}`;
    webview.className = 'hidden';
    webview.setAttribute('allowpopups', '');
    webview.setAttribute('partition', app.partition);
    
    // Set user agent for better compatibility (Franz approach)
    const userAgent = this.getUserAgent(app);
    if (userAgent) {
      webview.setAttribute('useragent', userAgent);
    }
    
    // Configure webview based on service type
    if (app.id.includes('gmail') || app.id.includes('outlook')) {
      // Franz-style webview configuration for email services
      webview.setAttribute('webpreferences', 'webSecurity=false,nodeIntegration=false,contextIsolation=false');
      webview.setAttribute('allowrunninginsecurecontent', 'true');
    } else {
      // Standard secure configuration for other services (WhatsApp, Instagram, Teams)
      webview.setAttribute('webpreferences', 'webSecurity=true,nodeIntegration=false,contextIsolation=true');
    }
    
    this.setupWebviewListeners(webview, app);
    this.container.appendChild(webview);
    
    return webview;
  }

  getUserAgent(app) {
    // Franz's proven strategy: different user agents for different scenarios
    // Use platform information from electronAPI if available, otherwise default to Windows
    const platform = window.electronAPI?.platform || 'win32';
    const platformString = platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 
                          platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : 
                          'X11; Ubuntu; Linux x86_64';
    
    // Standard Chrome user agent for all services
    const standardUserAgent = `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`;
    
    if (app.id.includes('gmail')) {
      // Franz strategy: Use user agent WITHOUT Chrome version for Gmail (initial load)
      return `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari/537.36`;
    }
    
    if (app.id.includes('outlook')) {
      // Franz strategy: Use stable Chrome version for better Outlook compatibility
      return `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36`;
    }
    
    // Return standard Chrome user agent for all other services (WhatsApp, Instagram, Teams)
    return standardUserAgent;
  }

  setupWebviewListeners(webview, app) {
    webview.addEventListener('dom-ready', () => {
      this.loadedApps.add(app.id);
      Logger.log(`${app.name} loaded successfully`);
      
      // Reset retry count on successful load
      if (webview.retryCount) {
        delete webview.retryCount;
      }
      
      // Inject fixes ONLY for Gmail and Outlook
      if (app.id.includes('gmail') || app.id.includes('outlook')) {
        this.injectEmailServiceFixes(webview, app);
      }
    });

    webview.addEventListener('did-fail-load', (event) => {
      Logger.warn(`Failed to load ${app.name}:`, event.errorDescription);
      
      // Enhanced retry logic for Outlook services
      if (app.id.includes('outlook') && event.errorCode !== -3) { // -3 is ABORTED
        const retryCount = webview.retryCount || 0;
        const maxRetries = 3;
        
        if (retryCount < maxRetries) {
          webview.retryCount = retryCount + 1;
          const delay = Math.min(5000 * retryCount, 15000); // Progressive delay: 5s, 10s, 15s
          
          Logger.log(`Retrying ${app.name} (attempt ${retryCount + 1}/${maxRetries}) in ${delay/1000} seconds...`);
          setTimeout(() => {
            if (webview.src) {
              webview.reload();
            }
          }, delay);
        } else {
          Logger.error(`${app.name} failed to load after ${maxRetries} attempts`);
        }
      } else {
        // For all other services, just log the error
        Logger.error(`${app.name} failed to load: ${event.errorDescription}`);
      }
    });

    webview.addEventListener('did-start-loading', () => {
      const timestamp = Date.now();
      webview.loadStartTime = timestamp;
      Logger.log(`${app.name} started loading at ${new Date(timestamp).toLocaleTimeString()}`);
    });

    webview.addEventListener('did-finish-load', () => {
      const loadTime = webview.loadStartTime ? Date.now() - webview.loadStartTime : 0;
      Logger.log(`${app.name} finished loading in ${loadTime}ms`);
      
      // Additional setup for email services after load
      if (app.id.includes('gmail') || app.id.includes('outlook')) {
        setTimeout(() => {
          this.setupEmailServiceHeaders(webview, app);
        }, 1000);
      }
    });

    // Handle certificate errors ONLY for email services
    webview.addEventListener('certificate-error', (event) => {
      if (app.id.includes('gmail') || app.id.includes('outlook')) {
        Logger.warn(`Certificate error for ${app.name}:`, event.error);
        // Accept certificate errors for email services
        event.preventDefault();
      }
    });

    // Handle permission requests
    webview.addEventListener('permission-request', (event) => {
      Logger.log(`Permission request for ${app.name}:`, event.permission);
      
      // Grant common permissions needed by messaging services
      if (['notifications', 'camera', 'microphone'].includes(event.permission)) {
        event.request.allow();
      } else if (app.id.includes('gmail') || app.id.includes('outlook')) {
        // Grant additional permissions for email services
        if (['clipboard-read', 'clipboard-write', 'geolocation'].includes(event.permission)) {
          event.request.allow();
        }
      }
    });

    webview.addEventListener('will-navigate', (event) => {
      Logger.log(`${app.name} will navigate to:`, event.url);
      
      // Franz's Email Login Hack - For Gmail and Outlook authentication
      if (app.id.includes('gmail') || app.id.includes('outlook')) {
        this.emailLoginHackThrottled(webview, event.url, app.id);
      }
    });

    webview.addEventListener('did-navigate', (event) => {
      Logger.log(`${app.name} did navigate to:`, event.url);
      
      // Franz's Email Login Hack - For Gmail and Outlook authentication
      if (app.id.includes('gmail') || app.id.includes('outlook')) {
        this.emailLoginHackThrottled(webview, event.url, app.id);
      }
    });

    // Handle page title changes
    webview.addEventListener('page-title-updated', (event) => {
      Logger.log(`${app.name} title updated:`, event.title);
    });
  }

  injectEmailServiceFixes(webview, app) {
    // Franz-style minimal injection - less is more
    const script = `
      (function() {
        console.log('Franz-style email service fixes loaded for ${app.name}');
        
        // Minimal console error filtering
        if (window.console && window.console.error) {
          const originalError = console.error;
          console.error = function(...args) {
            if (args[0] && typeof args[0] === 'string' && 
                (args[0].includes('Content Security Policy') || 
                 args[0].includes('This browser or app may not be secure'))) {
              return; // Silently ignore these errors
            }
            originalError.apply(console, args);
          };
        }
        
        // Simple DOM ready handler
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', function() {
            console.log('DOM ready for ${app.name}');
          });
        } else {
          console.log('DOM already ready for ${app.name}');
        }
      })();
    `;
    
    // Franz approach: minimal delay
    setTimeout(() => {
      webview.executeJavaScript(script).catch(err => {
        Logger.warn(`Failed to inject fixes for ${app.name}:`, err);
      });
    }, 1000);
  }

  /**
   * Franz's Gmail Login Hack - Essential for Gmail authentication
   * Dynamically switches user agent based on URL (but only when necessary)
   */
  gmailLoginHack(webview, url) {
    // Use platform information from electronAPI if available, otherwise default to Windows
    const platform = window.electronAPI?.platform || 'win32';
    const platformString = platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 
                          platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : 
                          'X11; Ubuntu; Linux x86_64';
    
    // Only apply hack on specific authentication URLs to prevent reload loops
    if (url.startsWith('https://accounts.google.com/signin') || 
        url.startsWith('https://accounts.google.com/oauth') ||
        url.startsWith('https://accounts.google.com/accountchooser')) {
      // For Google accounts login: Remove Chrome version (Franz's secret)
      const userAgentWithoutChrome = `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari/537.36`;
      webview.setUserAgent(userAgentWithoutChrome);
      Logger.log('Gmail Login Hack: Set user agent WITHOUT Chrome version for authentication');
    } else if (url.startsWith('https://mail.google.com') && !url.includes('accounts.google.com')) {
      // For regular Gmail: Keep Chrome version
      const userAgentWithChrome = `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`;
      webview.setUserAgent(userAgentWithChrome);
      Logger.log('Gmail Login Hack: Set user agent WITH Chrome version for Gmail interface');
    }
    // Don't change user agent for other URLs to prevent reload loops
  }

  /**
   * Franz-inspired Outlook Login Hack - Essential for Outlook/Office365 authentication
   * Uses a stable Chrome version that works well with Microsoft's authentication
   */
  outlookLoginHack(webview, url) {
    // Use platform information from electronAPI if available, otherwise default to Windows
    const platform = window.electronAPI?.platform || 'win32';
    const platformString = platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 
                          platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7' : 
                          'X11; Ubuntu; Linux x86_64';
    
    // Microsoft auth pages - use stable Chrome version that Microsoft recognizes
    if (url.includes('login.microsoftonline.com') || 
        url.includes('login.microsoft.com') ||
        url.includes('login.live.com') ||
        url.includes('account.live.com') ||
        url.includes('login.windows.net') ||
        url.includes('outlook.live.com/mail') ||
        url.includes('outlook.office.com/mail') ||
        url.includes('outlook.office.com/owa') ||
        url.includes('outlook.office365.com/owa')) {
      // Use stable Chrome version for Microsoft auth (Franz uses Chrome 91)
      const outlookAuthUserAgent = `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36`;
      webview.setUserAgent(outlookAuthUserAgent);
      Logger.log('Outlook Login Hack: Set stable Chrome 91 user agent for Microsoft authentication');
    } else if (url.startsWith('https://outlook.live.com') || 
               url.startsWith('https://outlook.office.com') ||
               url.startsWith('https://outlook.office365.com')) {
      // For regular Outlook interface - use consistent Chrome version
      const outlookInterfaceUserAgent = `Mozilla/5.0 (${platformString}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36`;
      webview.setUserAgent(outlookInterfaceUserAgent);
      Logger.log('Outlook Login Hack: Set interface user agent for Outlook');
    }
    // Don't change user agent for other URLs to prevent reload loops
  }

  /**
   * Throttled Email Login Hack - Prevents reload loops by limiting frequency
   * Handles both Gmail and Outlook authentication hacks
   */
  emailLoginHackThrottled(webview, url, appId) {
    const now = Date.now();
    const lastApplied = this.gmailHackApplied.get(appId) || 0;
    const timeSinceLastApplied = now - lastApplied;
    
    // Use different throttle delays based on service type
    const throttleDelay = appId.includes('outlook') ? 3000 : 2000; // Longer delay for Outlook to reduce reloads
    
    // Only apply hack if enough time has passed since last application
    if (timeSinceLastApplied > throttleDelay) {
      
      // Gmail authentication URLs
      if (appId.includes('gmail') && 
          (url.startsWith('https://accounts.google.com/signin') || 
           url.startsWith('https://accounts.google.com/oauth') ||
           url.startsWith('https://accounts.google.com/accountchooser') ||
           (url.startsWith('https://mail.google.com') && !url.includes('accounts.google.com')))) {
        
        this.gmailLoginHack(webview, url);
        this.gmailHackApplied.set(appId, now);
      }
      
      // Outlook authentication URLs
      else if (appId.includes('outlook') && 
               (url.includes('login.microsoftonline.com') || 
                url.includes('login.microsoft.com') ||
                url.includes('login.live.com') ||
                url.includes('account.live.com') ||
                url.includes('login.windows.net') ||
                url.startsWith('https://outlook.live.com') ||
                url.startsWith('https://outlook.office.com'))) {
        
        this.outlookLoginHack(webview, url);
        this.gmailHackApplied.set(appId, now); // Reuse same throttling map
      }
    }
  }

  setupEmailServiceHeaders(webview, app) {
    // Set up additional headers and session data for email services
    const headers = {
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Upgrade-Insecure-Requests': '1'
    };
    
    // Execute script to set up browser-like session
    const sessionScript = `
      (function() {
        // Set up session storage items that Gmail expects
        if (window.sessionStorage && !window.sessionStorage.getItem('gmail-session-init')) {
          window.sessionStorage.setItem('gmail-session-init', 'true');
          window.sessionStorage.setItem('browser-supports-webgl', 'true');
          window.sessionStorage.setItem('browser-supports-indexeddb', 'true');
        }
        
        // Set up local storage items
        if (window.localStorage && !window.localStorage.getItem('gmail-browser-init')) {
          window.localStorage.setItem('gmail-browser-init', 'true');
          window.localStorage.setItem('browser-type', 'chrome');
          window.localStorage.setItem('supports-service-worker', 'true');
        }
        
        // Override fetch to add proper headers
        if (window.fetch) {
          const originalFetch = window.fetch;
          window.fetch = function(url, options = {}) {
            // Add Chrome-like headers to requests
            const headers = options.headers || {};
            if (!headers['User-Agent']) {
              headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
            }
            options.headers = headers;
            return originalFetch(url, options);
          };
        }
        
        console.log('Email service headers and session setup complete for ${app.name}');
      })();
    `;
    
    webview.executeJavaScript(sessionScript).catch(err => {
      Logger.warn(`Failed to setup email service headers for ${app.name}:`, err);
    });
  }

  setInitialApp() {
    const initialApp = MESSENGER_CONFIG.APPS[0];
    this.switchToApp(initialApp.id);
  }

  switchToApp(appId) {
    const app = MESSENGER_CONFIG.APPS.find(a => a.id === appId);
    const webview = this.webviews.get(appId);
    
    if (!app || !webview) {
      Logger.error(`App ${appId} not found`);
      return false;
    }

    // Hide current webview
    this.hideCurrentWebview();

    // Show target webview
    this.showWebview(webview, app);

    // Update current app
    this.currentApp = appId;
    
    Logger.log(`Switched to ${app.name}`);
    return true;
  }

  hideCurrentWebview() {
    const current = this.container.querySelector('webview.active');
    if (current) {
      current.classList.remove('active');
      current.classList.add('hidden');
    }
  }

  showWebview(webview, app) {
    // Load if not already loaded
    if (!webview.src) {
      webview.src = app.url;
    }

    webview.classList.remove('hidden');
    webview.classList.add('active');
  }

  preloadApp(appId) {
    const app = MESSENGER_CONFIG.APPS.find(a => a.id === appId);
    const webview = this.webviews.get(appId);

    if (!app || !webview || webview.src || this.loadedApps.has(appId)) {
      return false;
    }

    Logger.log(`Preloading ${app.name}`);
    webview.src = app.url;
    return true;
  }

  getCurrentWebview() {
    return this.container.querySelector('webview.active');
  }

  getCurrentApp() {
    return this.currentApp;
  }

  reloadCurrentApp() {
    const webview = this.getCurrentWebview();
    if (webview) {
      webview.reload();
      return true;
    }
    return false;
  }

  forceReloadApp(appId) {
    const webview = this.webviews.get(appId);
    if (webview) {
      Logger.log(`Force reloading ${appId}`);
      
      // Clear cache and reload
      webview.clearHistory();
      webview.reload();
      
      // Remove from loaded apps to trigger re-initialization
      this.loadedApps.delete(appId);
      
      return true;
    }
    return false;
  }

  forceReloadAll() {
    Logger.log('Force reloading all webviews');
    
    this.webviews.forEach((webview, appId) => {
      webview.clearHistory();
      webview.reload();
      
      // Remove from loaded apps to trigger re-initialization
      this.loadedApps.delete(appId);
    });
  }

  getStats() {
    return {
      totalApps: this.webviews.size,
      loadedApps: this.loadedApps.size,
      currentApp: this.currentApp,
      preloadedApps: Array.from(this.loadedApps)
    };
  }
}

/**
 * Manages UI state and interactions
 */
class UIManager {
  constructor() {
    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingText = document.querySelector('.loading-text');
    this.appIcons = document.querySelectorAll('.app-icon');
    
    this.init();
  }

  init() {
    if (!this.loadingScreen || !this.loadingText) {
      Logger.warn('Loading screen elements not found');
    }
  }

  showLoading(appName) {
    if (this.loadingScreen && this.loadingText) {
      this.loadingText.textContent = `Loading ${appName}...`;
      this.loadingScreen.classList.remove('hidden');
    }
  }

  hideLoading() {
    if (this.loadingScreen) {
      this.loadingScreen.classList.add('hidden');
    }
  }

  setActiveApp(appId) {
    this.appIcons.forEach(icon => {
      const isActive = icon.getAttribute('data-app') === appId;
      icon.classList.toggle('active', isActive);
    });

    const app = MESSENGER_CONFIG.APPS.find(a => a.id === appId);
    if (app) {
      document.title = `Unified Messenger - ${app.name}`;
    }
  }
}

/**
 * Handles background app preloading
 */
class PreloadManager {
  constructor(webviewManager, uiManager) {
    this.webviewManager = webviewManager;
    this.uiManager = uiManager;
    this.preloadQueue = [...MESSENGER_CONFIG.PRELOAD_ORDER];
    this.isPreloading = false;
  }

  startPreloading() {
    if (this.isPreloading) return;
    
    this.isPreloading = true;
    setTimeout(() => {
      this.preloadNext();
    }, MESSENGER_CONFIG.PRELOAD_DELAY);
  }

  preloadNext() {
    if (this.preloadQueue.length === 0) {
      this.isPreloading = false;
      Logger.log('🎯 Preloading completed for all services');
      return;
    }

    const nextApp = this.preloadQueue.shift();
    const success = this.webviewManager.preloadApp(nextApp);
    
    // Use shorter interval for Outlook services to speed them up
    const isOutlookService = nextApp.includes('outlook');
    const interval = isOutlookService ? 
      MESSENGER_CONFIG.PRELOAD_INTERVAL * 0.75 : // 25% faster for Outlook
      MESSENGER_CONFIG.PRELOAD_INTERVAL;
    
    const delay = success ? interval : 0;
    
    if (success && isOutlookService) {
      Logger.log(`🚀 Fast-loading Outlook service: ${nextApp}`);
    }
    
    setTimeout(() => {
      this.preloadNext();
    }, delay);
  }

  preloadAdjacent(currentAppId) {
    const currentIndex = MESSENGER_CONFIG.APPS.findIndex(app => app.id === currentAppId);
    if (currentIndex === -1) return;

    const adjacentApps = [
      MESSENGER_CONFIG.APPS[currentIndex - 1],
      MESSENGER_CONFIG.APPS[currentIndex + 1]
    ].filter(app => app);

    adjacentApps.forEach(app => {
      setTimeout(() => {
        this.webviewManager.preloadApp(app.id);
      }, 500);
    });
  }
}

/**
 * Handles keyboard shortcuts
 */
class KeyboardManager {
  constructor(messenger) {
    this.messenger = messenger;
    this.init();
  }

  init() {
    document.addEventListener('keydown', (event) => {
      this.handleKeyboardEvent(event);
    });
  }

  handleKeyboardEvent(event) {
    // App switching (Ctrl/Cmd + 1-9)
    if (this.isModifierPressed(event) && this.isNumberKey(event.key)) {
      event.preventDefault();
      this.switchAppByNumber(event.key);
    }

    // Reload current app (Ctrl/Cmd + R)
    if (this.isModifierPressed(event) && event.key === 'r') {
      event.preventDefault();
      this.messenger.reloadCurrentApp();
    }

    // Development shortcuts
    if (MESSENGER_CONFIG.IS_DEVELOPMENT) {
      this.handleDevShortcuts(event);
    }
  }

  isModifierPressed(event) {
    return event.ctrlKey || event.metaKey;
  }

  isNumberKey(key) {
    return key >= '1' && key <= '9';
  }

  switchAppByNumber(key) {
    const index = parseInt(key) - 1;
    const app = MESSENGER_CONFIG.APPS[index];
    
    if (app) {
      this.messenger.switchToApp(app.id);
    }
  }

  handleDevShortcuts(event) {
    if (this.isModifierPressed(event) && event.shiftKey && event.key === 'D') {
      event.preventDefault();
      Logger.log('Debug Stats:', this.messenger.getStats());
    }
  }
}

/**
 * Main application class
 */
class UnifiedMessenger {
  constructor() {
    this.webviewManager = new WebviewManager();
    this.uiManager = new UIManager();
    this.preloadManager = new PreloadManager(this.webviewManager, this.uiManager);
    this.keyboardManager = new KeyboardManager(this);
    
    this.init();
  }

  init() {
    Logger.log('🚀 Initializing Unified Messenger');
    
    this.setupEventListeners();
    this.setupInitialLoading();
    this.preloadManager.startPreloading();
    
    Logger.log('✅ Unified Messenger initialized');
  }

  setupEventListeners() {
    document.querySelectorAll('.app-icon').forEach(icon => {
      icon.addEventListener('click', () => {
        const appId = icon.getAttribute('data-app');
        if (appId) {
          this.switchToApp(appId);
        }
      });
    });
  }

  setupInitialLoading() {
    const initialApp = MESSENGER_CONFIG.APPS[0];
    const webview = this.webviewManager.webviews.get(initialApp.id);
    
    if (webview) {
      webview.addEventListener('dom-ready', () => {
        this.uiManager.hideLoading();
      }, { once: true });
    }
  }

  switchToApp(appId) {
    const app = MESSENGER_CONFIG.APPS.find(a => a.id === appId);
    if (!app) {
      Logger.error(`App ${appId} not found`);
      return false;
    }

    Logger.log(`Switching to ${app.name}`);

    // Update UI
    this.uiManager.setActiveApp(appId);

    // Switch webview
    const success = this.webviewManager.switchToApp(appId);
    
    if (success) {
      // Preload adjacent apps
      this.preloadManager.preloadAdjacent(appId);
    }

    return success;
  }

  reloadCurrentApp() {
    const currentApp = this.webviewManager.getCurrentApp();
    const app = MESSENGER_CONFIG.APPS.find(a => a.id === currentApp);
    
    if (app) {
      Logger.log(`Reloading ${app.name}`);
      this.uiManager.showLoading(app.name);
      
      if (this.webviewManager.reloadCurrentApp()) {
        const webview = this.webviewManager.getCurrentWebview();
        if (webview) {
          webview.addEventListener('dom-ready', () => {
            this.uiManager.hideLoading();
          }, { once: true });
        }
      }
    }
  }

  forceReloadAllServices() {
    Logger.log('🔄 Force reloading all services');
    
    // Show loading for current app
    const currentApp = this.webviewManager.getCurrentApp();
    const app = MESSENGER_CONFIG.APPS.find(a => a.id === currentApp);
    if (app) {
      this.uiManager.showLoading(`Reloading ${app.name}`);
    }
    
    // Force reload all webviews
    this.webviewManager.forceReloadAll();
    
    // Hide loading after a delay
    setTimeout(() => {
      this.uiManager.hideLoading();
    }, 3000);
  }

  forceReloadOutlookServices() {
    Logger.log('🔄 Force reloading Outlook services');
    
    const outlookApps = MESSENGER_CONFIG.APPS.filter(app => 
      app.id.includes('outlook')
    );
    
    if (outlookApps.length === 0) {
      Logger.warn('No Outlook services found to reload');
      return;
    }
    
    // Show loading if currently on Outlook
    const currentApp = this.webviewManager.getCurrentApp();
    if (currentApp.includes('outlook')) {
      this.uiManager.showLoading('Reloading Outlook');
    }
    
    // Force reload Outlook webviews
    outlookApps.forEach(app => {
      this.webviewManager.forceReloadApp(app.id);
    });
    
    // Hide loading after a delay
    setTimeout(() => {
      this.uiManager.hideLoading();
    }, 3000);
  }

  getStats() {
    return this.webviewManager.getStats();
  }
}

// Application initialization
document.addEventListener('DOMContentLoaded', () => {
  try {
    window.unifiedMessenger = new UnifiedMessenger();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Performance monitoring in development
    if (MESSENGER_CONFIG.IS_DEVELOPMENT) {
      setInterval(() => {
        Logger.log('📊 Performance Stats:', window.unifiedMessenger.getStats());
      }, MESSENGER_CONFIG.STATS_INTERVAL);
    }
    
    // IPC listeners for menu commands
    if (window.electronAPI) {
      window.electronAPI.on('force-reload-all-services', () => {
        Logger.log('🔄 Force reloading all services');
        window.unifiedMessenger.forceReloadAllServices();
      });
      
      window.electronAPI.on('force-reload-outlook', () => {
        Logger.log('🔄 Force reloading Outlook services');
        window.unifiedMessenger.forceReloadOutlookServices();
      });
    }
  } catch (error) {
    Logger.error('Failed to initialize Unified Messenger:', error);
  }
});

Logger.log('⚡ Renderer script loaded');
