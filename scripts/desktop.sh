#!/bin/bash
set -eu
npm run package
service=src-tauri/service
mkdir -p "$service"
cp target/cloudpath.jar "$service/"
# A small private Java runtime lets the app launch without a terminal.
if [ ! -x "$service/runtime/bin/java" ]; then
  jlink --add-modules java.se,jdk.unsupported,jdk.crypto.ec,jdk.zipfs,jdk.charsets,jdk.management --no-header-files --no-man-pages --strip-debug --output "$service/runtime"
fi
# jlink creates read-only notices. Tauri overwrites its copies on rebuild.
for notices in "$service/runtime/legal" src-tauri/target/release/service/runtime/legal; do
  if [ -d "$notices" ]; then
    find "$notices" -type f -exec chmod u+w {} +
  fi
done
node_modules/.bin/tauri build --bundles app
codesign --force --deep --sign - src-tauri/target/release/bundle/macos/CloudPath.app
