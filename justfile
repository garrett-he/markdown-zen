default:
    @just --list

# 开发预览
dev:
    npm run tauri dev

# 构建 macOS app（产物在 src-tauri/target/release/bundle/macos/）
build:
    npm run tauri build

# 只检查，不打包
check:
    npm run build
    cd src-tauri && cargo check

# 安装前端依赖
install:
    npm install

# 从 assets/icon.svg 重新生成图标（macOS 需 sips）
icon:
    sips -s format png -Z 1024 assets/icon.svg --out /tmp/icon-source.png
    npx tauri icon /tmp/icon-source.png
