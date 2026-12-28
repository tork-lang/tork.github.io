/* The site's navigation: the docs' table of contents, in reading order (high level to low level).
   Each page: [path under docs/<version>/ without .html, title, keywords].
   A page is docs/<version>/<path>.html, for example
   docs/0.3.0/start/first-program.html.
   A fourth item is the first version that has the page. */
window.TORK_VERSION = "0.3.0";
/* Versions that have a docs tree. Choosing one is stored for the whole site
   and every docs URL uses that segment: docs/<version>/<page>.html.
   The newest comes first. root is optional
   and only set when that version is hosted on another origin. */
window.TORK_VERSIONS = [
    { version: "0.3.0" },
    { version: "0.2.0" }
];
window.TORK_DOCS = [
    { title: "Getting started", pages: [
        ["index", "Introduction", "what is tork overview security sandbox hardening effects contracts encryption"],
        ["start/install", "Installing Tork", "build make cmake install editors vscode"],
        ["start/first-program", "Your first program", "hello run repl package"],
        ["start/tour", "A tour of Tork", "overview tour features"],
        ["start/from-swift", "Coming from Swift", "swift differences not in tork"],
        ["start/from-lua", "Coming from Lua and Luau", "lua luau differences local function end"]
    ] },
    { title: "The language", groups: [
        { title: "Basics", pages: [
            ["language/index", "Overview", "language overview cost parity"],
            ["language/syntax", "Syntax", "statements newlines semicolons comments keywords"],
            ["language/variables", "Variables and scope", "let var scope shadowing globals self"],
            ["language/numbers", "Numbers", "double int integer arithmetic division modulo"],
            ["language/strings", "Strings", "interpolation escapes raw multiline concatenation"],
            ["language/booleans-and-nil", "Booleans and nil", "true false nil truthiness and or"],
            ["language/operators", "Operators", "precedence arithmetic comparison logical"]
        ] },
        { title: "Collections", pages: [
            ["language/arrays", "Arrays", "array list index length insert remove"],
            ["language/dictionaries", "Dictionaries", "dictionary map table keys fields"],
            ["language/iterating", "Iterating", "for in enumerated pairs iterator"]
        ] },
        { title: "Control flow", pages: [
            ["language/conditionals", "Conditionals", "if else guard ternary"],
            ["language/loops", "Loops", "for while repeat range stride break continue"],
            ["language/switch", "Switch", "switch case pattern where default"],
            ["language/optionals", "Optionals", "optional chaining nil coalescing if let guard let"]
        ] },
        { title: "Functions", pages: [
            ["language/functions", "Defining functions", "func parameters labels defaults return discardableResult"],
            ["language/attributes-effects-contracts", "Attributes, effects and contracts", "pure nothrow bounded effect forbid requires ensures contracts safety"],
            ["language/varargs", "Variadic functions", "varargs ... select named pack"],
            ["language/multiple-results", "Multiple results", "tuple return destructuring"],
            ["language/closures", "Closures", "closure trailing $0 capture upvalue"],
            ["language/table-functions", "Functions in tables", "func a.b self method namespace"]
        ] },
        { title: "Types", pages: [
            ["language/types", "Types overview", "class enum overview"],
            ["language/classes", "Classes", "class record memberwise init inheritance override super"],
            ["language/structs", "Structs", "struct value copy mutating self equality memberwise", "0.3.0"],
            ["language/enums", "Enumerations", "enum case raw value associated values"],
            ["language/extensions", "Extensions", "extension add methods"],
            ["language/protocols", "Protocols", "protocol conformance requirements"],
            ["language/operator-methods", "Operator methods", "operator overloading metamethods description callAsFunction"],
            ["language/subscripts", "Subscripts and iteration", "subscript get set makeIterator __iter metatable fields"],
            ["language/deinit", "Deinitialization", "deinit finalizer"],
            ["language/type-checks", "Type checks and casts", "is as type check cast"],
            ["language/method-calls", "Method calls", "method call plain call implicit member self"]
        ] },
        { title: "Errors", pages: [
            ["language/throwing", "Throwing errors", "throw error throws"],
            ["language/catching", "Handling errors", "do catch try try? pcall xpcall"]
        ] },
        { title: "Concurrency", pages: [
            ["language/async-await", "async and await", "async await suspend"],
            ["language/tasks", "Tasks", "Task async let await results"],
            ["language/cancellation", "Cancellation", "cancel CancellationError isCancelled"],
            ["language/coroutines", "Coroutines", "coroutine yield resume wrap"]
        ] },
        { title: "Modules", pages: [
            ["language/modules", "Modules", "module file public private"],
            ["language/imports", "Imports", "import selective member require cycle alias"],
            ["language/torkrc", ".torkrc", "torkrc configuration aliases globals lint"]
        ] },
        { title: "Type annotations", pages: [
            ["language/annotations", "Type annotations", "type annotation syntax union optional"],
            ["language/generics", "Generics", "generic packs each constraint"],
            ["language/special-types", "Special types", "Any Unknown Never type func"]
        ] },
        { title: "Reference", pages: [
            ["language/lexical", "Lexical structure", "keywords literals escapes tokens"],
            ["language/grammar", "Grammar", "ebnf grammar"]
        ] }
    ] },
    { title: "Standard library", pages: [
        ["library/index", "Overview", "standard library libraries"],
        ["library/base", "Global functions", "print type typeName pairs pcall error assert select setMetatable getMetatable rawGet"],
        ["library/types", "Type values", "Int Double String Buffer convert initializer exactly radix format"],
        ["library/string", "String", "string methods substring split replacing uppercased bytes count trimmed hasPrefix format repeating"],
        ["library/patterns", "String patterns", "pattern firstMatch rangeOfFirstMatch matches replacingMatches captures character classes"],
        ["library/table", "Table methods", "append insert remove sort joined Array count map filter reduce dictionary contentsEqual"],

        ["library/integer", "Int", "integer 64-bit Int bits unsigned remainder"],
        ["library/bit32", "Bit32", "bit32 bitAnd bitOr bitXor shiftedLeft shiftedRight"],
        ["library/vector", "Vector", "vector float3 dot cross magnitude distance normalized"],
        ["library/buffer", "Buffer", "buffer bytes readUInt8 writeUInt8 packing copy fill"],
        ["library/utf8", "String UTF-8", "utf8 unicode unicodeScalars characters count byteOffset"],
        ["library/coroutine", "Coroutine", "coroutine create resume yield wrap status"],
        ["library/task", "Task", "Task sleep spawn delay await cancel"],
        ["library/os", "os", "os clock time date"],
        ["library/debug", "Debug", "debug info traceback"]
    ] },
    { title: "Batteries", groups: [
        { title: null, pages: [
            ["batteries/index", "Overview", "batteries optional libraries"],
            ["batteries/math", "Math", "math floor sqrt random shuffle shuffled randomElement generator matrix quaternion vector4 easing"],
            ["batteries/concurrency", "Concurrency", "taskgroup channel timer asyncstream"],
            ["batteries/io", "IO", "io async file readText writeText FileManager FileHandle MemoryStream BufferedReader BufferedWriter BinaryReader BinaryWriter wasm IORead IOWrite"],
            ["batteries/system", "System", "processes pipe environment arguments exit"]
        ] },
        { title: "Foundation", pages: [
            ["batteries/foundation", "Overview", "foundation set deque ordered dictionary data date json uuid path result"],
            ["batteries/foundation-collections", "Collections", "foundation set deque ordered dictionary"],
            ["batteries/foundation-data", "Data and dates", "foundation data date duration uuid bytes path"],
            ["batteries/json", "JSON", "foundation json encode decode null pretty JSONError"],
            ["batteries/foundation-utilities", "Formatters and Result", "foundation number date formatter result"]
        ] },
        { title: "Other batteries", pages: [
            ["batteries/testing", "Testing", "test expect"],
            ["batteries/logging", "Logging", "logger log levels"],
            ["batteries/inspect", "Inspect", "inspect dump"]
        ] }
    ] },
    { title: "The tork command", pages: [
        ["toolchain/index", "Overview", "tork command cli"],
        ["toolchain/run", "Running and the REPL", "tork run repl"],
        ["toolchain/packages", "Packages", "package manifest tork new types effect"],
        ["toolchain/build", "Building", "bytecode bundle c array strip symbolicate symbol-map profile encrypt mangle hardening"],
        ["toolchain/test", "Tests and benchmarks", "tork test tork bench"],
        ["toolchain/fmt", "Formatter", "tork fmt"],
        ["toolchain/lint", "Linter", "tork lint rules"],
        ["toolchain/check", "Type checker", "tork check gradual pure nothrow bounded effect forbid requires ensures contracts"],
        ["toolchain/editors", "Editors and the LSP", "lsp vscode language server"],
        ["toolchain/doc", "Documentation", "tork doc"],
        ["toolchain/debug", "Debugger", "tork debug breakpoints dap"],
        ["toolchain/disasm", "Disassembler", "tork disasm bytecode"]
    ] },
    { title: "Native code", groups: [
        { title: "Using it", pages: [
            ["native/index", "Overview", "aot native compile ahead of time build", "0.3.0"],
            ["native/performance", "Writing fast code", "performance speed struct typed array alloc forbid report tir emit-c", "0.3.0"],
            ["native/c-compilers", "C compilers", "cc clang gcc ftlc flags optimization level cflags", "0.3.0"],
            ["native/targets", "Targets and releases", "target kit doctor cross compile ios android wasm web console portable-c99 release modding", "0.3.0"]
        ] },
        { title: "Integrating it", pages: [
            ["native/game-engine", "Adding Tork to a game engine", "game engine unreal unity godot console cmake frame update plugin", "0.3.0"],
            ["native/c-interop", "Calling C, and being called", "extern header emit-header c api interop", "0.3.0"],
            ["native/hybrid", "Hot reload", "hybrid hot live reload modules tork_host", "0.3.0"]
        ] },
        { title: "How it works", pages: [
            ["native/architecture", "Architecture", "tir passes optimizer pipeline runtime abi gc coroutine", "0.3.0"],
            ["native/why-c", "Why it generates C", "tork2c c99 il2cpp llvm jit", "0.3.0"],
            ["native/backends", "Backends", "backend llvm native future tork2c interface", "0.3.0"]
        ] },
        { title: "Reference", pages: [
            ["native/reference", "Flags, messages and differences", "options flags errors environment variables limits differences vm", "0.3.0"]
        ] }
    ] },
    { title: "Embedding", pages: [
        ["embedding/index", "Overview", "embedding libtork host"],
        ["embedding/first-host", "Your first host", "host c minimal example"],
        ["embedding/c-api", "The C API", "c api stack functions bytecode_key strip"],
        ["embedding/from-lua", "Porting a Lua host", "lua c api lua_State port host"],
        ["embedding/from-luau", "Porting a Luau host", "luau sandbox userdata vector buffer interrupt"],
        ["embedding/userdata", "Userdata and bindings", "userdata bindings metatables"],
        ["embedding/sandbox", "Sandbox and interrupts", "sandbox interrupt memory limit security"],
        ["embedding/tasks", "Driving tasks", "tk_taskstep scheduler host operations"],
        ["embedding/configuration", "Building and configuration", "amalgamation TORK_NO TORK_PROFILE_HEADER profile encrypt configuration"]
    ] },
    { title: "Internals", pages: [
        ["internals/index", "Runtime design", "design goals budgets"],
        ["internals/values", "Values and memory", "values tags allocator"],
        ["internals/tables", "Tables", "tables hash array field caches"],
        ["internals/strings", "Strings", "interning strings"],
        ["internals/gc", "Garbage collector", "gc collector generational barriers"],
        ["internals/threads", "Threads and calls", "stacks frames coroutines errors"],
        ["internals/instructions", "Instruction set", "bytecode instructions interpreter"],
        ["internals/compiler", "Compiler", "compiler pipeline"],
        ["internals/bytecode-format", "Bytecode format", "file format tkb strip profile encrypt chacha20 flags"]
    ] }
];
