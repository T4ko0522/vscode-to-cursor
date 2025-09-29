# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-09-29

### Added
- 🚀 Complete VS Code to Cursor migration tool
- 📦 VSIX fallback support for marketplace-unavailable extensions
- 🔄 Automatic retry mechanism for failed installations
- 🎯 Cross-platform support (Windows, macOS, Linux)
- ⚙️ Settings migration (settings.json, keybindings.json, snippets)
- 🔍 Intelligent Cursor detection across multiple paths
- 📊 Detailed progress reporting and status checking
- 🧹 Automatic cleanup of temporary files
- 💾 Local VSIX file installation support
- 📝 Failed extensions list saving and retry functionality

### Features
- CLI interface with comprehensive options
- Selective migration (extensions-only, settings-only)
- Test mode for development and debugging  
- Detailed logging with debug mode support
- Automatic VSIX download from VS Code Marketplace
- Non-destructive migration (existing settings preserved)
- Duplicate extension detection and skipping

### Commands
- `migrate` - Main migration command with multiple options
- `status` - Check VS Code and Cursor installation status
- `install-vsix` - Install extension from local VSIX file
- `retry-failed` - Retry failed extensions via VSIX

### Technical Details
- Node.js ES Modules support
- Optimized for performance and reliability
- Comprehensive error handling
- Cross-platform path resolution
- Streaming file operations for efficiency

## [Unreleased]

### Planned
- GUI interface
- Workspace settings migration  
- Custom theme migration
- Batch processing enhancements
- Configuration backup/restore