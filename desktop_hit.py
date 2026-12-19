"""Read-only hit test for Explorer desktop background, in physical pixels."""
import ctypes as c
from ctypes import wintypes as w

_user = c.WinDLL('user32')
_ole = c.OleDLL('ole32')
_msaa = c.WinDLL('oleacc')


def _bind(lib, name, result, *args):
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = result
    return fn


class _Variant(c.Structure):
    # VARIANT has an 8-byte header, followed by a union as large as two pointers.
    _fields_ = [('vt', w.WORD), ('reserved', w.WORD * 3), ('value', c.c_long), ('padding', c.c_byte * (2 * c.sizeof(c.c_void_p) - 4))]


_dpi = _bind(_user, 'SetThreadDpiAwarenessContext', c.c_void_p, c.c_void_p)
_at = _bind(_user, 'WindowFromPoint', w.HWND, w.POINT)
_parent = _bind(_user, 'GetParent', w.HWND, w.HWND)
_class = _bind(_user, 'GetClassNameW', c.c_int, w.HWND, w.LPWSTR, c.c_int)
_shell = _bind(_user, 'GetShellWindow', w.HWND)
_thread = _bind(_user, 'GetWindowThreadProcessId', w.DWORD, w.HWND, c.POINTER(w.DWORD))
_hit = _bind(_msaa, 'AccessibleObjectFromPoint', c.c_long, w.POINT, c.POINTER(c.c_void_p), c.POINTER(_Variant))
_clear = _bind(c.WinDLL('oleaut32'), 'VariantClear', c.c_long, c.POINTER(_Variant))
_init = _bind(_ole, 'CoInitializeEx', c.c_long, c.c_void_p, w.DWORD)
_done = _bind(_ole, 'CoUninitialize', None)
_release = c.WINFUNCTYPE(w.ULONG, c.c_void_p)
_role = c.WINFUNCTYPE(c.c_long, c.c_void_p, _Variant, c.POINTER(_Variant))


def _kind(hwnd):
    buf = c.create_unicode_buffer(64)
    return buf.value if hwnd and _class(hwnd, buf, len(buf)) else ''


def _pid(hwnd):
    pid = w.DWORD()
    return pid.value if hwnd and _thread(hwnd, c.byref(pid)) else 0


def _background(point):
    obj = c.c_void_p()
    child, role = _Variant(), _Variant()
    try:
        if _hit(point, c.byref(obj), c.byref(child)) != 0 or not obj:
            return False
        # A list item may be returned as a child ID or as a separate object.
        if child.vt != 3 or child.value:  # VT_I4, CHILDID_SELF
            return False
        table = c.cast(obj, c.POINTER(c.POINTER(c.c_void_p)))[0]
        status = _role(table[13])(obj, child, c.byref(role))  # IAccessible::get_accRole
        return status == 0 and role.vt == 3 and role.value == 0x21  # ROLE_SYSTEM_LIST
    finally:
        if obj:
            table = c.cast(obj, c.POINTER(c.POINTER(c.c_void_p)))[0]
            _release(table[2])(obj)
        _clear(c.byref(child))
        _clear(c.byref(role))


def is_blank(x, y):
    """True only on a positively identified blank section of Explorer's desktop."""
    if not all(type(n) is int and -(2**31) <= n < 2**31 for n in (x, y)):
        return False
    old = _dpi(-4)  # PER_MONITOR_AWARE_V2
    if not old:
        return False
    try:
        point = w.POINT(x, y)
        hwnd = _at(point)
        if _kind(hwnd) != 'SysListView32':
            return False
        view = _parent(hwnd)
        if _kind(view) != 'SHELLDLL_DefView' or _kind(_parent(view)) not in ('Progman', 'WorkerW'):
            return False
        pid = _pid(_shell())
        if not pid or pid != _pid(hwnd):
            return False
        if _init(None, 2) not in (0, 1):  # COINIT_APARTMENTTHREADED
            return False
        try:
            return _background(point) and _at(point) == hwnd
        finally:
            _done()
    except (OSError, ValueError, c.ArgumentError):
        return False
    finally:
        _dpi(old)
