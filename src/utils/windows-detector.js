import { execSync } from 'child_process';
import fs from 'fs';

/**
 * Windowsでアプリケーションのパスを検出するユーティリティ
 */
export class WindowsAppDetector {
  /**
   * Cursorのインストールパスを検出
   */
  static findCursorPath() {
    const possiblePaths = [
      // 一般的なインストールパス
      '%LOCALAPPDATA%\\Programs\\cursor\\cursor.exe',
      '%APPDATA%\\Local\\Programs\\cursor\\cursor.exe',
      'C:\\Program Files\\Cursor\\cursor.exe',
      'C:\\Program Files (x86)\\Cursor\\cursor.exe'
    ];

    // 環境変数を展開
    for (const pathTemplate of possiblePaths) {
      try {
        const expandedPath = this.expandEnvironmentVariables(pathTemplate);
        if (fs.existsSync(expandedPath)) {
          return `"${expandedPath}"`;
        }
      } catch (error) {
        continue;
      }
    }

    // PowerShellでレジストリから検索
    try {
      const psCommand = `
        $cursorPath = Get-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*" | Where-Object { $_.DisplayName -like "*Cursor*" } | Select-Object -First 1 -ExpandProperty InstallLocation
        if ($cursorPath) {
          $exePath = Join-Path $cursorPath "cursor.exe"
          if (Test-Path $exePath) {
            Write-Output $exePath
          }
        }
      `;
      
      const result = execSync(`powershell.exe -NoProfile -Command "${psCommand}"`, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      if (result.trim()) {
        return `"${result.trim()}"`;
      }
    } catch (error) {
      // PowerShell検索失敗
    }

    return null;
  }

  /**
   * 環境変数を展開
   */
  static expandEnvironmentVariables(path) {
    return path.replace(/%([^%]+)%/g, (match, envVar) => {
      return process.env[envVar] || match;
    });
  }

  /**
   * where コマンドでアプリケーションを検索
   */
  static findWithWhereCommand(appName) {
    try {
      const result = execSync(`where ${appName}`, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      const paths = result.trim().split('\n').filter(p => p.length > 0);
      return paths.length > 0 ? paths[0] : null;
    } catch (error) {
      return null;
    }
  }
}