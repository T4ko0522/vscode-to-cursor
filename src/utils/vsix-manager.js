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
      const fullCommand = `${this.cursorCommand} --install-extension "${vsixPath}"`;
      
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