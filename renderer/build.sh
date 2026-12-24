#!/bin/sh
# Build the renderer. Needs clang++ (llvm-mingw) and Embree 4 unpacked in .tools (see README).
cd "$(dirname "$0")/.." && mkdir -p build
CXX=${CXX:-$(ls -d .tools/llvm/*/bin | head -1)/clang++}
"$CXX" -O3 -march=x86-64-v3 -ffast-math -fno-finite-math-only -std=c++20 -static -Wall -Wno-missing-field-initializers -I.tools/embree/include renderer/main.cpp .tools/embree/lib/embree4.lib -o build/wonders.exe
cp -u .tools/embree/bin/embree4.dll .tools/embree/bin/tbb12.dll build/
