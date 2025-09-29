import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Cursorの検出とパス解決のユーティリティ
 */
export class CursorDetector {
  /**
   * Cursorのコマンドパスを検出
   */
  static detectCursorCommand() {
    const detectionMethods = [
      () => this.tryStandardCommand(),
      () => this.tryCommonPaths(),
      () => this.tryWhereCommand(),
      () => this.tryRegistrySearch(),
      () => this.tryManualSearch()
    ];

    for (const method of detectionMethods) {
      const result = method.call(this);
      if (result) {
        if (process.env.DEBUG) {
          console.log(`✅ Cursorが見つかりました: ${result}`);
        }
        return result;
      }
    }

    if (process.env.DEBUG) {
      console.error('❌ Cursorが見つかりませんでした');
    }
    return null;
  }

  /**
   * 標準のcursorコマンドを試す
   */
  static tryStandardCommand() {
    const commands = ['cursor', 'cursor.cmd'];
    
    for (const cmd of commands) {
      try {
        execSync(`${cmd} --version`, { stdio: 'ignore' });
        return cmd;
      } catch {
        continue;
      }
    }
    
    return null;
  }

  /**
   * 一般的なインストールパスを確認
   */
  static tryCommonPaths() {
    const username = process.env.USERNAME || process.env.USER || 'User';
    const commonPaths = [
      `C:\\Users\\${username}\\AppData\\Local\\Programs\\cursor\\cursor.exe`,
      `C:\\Users\\${username}\\AppData\\Roaming\\cursor\\cursor.exe`,
      'C:\\Program Files\\Cursor\\cursor.exe',
      'C:\\Program Files (x86)\\Cursor\\cursor.exe'
    ];

    for (const cursorPath of commonPaths) {
      if (fs.existsSync(cursorPath)) {
        try {
          execSync(`"${cursorPath}" --version`, { stdio: 'ignore' });
          return `"${cursorPath}"`;
        } catch {
          // パスは存在するが実行できない
          continue;
        }
      }
    }

    return null;
  }

  /**
   * where コマンドで検索
   */
  static tryWhereCommand() {
    const commands = ['cursor', 'cursor.cmd'];
    
    for (const cmd of commands) {
      try {
        const output = execSync(`where ${cmd}`, { 
          encoding: 'utf8',
          stdio: 'pipe'
        });
        
        const paths = output.trim().split('\n').filter(p => p.length > 0);
        for (const cursorPath of paths) {
          try {
            execSync(`"${cursorPath}" --version`, { stdio: 'ignore' });
            return cursorPath.includes(' ') ? `"${cursorPath}"` : cursorPath;
          } catch {
            continue;
          }
        }
      } catch {
        // where コマンドが失敗
        continue;
      }
    }

    return null;
  }

  /**
   * Windowsレジストリから検索
   */
  static tryRegistrySearch() {
    try {
      if (process.platform !== 'win32') return null;

      const psCommand = `
        $apps = @()
        $apps += Get-ItemProperty "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*" | Where-Object { $_.DisplayName -like "*Cursor*" }
        $apps += Get-ItemProperty "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*" | Where-Object { $_.DisplayName -like "*Cursor*" }
        
        foreach ($app in $apps) {
          if ($app.InstallLocation) {
            $exePath = Join-Path $app.InstallLocation "cursor.exe"
            if (Test-Path $exePath) {
              Write-Output $exePath
              break
            }
          }
        }
      `;
      
      const result = execSync(`powershell.exe -NoProfile -Command "${psCommand}"`, { 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      if (result.trim()) {
        const cursorPath = result.trim();
        try {
          execSync(`"${cursorPath}" --version`, { stdio: 'ignore' });
          return `"${cursorPath}"`;
        } catch {
          // レジストリで見つかったパスでも実行できない
        }
      }
    } catch {
      // PowerShell検索失敗
    }

    return null;
  }

  /**
   * 手動でディレクトリを検索
   */
  static tryManualSearch() {
    try {
      if (process.platform !== 'win32') return null;

      const searchDirs = [
        'C:\\Program Files',
        'C:\\Program Files (x86)',
        path.join(process.env.LOCALAPPDATA || '', 'Programs'),
        path.join(process.env.APPDATA || '', 'Local', 'Programs')
      ];

      for (const searchDir of searchDirs) {
        if (!fs.existsSync(searchDir)) continue;

        try {
          const entries = fs.readdirSync(searchDir);
          for (const entry of entries) {
            if (entry.toLowerCase().includes('cursor')) {
              const cursorExe = path.join(searchDir, entry, 'cursor.exe');
              if (fs.existsSync(cursorExe)) {
                try {
                  execSync(`"${cursorExe}" --version`, { stdio: 'ignore' });
                  return `"${cursorExe}"`;
                } catch {
                  continue;
                }
              }
            }
          }
        } catch {
          // ディレクトリの読み取りに失敗
          continue;
        }
      }
    } catch {
      // 手動検索失敗
    }

    return null;
  }

  /**
   * インストール状況の詳細を表示
   */
  static diagnoseInstallation() {
    console.log('\n🔍 Cursorインストール診断:');
    
    // 標準コマンド
    try {
      execSync('cursor --version', { stdio: 'ignore' });
      console.log('  ✅ 標準コマンド `cursor` が利用可能');
    } catch {
      console.log('  ❌ 標準コマンド `cursor` が見つかりません');
    }

    // where コマンド
    try {
      const output = execSync('where cursor', { encoding: 'utf8', stdio: 'pipe' });
      console.log('  ✅ where コマンドで発見:', output.trim());
    } catch {
      console.log('  ❌ where コマンドでCursorが見つかりません');
    }

    // 一般的なパス
    const username = process.env.USERNAME || 'User';
    const commonPath = `C:\\Users\\${username}\\AppData\\Local\\Programs\\cursor\\cursor.exe`;
    if (fs.existsSync(commonPath)) {
      console.log('  ✅ 一般的なパスに存在:', commonPath);
    } else {
      console.log('  ❌ 一般的なパスに存在しません:', commonPath);
    }

    console.log('\n💡 Cursorをインストールするには: https://cursor.sh');
  }
}