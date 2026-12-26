#!/bin/sh
# SPDX-License-Identifier: Apache-2.0. Copyright (c) 2026 Erick Jung.
#
# Rebuilds the WebAssembly Playground (playground/tork.{js,wasm}) and
# 3D Engine Demo (demo/engine.{js,wasm}) from a local checkout of tork-lang/tork.
# All intermediate build files stay under build/wasm/ inside this repository.
#
# Usage:
#   ./scripts/build-wasm.sh [path/to/tork]   (default: ../tork)
set -eu

SITE=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TORK_REPO="${1:-$SITE/../tork}"
TORK_REPO=$(CDPATH= cd -- "$TORK_REPO" && pwd)

if [ ! -f "$TORK_REPO/libtork/include/tork.h" ]; then
    echo "build-wasm: '$TORK_REPO' does not look like a tork repository" >&2
    exit 1
fi
if ! command -v emcc >/dev/null 2>&1; then
    echo "build-wasm: emcc (Emscripten) is required" >&2
    exit 1
fi

WASM_BUILD="$SITE/build/wasm"
mkdir -p "$WASM_BUILD"
JOBS=$(sysctl -n hw.ncpu 2>/dev/null || nproc 2>/dev/null || echo 4)

echo "Building libtork + batteries for WebAssembly from $TORK_REPO..."
make -C "$TORK_REPO/libtork" -j"$JOBS" \
    CC=emcc AR=emar \
    CFLAGS="-O2 -fwasm-exceptions" \
    BUILD="$WASM_BUILD/libtork" all

make -C "$TORK_REPO/batteries" -j"$JOBS" \
    CC=emcc AR=emar \
    CFLAGS="-O2 -fwasm-exceptions" \
    BUILD="$WASM_BUILD/batteries" \
    NATIVE_EMBED="$WASM_BUILD/libtork/tools/embed" all

echo "Linking playground/tork.js + playground/tork.wasm..."
emcc -std=c99 -Wall -Wextra -pedantic -Werror -O2 -fwasm-exceptions \
    -sSUPPORT_LONGJMP=wasm \
    -sMODULARIZE=1 -sEXPORT_NAME=createTork \
    -sALLOW_MEMORY_GROWTH=1 \
    -sENVIRONMENT=web,worker,node \
    -sEXPORTED_RUNTIME_METHODS=cwrap \
    -I"$TORK_REPO/libtork/include" \
    -I"$TORK_REPO/batteries/foundation/include" \
    -I"$TORK_REPO/batteries/math/include" \
    -I"$TORK_REPO/batteries/concurrency/include" \
    -I"$TORK_REPO/batteries/logging/include" \
    -I"$TORK_REPO/batteries/inspect/include" \
    -I"$TORK_REPO/batteries/io/include" \
    -I"$TORK_REPO/batteries/system/include" \
    -I"$TORK_REPO/batteries/testing/include" \
    "$SITE/playground/host.c" \
    "$WASM_BUILD/batteries/libtork_foundation.a" \
    "$WASM_BUILD/batteries/libtork_math.a" \
    "$WASM_BUILD/batteries/libtork_concurrency.a" \
    "$WASM_BUILD/batteries/libtork_logging.a" \
    "$WASM_BUILD/batteries/libtork_inspect.a" \
    "$WASM_BUILD/batteries/libtork_io.a" \
    "$WASM_BUILD/batteries/libtork_system.a" \
    "$WASM_BUILD/batteries/libtork_testing.a" \
    "$WASM_BUILD/libtork/libtork.a" \
    -o "$SITE/playground/tork.js"

echo "Linking demo/engine.js + demo/engine.wasm..."
emcc -std=c99 -Wall -Wextra -pedantic -Werror -O2 -fwasm-exceptions \
    -sSUPPORT_LONGJMP=wasm \
    -sMODULARIZE=1 -sEXPORT_NAME=createTorkEngine \
    -sALLOW_MEMORY_GROWTH=0 -sINITIAL_MEMORY=33554432 \
    -sFILESYSTEM=0 -sENVIRONMENT=web,node \
    -sEXPORTED_RUNTIME_METHODS=cwrap,UTF8ToString,HEAPU8 \
    -I"$TORK_REPO/libtork/include" \
    -I"$TORK_REPO/batteries/math/include" \
    -I"$TORK_REPO/examples/common" \
    "$TORK_REPO/examples/embed-game-engine"/*.c \
    "$TORK_REPO/examples/common/live_editor.c" \
    "$WASM_BUILD/libtork/libtork.a" \
    "$WASM_BUILD/batteries/libtork_math.a" \
    -o "$SITE/demo/engine.js"

echo "Linking demo/swarm.js + demo/swarm.wasm..."
emcc -std=c99 -Wall -Wextra -pedantic -Werror -O2 -fwasm-exceptions \
    -sSUPPORT_LONGJMP=wasm \
    -sMODULARIZE=1 -sEXPORT_NAME=createTorkSwarm \
    -sALLOW_MEMORY_GROWTH=0 -sINITIAL_MEMORY=25165824 \
    -sFILESYSTEM=0 -sENVIRONMENT=web,node \
    -sEXPORTED_RUNTIME_METHODS=cwrap,UTF8ToString,HEAPF32 \
    -I"$TORK_REPO/libtork/include" \
    -I"$TORK_REPO/batteries/math/include" \
    "$TORK_REPO/examples/embed-gear-swarm/swarm.c" \
    "$WASM_BUILD/libtork/libtork.a" \
    "$WASM_BUILD/batteries/libtork_math.a" \
    -o "$SITE/demo/swarm.js"

echo "Linking demo/obby.js + demo/obby.wasm..."
emcc -std=c99 -Wall -Wextra -pedantic -Werror -O2 -fwasm-exceptions \
    -sSUPPORT_LONGJMP=wasm \
    -sMODULARIZE=1 -sEXPORT_NAME=createTorkObby \
    -sALLOW_MEMORY_GROWTH=0 -sINITIAL_MEMORY=25165824 \
    -sFILESYSTEM=0 -sENVIRONMENT=web,node \
    -sEXPORTED_RUNTIME_METHODS=cwrap,UTF8ToString,HEAPF32 \
    -I"$TORK_REPO/libtork/include" \
    -I"$TORK_REPO/batteries/math/include" \
    "$TORK_REPO/examples/embed-obby/obby.c" \
    "$WASM_BUILD/libtork/libtork.a" \
    "$WASM_BUILD/batteries/libtork_math.a" \
    -o "$SITE/demo/obby.js"

echo "Done:"
ls -lh "$SITE/playground/tork.js" "$SITE/playground/tork.wasm" "$SITE/demo/engine.js" "$SITE/demo/engine.wasm" "$SITE/demo/swarm.js" "$SITE/demo/swarm.wasm" "$SITE/demo/obby.js" "$SITE/demo/obby.wasm"
