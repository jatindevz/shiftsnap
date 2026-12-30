#!/usr/bin/env bash
set -eu
export NODE_ENV=production
if [ ! -f android/gradlew ]; then npx expo prebuild --platform android --no-install; fi
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon --max-workers=2 -Dorg.gradle.parallel=false '-Dorg.gradle.jvmargs=-Xmx1500m -XX:MaxMetaspaceSize=500m -XX:ActiveProcessorCount=3' -Pkotlin.compiler.execution.strategy=in-process --console=plain
mkdir -p ../artifacts
cp app/build/outputs/apk/release/app-release.apk ../artifacts/ShiftSnap.apk
