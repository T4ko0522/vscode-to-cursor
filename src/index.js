import { program } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { migrator } from './migrator.js';
import { logger } from './utils/logger.js';

program
  .name('vscode-to-cursor')
  .description('VS CodeからCursorへの移行ツール')
  .version('1.0.0');

program
  .command('migrate')
  .description('VS Codeの拡張機能と設定をCursorに移行します')
  .option('-e, --extensions-only', '拡張機能のみを移行')
  .option('-s, --settings-only', '設定のみを移行')
  .option('-y, --yes', '全ての確認をスキップ')
  .option('-t, --test', '最初の5個の拡張機能のみをテスト')
  .option('-d, --debug', 'デバッグモードで実行')
  .option('--use-vsix', 'インストール失敗時にVSIXファイルからの再試行を有効にする')
  .option('--vsix-fallback', 'マーケットプレースで失敗した場合、自動的にVSIXでリトライ')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🚀 VS Code to Cursor 移行ツール'));
      console.log(chalk.gray('VS Codeの拡張機能と設定をCursorに移行します\n'));

      // 確認プロンプト
      if (!options.yes) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'proceed',
            message: '移行を開始しますか？',
            default: true
          }
        ]);

        if (!answers.proceed) {
          console.log(chalk.yellow('移行をキャンセルしました。'));
          process.exit(0);
        }
      }

      const spinner = ora('移行を開始しています...').start();

      try {
        // デバッグモードの設定
        if (options.debug) {
          process.env.DEBUG = 'true';
        }

        await migrator.migrate({
          extensionsOnly: options.extensionsOnly,
          settingsOnly: options.settingsOnly,
          testMode: options.test,
          useVsix: options.useVsix,
          vsixFallback: options.vsixFallback
        });
        
        spinner.succeed(chalk.green('移行が完了しました！'));
        console.log(chalk.green('\n✅ VS CodeからCursorへの移行が正常に完了しました。'));
        console.log(chalk.blue('💡 Cursorを再起動して変更を反映してください。'));
      } catch (error) {
        spinner.fail('移行中にエラーが発生しました');
        logger.error('移行エラー:', error);
        process.exit(1);
      }
    } catch (error) {
      logger.error('予期しないエラー:', error);
      process.exit(1);
    }
  });

program
  .command('status')
  .description('VS CodeとCursorのインストール状況を確認')
  .action(async () => {
    try {
      console.log(chalk.blue.bold('📊 インストール状況'));
      await migrator.checkStatus();
    } catch (error) {
      logger.error('ステータス確認エラー:', error);
      process.exit(1);
    }
  });

program
  .command('install-vsix <file>')
  .description('VSIXファイルからCursorに拡張機能をインストール')
  .action(async (file) => {
    try {
      console.log(chalk.blue.bold('📦 VSIXインストール'));
      await migrator.installFromVSIXFile(file);
    } catch (error) {
      logger.error('VSIXインストールエラー:', error);
      process.exit(1);
    }
  });

program
  .command('retry-failed')
  .description('前回の移行で失敗した拡張機能をVSIXでリトライ')
  .option('-f, --failed-list <file>', '失敗した拡張機能のリストファイル')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🔄 失敗した拡張機能のリトライ'));
      await migrator.retryFailedExtensions(options.failedList);
    } catch (error) {
      logger.error('リトライエラー:', error);
      process.exit(1);
    }
  });

program
  .command('install-extension <extensions...>')
  .description('指定した拡張機能をVSIX経由でCursorにインストール')
  .option('-f, --force', '既にインストール済みでも強制的に再インストール')
  .action(async (extensions, options) => {
    try {
      console.log(chalk.blue.bold('📦 指定拡張機能のVSIXインストール'));
      await migrator.installSpecificExtensions(extensions, options);
    } catch (error) {
      logger.error('拡張機能インストールエラー:', error);
      process.exit(1);
    }
  });

program.parse();