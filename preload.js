const { contextBridge, ipcRenderer } = require('electron');

/**
 * Unified Messenger - Preload Script
 * Secure bridge between main and renderer processes
 * @version 2.0.0
 */

// Validate environment
const isValidEnvironment = () => {
  return typeof process !== 'undefined' && 
         typeof process.versions !== 'undefined' &&
         typeof process.versions.electron !== 'undefined';
};

// Safe API exposure
const createSecureAPI = () => {
  if (!isValidEnvironment()) {
    console.error('Invalid environment detected');
    return null;
  }

  return {
    // System information (read-only)
    platform: process.platform,
    versions: {
      chrome: process.versions.chrome,
      electron: process.versions.electron,
      node: process.versions.node
    },
    
    // Environment flags
    isDevelopment: process.env.NODE_ENV === 'development',
    
    // Utility functions
    isOnline: () => {
      try {
        return navigator.onLine;
      } catch (error) {
        return false;
      }
    },
    
    // Safe logging for development
    log: (message, ...args) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('[Preload]:', message, ...args);
      }
    },
    
    // Get current timestamp
    getTimestamp: () => Date.now(),
    
    // IPC communication
    on: (channel, callback) => {
      const validChannels = ['force-reload-all-services', 'force-reload-outlook'];
      if (validChannels.includes(channel)) {
        ipcRenderer.on(channel, callback);
      }
    },
    
    removeListener: (channel, callback) => {
      const validChannels = ['force-reload-all-services', 'force-reload-outlook'];
      if (validChannels.includes(channel)) {
        ipcRenderer.removeListener(channel, callback);
      }
    },
    
    // Application metadata
    getAppInfo: () => ({
      name: 'Unified Messenger',
      version: '2.0.0',
      description: 'Multi-platform messaging application'
    })
  };
};

// Initialize and expose API
try {
  const electronAPI = createSecureAPI();
  
  if (electronAPI) {
    contextBridge.exposeInMainWorld('electronAPI', electronAPI);
    console.log('🔐 Preload script initialized successfully');
  } else {
    console.error('Failed to create secure API');
  }
} catch (error) {
  console.error('Preload script initialization failed:', error);
}

// Prevent modifications to exposed API
Object.freeze(window.electronAPI);
