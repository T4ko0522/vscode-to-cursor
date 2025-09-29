import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';
import ora from 'ora';
import { logger } from './utils/logger.js';
import { paths } from './utils/paths.js';
import { CursorDetector } from './utils/cursor-detector.js';
import { VSIXManager } from './utils/vsix-manager.js';

class VSCodeToCursorMigrator {
  constructor() {
    this.vscodeExtensions = [];
    this.vscodeSettings = {};
    this.cursorExtensions = [];
    this.cursorCommand = 'cursor'; // デフォルト値
    this.vsixManager = null;
    this.failedExtensions = []; // インストール失敗した拡張機能を記録
  }

  /**
   * メイン移行処理
   */
  async migrate(options = {}) {
    const { extensionsOnly, settingsOnly, testMode, useVsix, vsixFallback } = options;

    logger.info('移行を開始します...');

    // VS CodeとCursorの存在確認
    await this.checkInstallations();

    // VSIXManagerを初期化
    if (useVsix || vsixFallback) {
      this.vsixManager = new VSIXManager(this.cursorCommand);
    }

    if (!settingsOnly) {
      // 拡張機能の移行
      await this.migrateExtensions(testMode, vsixFallback);
    }

    if (!extensionsOnly) {
      // 設定の移行
      await this.migrateSettings();
    }

    logger.info('移行が完了しました！');
  }

  /**
   * VS CodeとCursorのインストール状況を確認
   */
  async checkInstallations() {
    const spinner = ora('VS CodeとCursorのインストール状況を確認中...').start();

    try {
      // VS Codeの確認
      const vscodeInstalled = this.checkVSCodeInstallation();
      const cursorInstalled = this.checkCursorInstallation();

      spinner.stop();

      console.log(chalk.blue('\n📋 インストール状況:'));
      console.log(`VS Code: ${vscodeInstalled ? chalk.green('✅ インストール済み') : chalk.red('❌ 未インストール')}`);
      console.log(`Cursor: ${cursorInstalled ? chalk.green('✅ インストール済み') : chalk.red('❌ 未インストール')}`);

      if (!vscodeInstalled) {
        throw new Error('VS Codeがインストールされていません。移行するには VS Code が必要です。');
      }

      if (!cursorInstalled) {
        throw new Error('Cursorがインストールされていません。https://cursor.sh からダウンロードしてください。');
      }

      // Cursorコマンドの動作テスト
      await this.testCursorCommand();

    } catch (error) {
      spinner.fail('インストール確認に失敗しました');
      throw error;
    }
  }

  /**
   * Cursorコマンドの動作をテスト
   */
  async testCursorCommand() {
    try {
      // 基本的な動作確認
      await this.getCursorExtensions();
      execSync(`${this.cursorCommand} --help`, { stdio: 'ignore' });
    } catch (error) {
      throw new Error(`Cursorコマンドが正常に動作しません: ${error.message}`);
    }
  }

