# VS Code to Cursor Migrator

A comprehensive tool to automate complete migration from VS Code to Cursor, including extensions, settings, and VSIX support.

## 🚀 Features

- ✅ **Extension Migration**: Automatically install all VS Code extensions to Cursor
- ⚙️ **Settings Migration**: Transfer user settings, keybindings, and code snippets
- 📊 **Installation Status Check**: Verify VS Code and Cursor installation status
- 🎯 **Selective Migration**: Migrate only extensions or only settings
- 📦 **VSIX Support**: Auto-install extensions unavailable in marketplace via VSIX files
- � **Auto Fallback**: Automatically retry with VSIX when marketplace installation fails
- 🔍 **Detailed Logging**: Comprehensive progress reporting and debugging

## 📦 Installation

### Prerequisites

- Node.js 16.0.0 or higher
- VS Code installed and available
- Cursor installed ([https://cursor.com](https://cursor.com))

### Local Installation

```bash
# Clone the repository
git clone <repository-url>
cd vscode-to-cursor

# Install dependencies
npm install

# Run migration
npm run migrate
```

## 🎯 Usage

### Basic Usage

```bash
# Complete migration (extensions + settings)
npm run migrate
# or
node index.js migrate

# Skip confirmations
node index.js migrate --yes

# With VSIX fallback (Recommended)
npm run migrate:vsix
# or
node index.js migrate --vsix-fallback --yes
```

### Selective Migration

```bash
# Extensions only
npm run migrate:extensions
# or
node index.js migrate --extensions-only --yes

# Settings only
npm run migrate:settings
# or
node index.js migrate --settings-only --yes
```

### VSIX Features

```bash
# Install directly from VSIX file
node index.js install-vsix path/to/extension.vsix

# Retry failed extensions via VSIX
npm run retry
# or
node index.js retry-failed

# Retry from custom failed list
node index.js retry-failed --failed-list my-failed-list.txt
```

### Status Check

```bash
# Check installation status and current settings
npm run status
# or
node index.js status
```

## 📋 What Gets Migrated

### Extensions
- All VS Code installed extensions
- Skips extensions already installed in Cursor
- Auto-retry failed installations via VSIX

### Settings
- `settings.json` - User settings
- `keybindings.json` - Keyboard shortcuts  
- `snippets/` - Custom code snippets

## 🛠️ Options

| Option | Short | Description |
|--------|-------|-------------|
| `--extensions-only` | `-e` | Migrate extensions only |
| `--settings-only` | `-s` | Migrate settings only |
| `--yes` | `-y` | Skip all confirmations |
| `--vsix-fallback` | | Auto-retry with VSIX when marketplace fails |
| `--use-vsix` | | Enable VSIX functionality |
| `--test` | `-t` | Test with first 5 extensions only |
| `--debug` | `-d` | Run in debug mode |

## 📁 Supported File Paths

### Windows
- VS Code settings: `%APPDATA%\Code\User\`
- Cursor settings: `%APPDATA%\Cursor\User\`

### macOS
- VS Code settings: `~/Library/Application Support/Code/User/`
- Cursor settings: `~/Library/Application Support/Cursor/User/`

### Linux
- VS Code settings: `~/.config/Code/User/`
- Cursor settings: `~/.config/Cursor/User/`

## 🔧 Troubleshooting

### VS Code Not Found
```
Error: VS Code is not installed
```
→ Ensure VS Code is installed and `code` command is available.

### Cursor Not Found
```
Error: Cursor is not installed
```
→ Download and install Cursor from [https://cursor.com](https://cursor.com).

### Extension Installation Failures
Some extensions may not be supported by Cursor. Failed extensions can be manually installed or alternatives can be found.

## 🔄 VSIX Fallback Feature

When extensions fail to install from the marketplace, the tool automatically attempts installation via VSIX files:

1. **Auto Download**: Automatically fetch VSIX files from VS Code Marketplace
2. **Fallback Installation**: `cursor --install-extension path/to/extension.vsix`
3. **Failed List Save**: Save failed extensions to `failed-extensions.txt`
4. **Retry Feature**: Retry installations via VSIX later

### Usage Example

```bash
# Migration with VSIX fallback enabled
npm run migrate:vsix

# Manual retry of failed extensions
npm run retry
```

## ⚠️ Notes

- Recommended to backup existing Cursor settings before migration
- Some extensions may not be supported by Cursor
- Internet connection required for VSIX downloads
- Restart Cursor after migration to apply changes

## 📄 License

[Apache 2.0](https://github.com/T4ko0522/vscode-to-cursor/blob/main/LICENSE)

```
Copyright 2025 T4ko0522

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at
http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.

See the License for the specific language governing permissions and
limitations under the License.
```

## 📞 Support

If you encounter any issues, please report them at [Issues](https://github.com/T4ko0522/vscode-to-cursor/issues).