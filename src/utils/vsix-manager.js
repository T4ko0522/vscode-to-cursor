import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import https from 'https';
import { logger } from './logger.js';

/**
 * VSIXファイルの管理とインストール機能
 */
export class VSIXManager {
  constructor(cursorCommand) {
    this.cursorCommand = cursorCommand;
    this.vsixDir = path.join(process.cwd(), 'vsix-downloads');
    this.ensureVsixDirectory();
  }

  /**
   * VSIXダウンロード用ディレクトリを作成
   */
  ensureVsixDirectory() {
    if (!fs.existsSync(this.vsixDir)) {
      fs.mkdirSync(this.vsixDir, { recursive: true });
    }
  }

  /**
   * VS Code Marketplaceから拡張機能のVSIXをダウンロード
   */
  async downloadVSIX(extensionId) {
    const [publisher, name] = extensionId.split('.');
    if (!publisher || !name) {
      throw new Error(`無効な拡張機能ID: ${extensionId}`);
    }

    // VS Code Marketplace API URL
    const downloadUrl = `https://${publisher}.gallery.vsassets.io/_apis/public/gallery/publisher/${publisher}/extension/${name}/latest/assetbyname/Microsoft.VisualStudio.Services.VSIXPackage`;
    
    const vsixPath = path.join(this.vsixDir, `${extensionId}.vsix`);

    try {
      logger.info(`📦 ${extensionId} のVSIXをダウンロード中...`);
      await this.downloadFile(downloadUrl, vsixPath);
      return vsixPath;
    } catch (error) {
      logger.error(`VSIXダウンロード失敗 (${extensionId}): ${error.message}`);
      throw error;
    }
  }

  /**
   * ファイルをダウンロード
   */
  async downloadFile(url, filepath) {
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(filepath);
      
      const request = https.get(url, (response) => {
        // リダイレクトの処理
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          return this.downloadFile(response.headers.location, filepath)
            .then(resolve)
            .catch(reject);
        }

        if (response.statusCode !== 200) {
          reject(new Error(`ダウンロード失敗: HTTP ${response.statusCode}`));
          return;
        }

        response.pipe(file);
        
        file.on('finish', () => {
          file.close();
          resolve(filepath);
        });
      });

      request.on('error', (error) => {
        fs.unlink(filepath, () => {}); // ファイルを削除
        reject(error);
      });

