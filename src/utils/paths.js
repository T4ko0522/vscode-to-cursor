import os from 'os';
import path from 'path';

class Paths {
  constructor() {
    this.homeDir = os.homedir();
    this.platform = os.platform();
  }

  /**
   * VS Codeの設定ディレクトリを取得
   */
  getVSCodeConfigDir() {
    switch (this.platform) {
      case 'win32':
        return path.join(this.homeDir, 'AppData', 'Roaming', 'Code', 'User');
      case 'darwin':
        return path.join(this.homeDir, 'Library', 'Application Support', 'Code', 'User');
      default: // linux
        return path.join(this.homeDir, '.config', 'Code', 'User');
    }
  }

  /**
   * Cursorの設定ディレクトリを取得
   */
  getCursorConfigDir() {
    switch (this.platform) {
      case 'win32':
        return path.join(this.homeDir, 'AppData', 'Roaming', 'Cursor', 'User');
      case 'darwin':
        return path.join(this.homeDir, 'Library', 'Application Support', 'Cursor', 'User');
      default: // linux
        return path.join(this.homeDir, '.config', 'Cursor', 'User');
    }
  }

  /**
   * VS Codeのsettings.jsonパスを取得
   */
  getVSCodeSettingsPath() {
    return path.join(this.getVSCodeConfigDir(), 'settings.json');
  }

  /**
   * Cursorのsettings.jsonパスを取得
   */
  getCursorSettingsPath() {
    return path.join(this.getCursorConfigDir(), 'settings.json');
  }

  /**
   * VS Codeのkeybindings.jsonパスを取得
   */
  getVSCodeKeybindingsPath() {
    return path.join(this.getVSCodeConfigDir(), 'keybindings.json');
  }

  /**
   * Cursorのkeybindings.jsonパスを取得
   */
  getCursorKeybindingsPath() {
    return path.join(this.getCursorConfigDir(), 'keybindings.json');
  }

  /**
   * VS Codeのsnippetsディレクトリパスを取得
   */
  getVSCodeSnippetsPath() {
    return path.join(this.getVSCodeConfigDir(), 'snippets');
  }

  /**
   * Cursorのsnippetsディレクトリパスを取得
   */
  getCursorSnippetsPath() {
    return path.join(this.getCursorConfigDir(), 'snippets');
  }

  /**
   * VS Codeの拡張機能ディレクトリを取得
   */
  getVSCodeExtensionsDir() {
    switch (this.platform) {
      case 'win32':
        return path.join(this.homeDir, '.vscode', 'extensions');
      case 'darwin':
        return path.join(this.homeDir, '.vscode', 'extensions');
      default: // linux
        return path.join(this.homeDir, '.vscode', 'extensions');
    }
  }

  /**
   * Cursorの拡張機能ディレクトリを取得
   */
  getCursorExtensionsDir() {
    switch (this.platform) {
      case 'win32':
        return path.join(this.homeDir, '.cursor', 'extensions');
      case 'darwin':
        return path.join(this.homeDir, '.cursor', 'extensions');
      default: // linux
        return path.join(this.homeDir, '.cursor', 'extensions');
    }
  }
}

export const paths = new Paths();