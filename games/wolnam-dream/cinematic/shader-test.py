"""Optional actual GLES2 compiler/linker smoke test (Mesa surfaceless EGL).
Does not replace browser pixel/performance QA. No display or GPU required.
"""
import ctypes as C
import ctypes.util
import os
import re
from pathlib import Path

os.environ.setdefault("EGL_PLATFORM", "surfaceless")
EGL = C.CDLL(ctypes.util.find_library("EGL"))
GL = C.CDLL(ctypes.util.find_library("GLESv2"))
i, u, p, s = C.c_int, C.c_uint, C.c_void_p, C.c_char_p

def fn(lib, name, result, *args):
    f = getattr(lib, name)
    f.restype, f.argtypes = result, args
    return f

get_display = fn(EGL, "eglGetDisplay", p, p)
init = fn(EGL, "eglInitialize", u, p, C.POINTER(i), C.POINTER(i))
choose = fn(EGL, "eglChooseConfig", u, p, C.POINTER(i), C.POINTER(p), i, C.POINTER(i))
bind = fn(EGL, "eglBindAPI", u, u)
surface = fn(EGL, "eglCreatePbufferSurface", p, p, p, C.POINTER(i))
context = fn(EGL, "eglCreateContext", p, p, p, p, C.POINTER(i))
current = fn(EGL, "eglMakeCurrent", u, p, p, p, p)
terminate = fn(EGL, "eglTerminate", u, p)
destroy_context = fn(EGL, "eglDestroyContext", u, p, p)
destroy_surface = fn(EGL, "eglDestroySurface", u, p, p)

def attrs(*values):
    return (i * (len(values) + 1))(*values, 0x3038)  # EGL_NONE

d = get_display(None)
assert d and init(d, None, None), "EGL initialization failed"
c, count = p(), i()
assert choose(d, attrs(0x3033, 1, 0x3040, 4, 0x3024, 8, 0x3023, 8, 0x3022, 8),
              C.byref(c), 1, C.byref(count)) and count.value
assert bind(0x30A0), "EGL_OPENGL_ES_API"
sf = surface(d, c, attrs(0x3057, 16, 0x3056, 16))
ctx = context(d, c, None, attrs(0x3098, 2))
assert sf and ctx and current(d, sf, sf, ctx), "GLES2 context creation failed"
try:
    create_shader = fn(GL, "glCreateShader", u, u)
    source = fn(GL, "glShaderSource", None, u, i, C.POINTER(s), C.POINTER(i))
    compile_shader = fn(GL, "glCompileShader", None, u)
    shader_status = fn(GL, "glGetShaderiv", None, u, u, C.POINTER(i))
    shader_log = fn(GL, "glGetShaderInfoLog", None, u, i, C.POINTER(i), p)
    text = Path(__file__).with_name("travel.js").read_text()
    shaders = []
    for label, kind in (("VERT", 0x8B31), ("FRAG", 0x8B30)):
        code = re.search(r"const " + label + r"=`([\s\S]*?)`;", text).group(1).encode()
        sh = create_shader(kind)
        data = s(code)
        source(sh, 1, C.byref(data), None)
        compile_shader(sh)
        ok, n = i(), i()
        shader_status(sh, 0x8B81, C.byref(ok))
        shader_status(sh, 0x8B84, C.byref(n))
        log = C.create_string_buffer(max(1, n.value))
        shader_log(sh, len(log), None, log)
        assert ok.value, label + ": " + log.value.decode()
        shaders.append(sh)
    program = fn(GL, "glCreateProgram", u)()
    attach = fn(GL, "glAttachShader", None, u, u)
    for sh in shaders:
        attach(program, sh)
    fn(GL, "glLinkProgram", None, u)(program)
    ok, n = i(), i()
    status = fn(GL, "glGetProgramiv", None, u, u, C.POINTER(i))
    status(program, 0x8B82, C.byref(ok))
    status(program, 0x8B84, C.byref(n))
    log = C.create_string_buffer(max(1, n.value))
    fn(GL, "glGetProgramInfoLog", None, u, i, C.POINTER(i), p)(program, len(log), None, log)
    assert ok.value, log.value.decode()
    assert fn(GL,"glGetUniformLocation", i, u, s)(program,b"uIdleMotion") >= 0
    renderer = fn(GL, "glGetString", s, u)(0x1F01)
    print("GLES2 vertex+fragment shader compiled and linked:", renderer.decode())
    fn(GL, "glDeleteProgram", None, u)(program)
    for sh in shaders:
        fn(GL, "glDeleteShader", None, u)(sh)
finally:
    current(d, None, None, None)
    destroy_context(d, ctx)
    destroy_surface(d, sf)
    terminate(d)