      file.on('error', (error) => {
        fs.unlink(filepath, () => {}); // ファイルを削除
        reject(error);
      });
    });
  }

  /**
   * VSIXファイルからCursorに拡張機能をインストール
   */
  async installFromVSIX(vsixPath) {
    try {
      // コマンドのクォート処理を適切に行う
      const command = this.cursorCommand.includes(' ') && !this.cursorCommand.startsWith('"') 
        ? `"${this.cursorCommand}"` 
        : this.cursorCommand;
      const fullCommand = `${command} --install-extension "${vsixPath}"`;
      
      execSync(fullCommand, { 
        stdio: 'pipe',
        encoding: 'utf8'
      });
      
    } catch (error) {
      throw new Error(`VSIXインストール失敗: ${error.message}`);
    }
  }

  /**
   * 拡張機能をVSIX経由でインストール（ダウンロード + インストール）
   */
  async installExtensionViaVSIX(extensionId) {
    try {
      // VSIXをダウンロード
      const vsixPath = await this.downloadVSIX(extensionId);
      
      // VSIXからインストール
      await this.installFromVSIX(vsixPath);
      
      // インストール成功を確認
      if (!(await this.verifyInstallation(extensionId))) {
        throw new Error('インストール後の確認で拡張機能が見つかりませんでした（互換性の問題の可能性があります）');
      }
      
      // インストール後にVSIXファイルを削除
      try {
        fs.unlinkSync(vsixPath);
      } catch (cleanupError) {
        // クリーンアップエラーは無視（重要ではない）
      }

      return true;
    } catch (error) {
      logger.error(`VSIX経由インストール失敗 (${extensionId}): ${error.message}`);
      return false;
    }
  }

  /**
   * ローカルのVSIXファイルからインストール
   */
  async installLocalVSIX(vsixFilePath) {
    if (!fs.existsSync(vsixFilePath)) {
      throw new Error(`VSIXファイルが見つかりません: ${vsixFilePath}`);
    }

    if (!vsixFilePath.toLowerCase().endsWith('.vsix')) {
      throw new Error(`無効なファイル形式: ${vsixFilePath} (VSIXファイルである必要があります)`);
    }

    await this.installFromVSIX(vsixFilePath);
  }

  /**
   * VSIXディレクトリをクリーンアップ
   */
  cleanup() {
    try {
      if (fs.existsSync(this.vsixDir)) {
        const files = fs.readdirSync(this.vsixDir);
        for (const file of files) {
          fs.unlinkSync(path.join(this.vsixDir, file));
        }
        fs.rmdirSync(this.vsixDir);
      }
    } catch (error) {
      // クリーンアップエラーは無視
    }
  }

  /**
   * Marketplace URLから直接拡張機能をインストール
   */
  async installExtensionFromUrl(extensionId, marketplaceUrl) {
    try {
      logger.info(`🔗 Marketplace URLから ${extensionId} をインストール中...`);
      
      // 通常の方法でインストールを試行
      try {
        await this.installExtensionViaVSIX(extensionId);
        
        // インストール成功を確認
        if (await this.verifyInstallation(extensionId)) {
          logger.success(`✅ ${extensionId} をインストールしました`);
          return { success: true, method: 'vsix' };
        } else {
          throw new Error('インストール後の確認で拡張機能が見つかりませんでした');
        }
      } catch (error) {
        logger.warn(`VSIX方式でのインストールに失敗しました: ${error.message}`);
        
        // 直接コマンドでインストールを試行
        try {
          // コマンドのクォート処理を適切に行う
          const command = this.cursorCommand.includes(' ') && !this.cursorCommand.startsWith('"') 
            ? `"${this.cursorCommand}"` 
            : this.cursorCommand;
          execSync(`${command} --install-extension ${extensionId}`, { 
            stdio: 'pipe',
            timeout: 30000
          });
          
          // インストール成功を確認
          if (await this.verifyInstallation(extensionId)) {
            logger.success(`✅ ${extensionId} をインストールしました（直接方式）`);
            return { success: true, method: 'direct' };
          } else {
            throw new Error('直接インストール後の確認で拡張機能が見つかりませんでした');
          }
        } catch (directError) {
          logger.error(`直接インストールも失敗: ${directError.message}`);
          return { 
            success: false, 
            error: `両方の方式でインストールに失敗: VSIX: ${error.message}, Direct: ${directError.message}` 
          };
        }
      }
    } catch (error) {
      logger.error(`URL経由インストール失敗 (${extensionId}): ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * 拡張機能がCursorに正しくインストールされているかを確認
   */
  async verifyInstallation(extensionId) {
    try {
      // コマンドのクォート処理を適切に行う
      const command = this.cursorCommand.includes(' ') && !this.cursorCommand.startsWith('"') 
        ? `"${this.cursorCommand}"` 
        : this.cursorCommand;
        
      const result = execSync(`${command} --list-extensions`, {
        stdio: 'pipe',
        encoding: 'utf8',
        timeout: 10000
      });
      
      const installedExtensions = result.split('\n').map(line => line.trim().toLowerCase());
      return installedExtensions.includes(extensionId.toLowerCase());
    } catch (error) {
      logger.warn(`インストール確認に失敗: ${error.message}`);
      return false;
    }
  }

  /**
   * VS Code Marketplace APIで拡張機能の存在を確認
   */
  async checkExtensionExists(extensionId) {
    const [publisher, name] = extensionId.split('.');
    if (!publisher || !name) {
      return false;
    }

    try {
      const apiUrl = `https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery`;
      const requestBody = JSON.stringify({
        filters: [{
          criteria: [{
            filterType: 7,
            value: `${publisher}.${name}`
          }],
          pageNumber: 1,
          pageSize: 1
        }],
        assetTypes: [],
        flags: 914
      });

      return new Promise((resolve) => {
        const req = https.request(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(requestBody),
            'Accept': 'application/json;api-version=3.0-preview.1'
          }
        }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              const exists = result.results && result.results[0] && result.results[0].extensions && result.results[0].extensions.length > 0;
              resolve(exists);
            } catch {
              resolve(false);
            }
          });
        });

        req.on('error', () => resolve(false));
        req.write(requestBody);
        req.end();
      });
    } catch {
      return false;
    }
  }
}