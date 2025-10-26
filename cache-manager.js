const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');

const readdir = promisify(fs.readdir);
const stat = promisify(fs.stat);
const rmdir = promisify(fs.rmdir);
const unlink = promisify(fs.unlink);

/**
 * Cache Manager for Unified Messenger
 * 
 * This module provides utilities to manage Electron's cache and session data,
 * particularly useful for clearing persistent webview sessions when services
 * like Outlook or Gmail are not loading correctly.
 */
class CacheManager {
  constructor() {
    this.userDataPath = app.getPath('userData');
    this.partitionsPath = path.join(this.userDataPath, 'Partitions');
  }

  /**
   * Get the list of partition directories
   */
  async getPartitionDirectories() {
    try {
      if (!fs.existsSync(this.partitionsPath)) {
        return [];
      }
      
      const items = await readdir(this.partitionsPath);
      const directories = [];
      
      for (const item of items) {
        const fullPath = path.join(this.partitionsPath, item);
        const stats = await stat(fullPath);
        if (stats.isDirectory()) {
          directories.push({
            name: item,
            path: fullPath,
            size: await this.getDirectorySize(fullPath)
          });
        }
      }
      
      return directories;
    } catch (error) {
      console.error('Error getting partition directories:', error);
      return [];
    }
  }

  /**
   * Get the size of a directory recursively
   */
  async getDirectorySize(dirPath) {
    try {
      let totalSize = 0;
      const items = await readdir(dirPath);
      
      for (const item of items) {
        const fullPath = path.join(dirPath, item);
        const stats = await stat(fullPath);
        
        if (stats.isDirectory()) {
          totalSize += await this.getDirectorySize(fullPath);
        } else {
          totalSize += stats.size;
        }
      }
      
      return totalSize;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Format bytes to human readable string
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Clear cache for specific services
   */
  async clearServiceCache(services = []) {
    const results = [];
    
    try {
      const partitions = await this.getPartitionDirectories();
      
      for (const service of services) {
        const partitionName = `persist_${service}`;
        const partition = partitions.find(p => p.name === partitionName);
        
        if (partition) {
          try {
            await this.removeDirectory(partition.path);
            results.push({
              service,
              success: true,
              message: `Cleared cache for ${service} (${this.formatBytes(partition.size)})`
            });
          } catch (error) {
            results.push({
              service,
              success: false,
              message: `Failed to clear cache for ${service}: ${error.message}`
            });
          }
        } else {
          results.push({
            service,
            success: true,
            message: `No cache found for ${service}`
          });
        }
      }
    } catch (error) {
      results.push({
        service: 'all',
        success: false,
        message: `Error accessing cache: ${error.message}`
      });
    }
    
    return results;
  }

  /**
   * Clear all cache
   */
  async clearAllCache() {
    try {
      const partitions = await this.getPartitionDirectories();
      const results = [];
      
      for (const partition of partitions) {
        try {
          await this.removeDirectory(partition.path);
          results.push({
            service: partition.name,
            success: true,
            message: `Cleared ${partition.name} (${this.formatBytes(partition.size)})`
          });
        } catch (error) {
          results.push({
            service: partition.name,
            success: false,
            message: `Failed to clear ${partition.name}: ${error.message}`
          });
        }
      }
      
      return results;
    } catch (error) {
      return [{
        service: 'all',
        success: false,
        message: `Error clearing cache: ${error.message}`
      }];
    }
  }

  /**
   * Remove directory recursively
   */
  async removeDirectory(dirPath) {
    try {
      const items = await readdir(dirPath);
      
      for (const item of items) {
        const fullPath = path.join(dirPath, item);
        const stats = await stat(fullPath);
        
        if (stats.isDirectory()) {
          await this.removeDirectory(fullPath);
        } else {
          await unlink(fullPath);
        }
      }
      
      await rmdir(dirPath);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Show cache info dialog
   */
  async showCacheInfoDialog(mainWindow) {
    const partitions = await this.getPartitionDirectories();
    
    if (partitions.length === 0) {
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Cache Information',
        message: 'No cache found',
        detail: 'No partition cache directories were found.'
      });
      return;
    }
    
    const totalSize = partitions.reduce((sum, p) => sum + p.size, 0);
    const details = partitions.map(p => 
      `${p.name}: ${this.formatBytes(p.size)}`
    ).join('\n');
    
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Cache Information',
      message: `Total cache size: ${this.formatBytes(totalSize)}`,
      detail: `Cache directories:\n\n${details}`
    });
  }

  /**
   * Show clear cache dialog
   */
  async showClearCacheDialog(mainWindow) {
    const result = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      title: 'Clear Cache',
      message: 'Clear application cache?',
      detail: 'This will clear all cached data for messaging services. You will need to log in again.',
      buttons: ['Cancel', 'Clear Outlook Only', 'Clear All Cache'],
      defaultId: 0,
      cancelId: 0
    });
    
    let clearResults = [];
    
    switch (result.response) {
      case 1: // Clear Outlook Only
        clearResults = await this.clearServiceCache(['outlook-personal', 'outlook-work']);
        break;
      case 2: // Clear All Cache
        clearResults = await this.clearAllCache();
        break;
      default:
        return;
    }
    
    // Show results
    const successCount = clearResults.filter(r => r.success).length;
    const failureCount = clearResults.filter(r => !r.success).length;
    
    const message = successCount > 0 ? 
      `Successfully cleared ${successCount} cache${successCount > 1 ? 's' : ''}` :
      'No cache was cleared';
    
    const detail = clearResults.map(r => 
      `${r.success ? '✓' : '✗'} ${r.message}`
    ).join('\n');
    
    dialog.showMessageBox(mainWindow, {
      type: failureCount > 0 ? 'warning' : 'info',
      title: 'Cache Clear Results',
      message,
      detail: detail || 'No operations performed'
    });
  }

  /**
   * Open cache directory in file explorer
   */
  async openCacheDirectory() {
    if (fs.existsSync(this.partitionsPath)) {
      shell.openPath(this.partitionsPath);
    } else {
      shell.openPath(this.userDataPath);
    }
  }
}

module.exports = CacheManager;
