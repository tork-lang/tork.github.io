/* SPDX-License-Identifier: Apache-2.0. Copyright (c) 2026 Erick Jung. */
/*
** The Playground's host, built to WebAssembly with emcc (docs/internals/repository.md).
** run(src) compiles and runs one program in a fresh state with the standard
** library, the task scheduler and the batteries `tork run` opens. print
** goes to stdout and errors to stderr, which the page shows. A program
** that never ends is stopped by the page, which ends the worker running it.
*/
#include <emscripten.h>
#include <stdio.h>
#include <string.h>

#include "tork.h"
#include "tork_lib.h"
#include "tork_foundation.h"
#include "tork_math.h"
#include "tork_concurrency.h"
#include "tork_logging.h"
#include "tork_inspect.h"
#include "tork_io.h"
#include "tork_system.h"
#include "tork_testing.h"

#define HEAP_LIMIT (256u << 20)

/* Drives the scheduler until no task can run (docs/library/task.md). The
   worker has nothing else to do, so it waits for timers by spinning. */
static void runtasks(tk_State *L)
{
    double t0 = emscripten_get_now(), next, until;
    while (tk_taskstep(L, (emscripten_get_now() - t0) / 1000, 0) > 0) {
        tork_io_poll(L, 0);
        next = tk_tasknext(L);
        if (next == 0)
            continue;
        if (next > 0) {
            until = emscripten_get_now() + next * 1000;
            while (emscripten_get_now() < until)
                ;
        } else if (tork_io_pending(L) == 0) {
            break;
        }
    }
}

/* 0 when the program ran, 1 when it failed to compile or raised an error. */
EMSCRIPTEN_KEEPALIVE int run(const char *src)
{
    tk_Config cfg;
    tk_State *L;
    int status;
    memset(&cfg, 0, sizeof cfg);
    cfg.hash_seed = (uint64_t)(emscripten_get_now() * 1000);
    cfg.heap_limit = HEAP_LIMIT;
    L = tk_newstate(NULL, NULL, &cfg);
    if (L == NULL) {
        fprintf(stderr, "playground: not enough memory\n");
        return 1;
    }
    tk_openlibs(L);
    tkL_openrequire(L);
    tork_open_math(L);
    tork_open_concurrency(L);
    tork_open_foundation(L);
    tork_open_logging(L);
    tork_open_inspect(L);
    tork_open_io(L);
    tork_open_system(L);
    tork_system_setarguments(L, 0, NULL);
    tork_open_testing(L);
    status = tk_loadstring(L, "=main.tork", src, strlen(src), TK_GLOBALSINDEX);
    if (status == TK_OK)
        status = tk_pcall(L, 0, 0, TK_NOHANDLER);
    if (status == TK_OK)
        runtasks(L);
    if (status != TK_OK) {
        const char *msg = tk_tostring(L, -1);
        fprintf(stderr, "%s\n", msg ? msg : "(error object is not a string)");
    }
    fflush(stdout);
    fflush(stderr);
    tk_close(L);
    return status == TK_OK ? 0 : 1;
}
