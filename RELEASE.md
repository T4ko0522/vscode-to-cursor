# VS Code to Cursor - Release Notes

## Version 1.0.0 - Release Version

### 🚀 主要機能

- **完全自動移行**: VS Codeの拡張機能と設定を自動でCursorに移植
- **VSIXサポート**: マーケットプレースにない拡張機能もVSIX経由で自動インストール
- **インテリジェント検出**: Cursorの実行パスを自動で発見
- **フォールバック機能**: 通常インストール失敗時の自動VSIX代替
- **リトライ機能**: 失敗した拡張機能の後からの再インストール

### ✅ 移行対象

#### 拡張機能
- VS Codeにインストールされた全拡張機能
- マーケットプレース経由の自動インストール  
- VSIXファイル経由のフォールバックインストール
- 既存拡張機能の重複回避

#### 設定ファイル
- `settings.json` - ユーザー設定
- `keybindings.json` - キーボードショートカット
- `snippets/` - カスタムコードスニペット

### 🎯 使用方法

#### 基本的な移行
```bash
# 完全移行（拡張機能 + 設定）
npm run migrate

# VSIXフォールバック付き移行（推奨）
npm run migrate:vsix
```

#### 高度な機能
```bash
# 拡張機能のみ
node index.js migrate --extensions-only

# 設定のみ  
node index.js migrate --settings-only

# 失敗した拡張機能をリトライ
npm run retry

# VSIXファイルから直接インストール
node index.js install-vsix path/to/extension.vsix
```

### 🔧 システム要件

- Node.js 16.0.0以上
- VS Code (インストール済み、`code`コマンド利用可能)
- Cursor (インストール済み、https://cursor.sh)
- インターネット接続 (VSIX機能使用時)

### 🛡️ 安全機能

- **非破壊的**: 既存のCursor設定を上書きする前に確認
- **重複回避**: 既にインストール済みの拡張機能をスキップ
- **エラー処理**: 失敗した項目を記録し、後から個別対応可能
- **自動クリーンアップ**: 一時ファイルの自動削除

### 🔍 トラブルシューティング

#### よくある問題

**Cursorが見つからない**
```bash
# 診断実行
node index.js status
```

**拡張機能インストール失敗**
```bash
# VSIXでリトライ  
npm run retry
```

**設定の競合**
- 手動でCursor設定をバックアップしてから実行

### 📝 ファイル構成

```
vscode-to-cursor/
├── package.json              # プロジェクト設定
├── index.js                  # エントリーポイント  
├── src/
│   ├── index.js             # CLI インターフェース
│   ├── migrator.js          # メイン移行ロジック
│   └── utils/
│       ├── logger.js        # ログ出力
│       ├── paths.js         # パス管理
│       ├── cursor-detector.js # Cursor検出
│       └── vsix-manager.js  # VSIX機能
├── README.md                # 日本語ドキュメント
├── README.en.md             # English documentation
└── RELEASE.md               # このファイル
```

---

**ライセンス**: Apache-2.0  
**サポート**: [GitHub Issues](https://github.com/vscode-to-cursor/migrator/issues)  
**公式サイト**: https://github.com/vscode-to-cursor/migrator