"""Approve only double clicks on Explorer's desktop. No hooks or network service."""
import ctypes as c
from ctypes import wintypes as w
from pathlib import Path
import time

from desktop_hit import is_blank

ROOT = Path(r'C:\Program Files\Wallpaper Engine\projects\myprojects\QuietBay')
user = c.WinDLL('user32')
user.GetAsyncKeyState.restype = c.c_short


def publish(tick):
    # Atomically replace a single confirmation. No names, coordinates or click history.
    temp = ROOT / 'lens.local.tmp'
    temp.write_text(f'window.BayLens.confirm({tick});', encoding='ascii')
    temp.replace(ROOT / 'lens.local.js')


def main():
    kernel = c.WinDLL('kernel32', use_last_error=True)
    kernel.CreateMutexW.restype = w.HANDLE
    mutex = kernel.CreateMutexW(None, False, r'Local\QuietBay.DesktopLens')
    if not mutex or c.get_last_error() == 183:
        return
    user.SetProcessDpiAwarenessContext(-4)
    first = None
    pressed = False
    point = w.POINT()
    while True:
        # Only sample the primary mouse button. No keyboard capture or global input hook.
        time.sleep(0.012)
        down = bool(user.GetAsyncKeyState(1) & 0x8000)
        if down == pressed:
            continue
        pressed = down
        if not down:
            continue
        previous, first = first, None
        if not user.GetPhysicalCursorPos(c.byref(point)):
            continue
        x, y = point.x, point.y
        tick = time.time_ns() // 1_000_000
        if not is_blank(x, y):
            continue
        if (previous and 0 < tick - previous[0] <= user.GetDoubleClickTime() + 14
                and abs(x - previous[1]) <= 5 and abs(y - previous[2]) <= 5):
            try:
                if (ROOT / '.quiet-bay').is_file():
                    publish(tick)
            except OSError:
                pass
        else:
            first = tick, x, y


if __name__ == '__main__':
    main()
