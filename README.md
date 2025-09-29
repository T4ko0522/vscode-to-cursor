# VS Code to Cursor

VS CodeからCursorへの移行を自動化するツールです。拡張機能と設定を簡単に移植できます。

## 🚀 機能

- ✅ **拡張機能の移行**: VS Codeにインストールされた全ての拡張機能をCursorに自動インストール
- ⚙️ **設定の移行**: ユーザー設定、キーバインド、コードスニペットを移植
- 📊 **インストール状況確認**: VS CodeとCursorの状況を確認
- 🎯 **選択的移行**: 拡張機能のみ、設定のみの移行も可能
- 📦 **VSIXサポート**: マーケットプレースにない拡張機能もVSIXファイルから自動インストール
- 🔄 **自動フォールバック**: インストール失敗時にVSIX経由で自動リトライ
- 🔍 **詳細なログ**: 移行プロセスの詳細な進捗表示

## 📦 インストール

### 前提条件

- Node.js 16.0.0以上
- VS Code がインストールされていること
- Cursor がインストールされていること ([https://cursor.com](https://cursor.com))

### ローカル実行

```bash
# リポジトリをクローン
git clone <repository-url>
cd vscode-to-cursor

# 依存関係をインストール
npm install

# 実行
npm run migrate
```

## 🎯 使用方法

### 基本的な使用方法

```bash
# 全ての移行を実行（拡張機能 + 設定）
npm run migrate
# または
node index.js migrate

# 確認をスキップして実行
node index.js migrate --yes

# VSIXフォールバック機能付きで実行（推奨）
npm run migrate:vsix
# または
node index.js migrate --vsix-fallback --yes
```

### 選択的移行

```bash
# 拡張機能のみを移行
npm run migrate:extensions
# または
node index.js migrate --extensions-only --yes

# 設定のみを移行
npm run migrate:settings
# または
node index.js migrate --settings-only --yes
```

### VSIX関連機能

```bash
# VSIXファイルから直接インストール
# Cursorに互換性がない拡張機能をインストールした場合は失敗します。
node index.js install-vsix path/to/extension.vsix

# 指定した拡張機能をVSIX経由でインストール
node index.js install-extension <拡張機能のidもしくはurl> 
# 例
npm run install-extension "ms-python.autopep8"
npm run install-extension "https://marketplace.visualstudio.com/items?itemName=ms-python.python"

# 前回失敗した拡張機能をVSIX経由でリトライ
npm run retry
# または
node index.js retry-failed

# カスタム失敗リストからリトライ
node index.js retry-failed --failed-list my-failed-list.txt
```

### ステータス確認

```bash
# インストール状況と現在の設定を確認
npm run status
# または
node index.js status
```

## 📋 移行される内容

### 拡張機能
- VS Codeにインストールされた全ての拡張機能
- 既にCursorにインストール済みの拡張機能はスキップ

### 設定
- `settings.json` - ユーザー設定
- `keybindings.json` - キーバインド設定
- `snippets/` - カスタムコードスニペット

## 🛠️ オプション

| オプション | 短縮形 | 説明 |
|-----------|-------|------|
| `--extensions-only` | `-e` | 拡張機能のみを移行 |
| `--settings-only` | `-s` | 設定のみを移行 |
| `--yes` | `-y` | 全ての確認をスキップ |
| `--vsix-fallback` | | マーケットプレースで失敗した場合、自動的にVSIXでリトライ |
| `--use-vsix` | | VSIX機能を有効にする |
| `--test` | `-t` | 最初の5個の拡張機能のみをテスト |
| `--debug` | `-d` | デバッグモードで実行 |

## 📁 対応するファイルパス

### Windows
- VS Code設定: `%APPDATA%\Code\User\`
- Cursor設定: `%APPDATA%\Cursor\User\`

## 🔧 トラブルシューティング

### VS Codeが見つからない場合
```
Error: VS Codeがインストールされていません
```
→ VS Codeがインストールされ、`code`コマンドが利用可能であることを確認してください。

### Cursorが見つからない場合
```
Error: Cursorがインストールされていません
```
→ [https://cursor.com](https://cursor.com) からCursorをダウンロード・インストールしてください。

### 拡張機能のインストールに失敗する場合
一部の拡張機能はCursorでサポートされていない可能性があります。失敗した拡張機能は手動でインストールするか、代替の拡張機能を探してください。

## 📝 実行例

```bash
$ npm run migrate:vsix

🚀 VS Code to Cursor 移行ツール
VS Codeの拡張機能と設定をCursorに移行します

✔ VS CodeとCursorのインストール状況を確認中...

📋 インストール状況:
VS Code: ✅ インストール済み
Cursor: ✅ インストール済み

✔ 拡張機能の移行が完了しました

✅ 新規インストール: 12個
📦 VSIX経由インストール: 3個
⏭️  スキップ (既存): 3個

✔ 設定の移行が完了しました

✅ 以下の設定が移行されました:
  - settings.json (ユーザー設定)
  - keybindings.json (キーバインド)
  - snippets (コードスニペット)

✅ VS CodeからCursorへの移行が正常に完了しました。
💡 Cursorを再起動して変更を反映してください。
```

## 🔄 VSIXフォールバック機能

マーケットプレースでインストールに失敗した拡張機能は、自動的にVSIXファイル経由でのインストールを試行します：

1. **自動ダウンロード**: VS Code MarketplaceからVSIXファイルを自動取得
2. **フォールバックインストール**: `cursor --install-extension path/to/extension.vsix`
3. **失敗リスト保存**: インストールに失敗した拡張機能を`failed-extensions.txt`に保存
4. **リトライ機能**: 後からVSIX経由での再インストールが可能

### 使用例

```bash
# VSIXフォールバック機能を有効にして移行
npm run migrate:vsix

# 失敗した拡張機能を手動でリトライ
npm run retry
```

## ⚠️ 注意事項

- 移行前に既存のCursor設定のバックアップを取ることを推奨します
- 一部の拡張機能はCursorでサポートされていない場合があります
- VSIXダウンロードにはインターネット接続が必要です
- 移行後はCursorを再起動して変更を反映してください

## 📄 ライセンス

[Apache 2.0](https://github.com/T4ko0522/vscode-to-cursor/blob/main/LICENSE)

```
Copyright 2025 T4ko0522

Licensed under the Apache License, Version 2.0 (the “License”);
you may not use this file except in compliance with the License.
You may obtain a copy of the License at
http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an “AS IS” BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.

See the License for the specific language governing permissions and
limitations under the License.
```

## 📞 サポート

問題が発生した場合は、[Issues](https://github.com/T4ko0522/vscode-to-cursor/issues)でお知らせください。