  /**
   * VS Codeのインストールを確認
   */
  checkVSCodeInstallation() {
    try {
      execSync('code --version', { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Cursorのインストールを確認
   */
  checkCursorInstallation() {
    const cursorCommand = CursorDetector.detectCursorCommand();
    if (cursorCommand) {
      this.cursorCommand = cursorCommand;
      return true;
    }

    // 診断情報を表示
    CursorDetector.diagnoseInstallation();
    return false;
  }

  /**
   * 拡張機能の移行
   */
  async migrateExtensions(testMode = false, vsixFallback = false) {
    const spinner = ora('VS Codeの拡張機能を取得中...').start();

    try {
      // VS Codeの拡張機能一覧を取得
      this.vscodeExtensions = await this.getVSCodeExtensions();
      
      if (this.vscodeExtensions.length === 0) {
        spinner.warn('VS Codeに拡張機能がインストールされていません');
        return;
      }

      // テストモードの場合は最初の5個のみ
      if (testMode) {
        this.vscodeExtensions = this.vscodeExtensions.slice(0, 5);
        logger.info(`テストモード: ${this.vscodeExtensions.length}個の拡張機能をテスト`);
      }

      spinner.text = `${this.vscodeExtensions.length}個の拡張機能を発見しました。Cursorにインストール中...`;

      // Cursorの現在の拡張機能を取得
      this.cursorExtensions = await this.getCursorExtensions();

      // 各拡張機能をCursorにインストール
      const installed = [];
      const skipped = [];
      const failed = [];
      const vsixInstalled = [];

      for (const extension of this.vscodeExtensions) {
        try {
          if (this.cursorExtensions.includes(extension)) {
            skipped.push(extension);
            continue;
          }

          // 通常のインストールを試行
          try {
            await this.installExtensionToCursor(extension);
            installed.push(extension);
          } catch (normalError) {
            // VSIXフォールバック機能が有効な場合
            if (vsixFallback && this.vsixManager) {
              try {
                logger.info(`🔄 ${extension} をVSIX経由でリトライ中...`);
                spinner.text = `VSIX経由でリトライ中: ${extension}...`;
                
                const success = await this.vsixManager.installExtensionViaVSIX(extension);
                if (success) {
                  vsixInstalled.push(extension);
                  logger.success(`✅ VSIX経由でインストール成功: ${extension}`);
                } else {
                  throw normalError;
                }
              } catch (vsixError) {
                logger.warn(`拡張機能 ${extension} のVSIXインストールも失敗:`, vsixError.message);
                failed.push(extension);
                this.failedExtensions.push(extension);
              }
            } else {
              throw normalError;
            }
          }
          
          spinner.text = `拡張機能をインストール中... (${installed.length + vsixInstalled.length + skipped.length + failed.length}/${this.vscodeExtensions.length})`;
        } catch (error) {
          logger.warn(`拡張機能 ${extension} のインストールに失敗:`, error.message);
          failed.push(extension);
          this.failedExtensions.push(extension);
        }
      }

      spinner.succeed(`拡張機能の移行が完了しました`);
      
      // 結果を表示
      console.log(chalk.green(`\n✅ 新規インストール: ${installed.length}個`));
      if (vsixInstalled.length > 0) {
        console.log(chalk.blue(`📦 VSIX経由インストール: ${vsixInstalled.length}個`));
      }
      console.log(chalk.yellow(`⏭️  スキップ (既存): ${skipped.length}個`));
      
      if (failed.length > 0) {
        console.log(chalk.red(`❌ 失敗: ${failed.length}個`));
        console.log(chalk.gray('失敗した拡張機能:'));
        failed.forEach(ext => console.log(chalk.gray(`  - ${ext}`)));
        
        // 失敗リストをファイルに保存
        await this.saveFailedExtensions();
        console.log(chalk.blue('\n💡 失敗した拡張機能を再試行するには:'));
        console.log(chalk.gray('   node index.js retry-failed'));
      }

    } catch (error) {
      spinner.fail('拡張機能の移行に失敗しました');
      throw error;
    }
  }

  /**
   * VS Codeの拡張機能一覧を取得
   */
  async getVSCodeExtensions() {
    try {
      const output = execSync('code --list-extensions', { encoding: 'utf8' });
      return output.trim().split('\n').filter(ext => ext.length > 0);
    } catch (error) {
      logger.error('VS Code拡張機能の取得に失敗:', error);
      return [];
    }
  }

  /**
   * Cursorの拡張機能一覧を取得
   */
  async getCursorExtensions() {
    try {
      const output = execSync(`${this.cursorCommand} --list-extensions`, { encoding: 'utf8' });
      return output.trim().split('\n').filter(ext => ext.length > 0);
    } catch (error) {
      logger.warn('Cursor拡張機能の取得に失敗:', error.message);
      return [];
    }
  }

  /**
   * 拡張機能をCursorにインストール
   */
  async installExtensionToCursor(extensionId) {
    try {
      const fullCommand = `${this.cursorCommand} --install-extension ${extensionId}`;
      
      execSync(fullCommand, { 
        stdio: 'pipe',
        encoding: 'utf8'
      });
      
    } catch (error) {
      throw new Error(`${extensionId} のインストールに失敗しました: ${error.message}`);
    }
  }

  /**
   * 設定の移行
   */
  async migrateSettings() {
    const spinner = ora('VS Codeの設定を移行中...').start();

    try {
      // VS Codeの設定を読み込み
      const vscodeSettingsPath = paths.getVSCodeSettingsPath();
      const cursorSettingsPath = paths.getCursorSettingsPath();

      if (!fs.existsSync(vscodeSettingsPath)) {
        spinner.warn('VS Codeの設定ファイルが見つかりません');
        return;
      }

      // 設定ディレクトリを作成
      const cursorConfigDir = path.dirname(cursorSettingsPath);
      if (!fs.existsSync(cursorConfigDir)) {
        fs.mkdirSync(cursorConfigDir, { recursive: true });
      }

      // 設定ファイルをコピー
      const vscodeSettings = fs.readFileSync(vscodeSettingsPath, 'utf8');
      fs.writeFileSync(cursorSettingsPath, vscodeSettings);

      // keybindingsの移行
      const vscodeKeybindingsPath = paths.getVSCodeKeybindingsPath();
      const cursorKeybindingsPath = paths.getCursorKeybindingsPath();

      if (fs.existsSync(vscodeKeybindingsPath)) {
        const vscodeKeybindings = fs.readFileSync(vscodeKeybindingsPath, 'utf8');
        fs.writeFileSync(cursorKeybindingsPath, vscodeKeybindings);
      }

      // snippetsの移行
      await this.migrateSnippets();

      spinner.succeed('設定の移行が完了しました');
      console.log(chalk.green('\n✅ 以下の設定が移行されました:'));
      console.log(chalk.gray('  - settings.json (ユーザー設定)'));
      console.log(chalk.gray('  - keybindings.json (キーバインド)'));
      console.log(chalk.gray('  - snippets (コードスニペット)'));

    } catch (error) {
      spinner.fail('設定の移行に失敗しました');
      throw error;
    }
  }

  /**
   * スニペットの移行
   */
  async migrateSnippets() {
    const vscodeSnippetsDir = paths.getVSCodeSnippetsPath();
    const cursorSnippetsDir = paths.getCursorSnippetsPath();

    if (!fs.existsSync(vscodeSnippetsDir)) {
      return;
    }

    // スニペットディレクトリを作成
    if (!fs.existsSync(cursorSnippetsDir)) {
      fs.mkdirSync(cursorSnippetsDir, { recursive: true });
    }

    // 全てのスニペットファイルをコピー
    const snippetFiles = fs.readdirSync(vscodeSnippetsDir);
    for (const file of snippetFiles) {
      if (file.endsWith('.json')) {
        const source = path.join(vscodeSnippetsDir, file);
        const dest = path.join(cursorSnippetsDir, file);
        fs.copyFileSync(source, dest);
      }
    }
  }

  /**
   * インストール状況を表示
   */
  async checkStatus() {
    await this.checkInstallations();
    
    // 拡張機能の数を表示
    try {
      const vscodeExts = await this.getVSCodeExtensions();
      const cursorExts = await this.getCursorExtensions();

      console.log(chalk.blue('\n📊 拡張機能の状況:'));
      console.log(`VS Code: ${chalk.cyan(vscodeExts.length)}個の拡張機能`);
      console.log(`Cursor: ${chalk.cyan(cursorExts.length)}個の拡張機能`);

      // 設定ファイルの存在確認
      console.log(chalk.blue('\n⚙️  設定ファイルの状況:'));
      const vscodeSettingsExists = fs.existsSync(paths.getVSCodeSettingsPath());
      const cursorSettingsExists = fs.existsSync(paths.getCursorSettingsPath());
      
      console.log(`VS Code settings.json: ${vscodeSettingsExists ? chalk.green('✅ あり') : chalk.red('❌ なし')}`);
      console.log(`Cursor settings.json: ${cursorSettingsExists ? chalk.green('✅ あり') : chalk.red('❌ なし')}`);

    } catch (error) {
      logger.error('ステータス確認中にエラーが発生しました:', error);
    }
  }

  /**
   * 失敗した拡張機能のリストをファイルに保存
   */
  async saveFailedExtensions() {
    if (this.failedExtensions.length === 0) return;

    try {
      const failedListPath = path.join(process.cwd(), 'failed-extensions.txt');
      const content = this.failedExtensions.join('\n');
      fs.writeFileSync(failedListPath, content);
      logger.info(`失敗した拡張機能のリストを保存: ${failedListPath}`);
    } catch (error) {
      logger.warn('失敗リストの保存に失敗:', error.message);
    }
  }

  /**
   * VSIXファイルから拡張機能をインストール
   */
  async installFromVSIXFile(vsixFilePath) {
    if (!this.vsixManager) {
      this.vsixManager = new VSIXManager(this.cursorCommand);
    }

    const spinner = ora(`VSIXファイルからインストール中: ${path.basename(vsixFilePath)}`).start();

    try {
      await this.checkInstallations();
      await this.vsixManager.installLocalVSIX(vsixFilePath);
      spinner.succeed(`VSIXインストール完了: ${path.basename(vsixFilePath)}`);
    } catch (error) {
      spinner.fail(`VSIXインストール失敗: ${error.message}`);
      throw error;
    }
  }

  /**
   * 失敗した拡張機能をVSIX経由でリトライ
   */
  async retryFailedExtensions(failedListFile) {
    if (!this.vsixManager) {
      this.vsixManager = new VSIXManager(this.cursorCommand);
    }

    await this.checkInstallations();

    let failedExtensions = [];

    // 失敗リストを読み込み
    if (failedListFile) {
      try {
        const content = fs.readFileSync(failedListFile, 'utf8');
        failedExtensions = content.trim().split('\n').filter(ext => ext.length > 0);
      } catch (error) {
        throw new Error(`失敗リストファイルの読み込みに失敗: ${error.message}`);
      }
    } else {
      // デフォルトのfailed-extensions.txtを使用
      const defaultPath = path.join(process.cwd(), 'failed-extensions.txt');
      try {
        if (fs.existsSync(defaultPath)) {
          const content = fs.readFileSync(defaultPath, 'utf8');
          failedExtensions = content.trim().split('\n').filter(ext => ext.length > 0);
        } else {
          throw new Error('failed-extensions.txt が見つかりません');
        }
      } catch (error) {
        throw new Error(`失敗リストファイルの読み込みに失敗: ${error.message}`);
      }
    }

    if (failedExtensions.length === 0) {
      console.log(chalk.yellow('リトライする拡張機能がありません。'));
      return;
    }

    console.log(chalk.blue(`🔄 ${failedExtensions.length}個の拡張機能をVSIX経由でリトライします`));

    const spinner = ora('VSIX経由でリトライ中...').start();
    const retrySuccess = [];
    const retryFailed = [];

    for (const extension of failedExtensions) {
      try {
        spinner.text = `VSIX経由でリトライ中: ${extension}...`;
        const success = await this.vsixManager.installExtensionViaVSIX(extension);
        if (success) {
          retrySuccess.push(extension);
          logger.success(`✅ リトライ成功: ${extension}`);
        } else {
          retryFailed.push(extension);
        }
      } catch (error) {
        retryFailed.push(extension);
        logger.warn(`リトライ失敗 (${extension}): ${error.message}`);
      }
    }

    spinner.succeed('リトライ処理が完了しました');

    // 結果表示
    console.log(chalk.green(`\n✅ リトライ成功: ${retrySuccess.length}個`));
    console.log(chalk.red(`❌ リトライ失敗: ${retryFailed.length}個`));

    if (retryFailed.length > 0) {
      console.log(chalk.gray('リトライでも失敗した拡張機能:'));
      retryFailed.forEach(ext => console.log(chalk.gray(`  - ${ext}`)));
    }
  }

  /**
   * 指定した拡張機能をVSIX経由でCursorにインストール
   */
  async installSpecificExtensions(extensions, options = {}) {
    if (!this.vsixManager) {
      this.vsixManager = new VSIXManager(this.cursorCommand);
    }

    await this.checkInstallations();

    // 拡張機能IDとURLを解析
    const parsedExtensions = await this.parseExtensionInputs(extensions);

    // 現在のCursor拡張機能を取得（強制インストールでない場合）
    let currentExtensions = [];
    if (!options.force) {
      currentExtensions = await this.getCursorExtensions();
    }

    console.log(chalk.blue(`\n📦 ${parsedExtensions.length}個の拡張機能をVSIX経由でインストールします:`));
    parsedExtensions.forEach(ext => {
      if (ext.type === 'url') {
        console.log(chalk.gray(`  - ${ext.id} (${chalk.blue('URL経由')})`));
      } else {
        console.log(chalk.gray(`  - ${ext.id}`));
      }
    });

    const spinner = ora('VSIX経由でインストール中...').start();
    const installed = [];
    const skipped = [];
    const failed = [];

    for (const extension of parsedExtensions) {
      try {
        // 既にインストールされているかチェック（強制インストールでない場合）
        if (!options.force && currentExtensions.includes(extension.id)) {
          skipped.push(extension.id);
          spinner.text = `スキップ (既存): ${extension.id}`;
          continue;
        }

        spinner.text = `VSIX経由でインストール中: ${extension.id}...`;
        
        let success = false;
        if (extension.type === 'url') {
          // URL経由でのインストール
          const result = await this.vsixManager.installExtensionFromUrl(extension.id, extension.url);
          success = result.success;
          if (!success && result.error) {
            logger.error(`インストール失敗 (${extension.id}): ${result.error}`);
          }
        } else {
          // 通常の拡張機能ID経由でのインストール
          success = await this.vsixManager.installExtensionViaVSIX(extension.id);
        }

        if (success) {
          installed.push(extension.id);
          logger.success(`✅ インストール成功: ${extension.id}`);
        } else {
          failed.push(extension.id);
          logger.warn(`❌ インストール失敗: ${extension.id}`);
        }
      } catch (error) {
        failed.push(extension.id);
        logger.warn(`インストール失敗 (${extension.id}): ${error.message}`);
      }
    }

    spinner.succeed('指定拡張機能のインストール処理が完了しました');

    // 結果表示
    console.log(chalk.green(`\n✅ インストール成功: ${installed.length}個`));
    if (skipped.length > 0) {
      console.log(chalk.yellow(`⏭️  スキップ (既存): ${skipped.length}個`));
    }
    
    if (failed.length > 0) {
      console.log(chalk.red(`❌ インストール失敗: ${failed.length}個`));
      console.log(chalk.gray('失敗した拡張機能:'));
      failed.forEach(ext => console.log(chalk.gray(`  - ${ext}`)));
    }

    if (installed.length > 0) {
      console.log(chalk.blue('\n💡 Cursorを再起動して変更を反映してください。'));
    }
  }

  /**
   * 拡張機能の入力値（ID/URL）を解析
   */
  async parseExtensionInputs(inputs) {
    const results = [];

    for (const input of inputs) {
      if (this.isMarketplaceUrl(input)) {
        // Marketplace URLの場合
        const extensionId = this.extractExtensionIdFromUrl(input);
        if (extensionId) {
          results.push({
            type: 'url',
            id: extensionId,
            url: input,
            originalInput: input
          });
        } else {
          logger.warn(`無効なMarketplace URL: ${input}`);
          results.push({
            type: 'invalid',
            id: input,
            originalInput: input
          });
        }
      } else {
        // 通常の拡張機能IDの場合
        results.push({
          type: 'id',
          id: input,
          originalInput: input
        });
      }
    }

    return results;
  }

  /**
   * Marketplace URLかどうかを判定
   */
  isMarketplaceUrl(input) {
    const marketplacePatterns = [
      /^https:\/\/marketplace\.visualstudio\.com\/items\?itemName=(.+)/i,
      /^https:\/\/marketplace\.visualstudio\.com\/items\/(.+)/i,
      /^vscode:extension\/(.+)/i
    ];

    return marketplacePatterns.some(pattern => pattern.test(input));
  }

  /**
   * Marketplace URLから拡張機能IDを抽出
   */
  extractExtensionIdFromUrl(url) {
    // https://marketplace.visualstudio.com/items?itemName=ms-python.python
    const itemNameMatch = url.match(/itemName=([^&]+)/i);
    if (itemNameMatch) {
      return decodeURIComponent(itemNameMatch[1]);
    }

    // https://marketplace.visualstudio.com/items/ms-python.python
    const itemsMatch = url.match(/\/items\/([^/?]+)/i);
    if (itemsMatch) {
      return decodeURIComponent(itemsMatch[1]);
    }

    // vscode:extension/ms-python.python
    const vscodeMatch = url.match(/vscode:extension\/(.+)/i);
    if (vscodeMatch) {
      return decodeURIComponent(vscodeMatch[1]);
    }

    return null;
  }
}

export const migrator = new VSCodeToCursorMigrator();