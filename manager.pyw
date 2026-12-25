import argparse
import base64
import ctypes
import json
import hashlib
import re
import mimetypes
import os
from pathlib import Path
import secrets
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
import webbrowser

from studio import shipped, baypack, blockpack, collection, installation

ROOT = Path(__file__).resolve().parent
LIMIT = 1048576
BUILDER_ENDPOINTS = {'/api/blocks/export', '/api/blocks/unpack', '/api/blocks/save',
                     '/api/scenes/export', '/api/scenes/unpack', '/api/scenes/wallpaper'} | collection.ENDPOINTS


def monitors():
    if os.name != 'nt':
        return []
    from ctypes import wintypes
    class MonitorInfo(ctypes.Structure):
        _fields_ = [('cbSize', wintypes.DWORD), ('rcMonitor', wintypes.RECT),
                    ('rcWork', wintypes.RECT), ('dwFlags', wintypes.DWORD),
                    ('szDevice', wintypes.WCHAR * 32)]
    user = ctypes.WinDLL('user32', use_last_error=True)
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except (AttributeError, OSError):
        pass
    result = []
    proc_type = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HANDLE, wintypes.HDC,
                                  ctypes.POINTER(wintypes.RECT), wintypes.LPARAM)
    user.GetMonitorInfoW.argtypes = [wintypes.HANDLE, ctypes.POINTER(MonitorInfo)]
    user.EnumDisplayMonitors.argtypes = [wintypes.HDC, ctypes.POINTER(wintypes.RECT), proc_type, wintypes.LPARAM]
    @proc_type
    def visit(handle, dc, rect, data):
        info = MonitorInfo()
        info.cbSize = ctypes.sizeof(info)
        if user.GetMonitorInfoW(handle, ctypes.byref(info)):
            r = info.rcMonitor
            label = f'{info.szDevice} ({r.right-r.left} × {r.bottom-r.top})'
            if info.dwFlags & 1:
                label += ' · основной'
            result.append({'id': f'{r.left},{r.top}', 'label': label,
                           'width': r.right - r.left, 'height': r.bottom - r.top})
        return True
    user.EnumDisplayMonitors(None, None, visit, 0)
    return result


def read_settings(root):
    try:
        content = (root / 'settings.local.js').read_text(encoding='utf-8').strip()
        if content.startswith('window.BaySettings(') and content.endswith(');'):
            value = json.loads(content[len('window.BaySettings('):-2])
            if isinstance(value, dict):
                value.pop('__monitors', None)
                value.pop('__rigs', None)
                value.pop('__blocks', None)
                return value
    except (OSError, ValueError):
        pass
    return {}


def write_settings(root, settings):
    data = 'window.BaySettings(' + json.dumps(settings, ensure_ascii=True, allow_nan=False, separators=(',', ':')) + ');\n'
    atomic_write(root, 'settings.local.js', data)


def atomic_write(root, filename, data):
    fd, name = tempfile.mkstemp(prefix='.bay-', suffix='.tmp', dir=root)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(name, root / filename)
    finally:
        try:
            os.unlink(name)
        except FileNotFoundError:
            pass


def pack_characters(root, target=None):
    folder = root / 'characters'
    if not folder.is_dir():
        return None
    files = {}
    downloads = {}
    for path in sorted(folder.iterdir()):
        if path.suffix.lower() not in ('.svg', '.baychar') or path.is_symlink() or not path.is_file():
            continue
        try:
            if path.stat().st_size > baypack.MAX_PACK:
                raise ValueError()
            if path.suffix.lower() == '.baychar':
                archive = path.read_bytes()
            else:
                svg = path.read_text(encoding='utf-8-sig')
                archive = baypack.pack(svg)
            files[path.name] = baypack.checked(archive)
            if not target:
                key = baypack.xml(files[path.name]).get('data-id')
                downloads.setdefault(key, base64.b64encode(archive).decode('ascii'))
        except Exception:
            files[path.name] = ''
    if not target:
        # Static editor resource, never loaded by the wallpaper.
        atomic_write(root, 'character-downloads.js', 'window.BayDownloads=' + json.dumps(downloads) + ';\n')
    payload = json.dumps(files, ensure_ascii=True, separators=(',', ':'))
    revision = hashlib.sha256(payload.encode()).hexdigest()[:16]
    data = 'window.BayRigs.load(' + payload + ', "' + revision + '");\n'
    atomic_write(target or root, 'characters.js', data)
    return revision


def block_bundle(root):
    catalog = blockpack.catalog(root)
    blocks = (catalog.blocks[key] for key in sorted(catalog.blocks))
    return blockpack.blocks_script(blocks, catalog.templates)


def pack_blocks(root, target=None, *, bundle=None):
    data, revision = bundle if bundle is not None else block_bundle(root)
    atomic_write(target or root, 'blocks.js', data)
    return revision


class StudioServer(ThreadingHTTPServer):
    # Edge opens parallel connections for editor scripts and the embedded landscape.
    # The default TCP backlog of five can drop a script during a cold Windows launch.
    request_queue_size = 64


def make_server(root=ROOT, installed=None):
    root = Path(root).resolve()
    installed = installation.find_installed(root) if installed is None else Path(installed).resolve()
    pack_characters(root)
    pack_blocks(root)
    builtins = shipped.prepare(root, atomic_write)
    token = secrets.token_urlsafe(32)
    lock = threading.Lock()
    activity = [time.monotonic()]
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def reply(self, status, data, mime='application/json; charset=utf-8'):
            if not isinstance(data, bytes):
                data = json.dumps(data, ensure_ascii=True).encode('utf-8')
            self.send_response(status)
            self.send_header('Content-Type', mime)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            self.wfile.write(data)

        def local_host(self):
            return self.headers.get('Host') == f'127.0.0.1:{self.server.server_port}'

        def authorized(self):
            supplied = self.headers.get('X-Bay-Token', '')
            origin = self.headers.get('Origin')
            if not self.local_host() or (origin and origin != f'http://127.0.0.1:{self.server.server_port}'):
                return False
            if not secrets.compare_digest(supplied.encode(), token.encode()):
                return False
            activity[0] = time.monotonic()
            return True

        def do_GET(self):
            if not self.local_host():
                return self.reply(403, {})
            path = unquote(urlsplit(self.path).path)
            if path == '/api/settings':
                if not self.authorized():
                    return self.reply(403, {})
                with lock:
                    return self.reply(200, {'settings': read_settings(root), 'monitors': monitors(), 'packs': 2})
            # The preview gets its profile via the authenticated settings API.
            # Do not expose local settings as a public script on the loopback server.
            if path == '/settings.local.js':
                return self.reply(200,b'window.BaySettings({});', 'application/javascript')
            if chr(92) in path or chr(0) in path or any(p in ('.', '..') or p.startswith('.') for p in path.split('/') if p):
                return self.reply(404, {})
            try:
                target = (root / path.lstrip('/')).resolve()
                target.relative_to(root)
                if target.name.lower().endswith('.local.js') or target.suffix.lower() not in {'.html', '.js', '.css', '.jpg'} or not target.is_file():
                    return self.reply(404, {})
                data = target.read_bytes()
            except (OSError, ValueError):
                return self.reply(404, {})
            return self.reply(200, data, mimetypes.guess_type(str(target))[0] or 'application/octet-stream')

        def builder_post(self, endpoint, data):
            if endpoint in collection.ENDPOINTS:
                # Import changes the Studio library. Applying it to live displays stays explicit.
                def refresh_library():
                    return {'revision': pack_blocks(root), 'rigs': pack_characters(root) or ''}

                result = collection.request(root, endpoint, data, refresh_library)
                if endpoint == '/api/packs/list' and builtins:
                    result['builtin'] = builtins
                if isinstance(result, bytes):
                    return self.reply(200, result, 'application/zip')
                return self.reply(200, result)
            if endpoint == '/api/blocks/unpack':
                archive = blockpack.decode_base64(data.get('archive'), blockpack.MAX_BLOCK)
                return self.reply(200, {'block': blockpack.unpack_block(archive)})
            if endpoint == '/api/blocks/export':
                return self.reply(200, blockpack.pack_block(data.get('block')), 'application/zip')
            if endpoint == '/api/blocks/save':
                batch = 'blocks' in data
                blockpack.require(data.keys() <= ({'blocks'} if batch else {'block', 'prior'}),
                                  'Неверный запрос на сохранение блока')

                def publish():
                    bundle = block_bundle(root)
                    revision = pack_blocks(root, bundle=bundle)
                    if installation.has_marker(installed):
                        try:
                            pack_blocks(root, installed, bundle=bundle)
                        except OSError:
                            pass
                    return revision

                blocks = data.get('blocks') if batch else [data.get('block')]
                saved, revision = blockpack.save_local(root, blocks, data.get('prior'), publish)
                result = {'blocks': saved} if batch else {'block': saved[0]}
                return self.reply(200, {**result, 'revision': revision})
            catalog = blockpack.catalog(root)
            if endpoint == '/api/scenes/export':
                archive = blockpack.pack_scene(data.get('project'), catalog.blocks, data.get('blocks', []))
                return self.reply(200, archive, 'application/zip')
            if endpoint == '/api/scenes/wallpaper':
                from studio import export_runtime
                blockpack.require(data.keys() <= {'project', 'blocks', 'include_characters'},
                                  'Неверный запрос на экспорт обоев')
                try:
                    archive = blockpack.pack_wallpaper(root, data.get('project'), catalog.blocks,
                                                       data.get('blocks', []),
                                                       include_characters=data.get('include_characters', []))
                except export_runtime.CharacterConsent as exc:
                    return self.reply(400, {'error': str(exc), 'required_characters': exc.characters})
                return self.reply(200, archive, 'application/zip')
            archive = blockpack.decode_base64(data.get('archive'), blockpack.MAX_SCENE)
            project, blocks = blockpack.unpack_scene(archive)
            project, blocks = blockpack.remap_scene(project, blocks, catalog.blocks, catalog.occupied)
            return self.reply(200, {'project': project, 'blocks': blocks})

        def do_POST(self):
            endpoint = urlsplit(self.path).path
            builder_request = endpoint in BUILDER_ENDPOINTS
            if not builder_request and endpoint not in ('/api/settings', '/api/character', '/api/unpack', '/api/export'):
                return self.reply(404, {})
            if not self.authorized():
                return self.reply(403, {})
            if self.headers.get_content_type() != 'application/json':
                return self.reply(415, {})
            try:
                try:
                    length = int(self.headers.get('Content-Length', '-1'))
                except ValueError:
                    return self.reply(400, {'error': 'Неверный размер запроса'} if builder_request else {})
                limit = blockpack.MAX_REQUEST if builder_request else LIMIT
                if endpoint in collection.ENDPOINTS:
                    limit = collection.MAX_REQUEST
                if length < 0 or length > limit:
                    return self.reply(413, {'error': 'Слишком большой запрос'} if builder_request else {})
                self.connection.settimeout(10)
                data = self.rfile.read(length)
                if len(data) != length:
                    return self.reply(400, {})
                settings = (blockpack.read_json(data) if builder_request else
                            json.loads(data, parse_constant=blockpack.invalid_constant))
                if not isinstance(settings, dict):
                    return self.reply(400, {})
                with lock:
                    if builder_request:
                        return self.builder_post(endpoint, settings)
                    if endpoint == '/api/unpack':
                        svg = baypack.checked(base64.b64decode(settings.get('archive',''), validate=True))
                        return self.reply(200, {'svg':svg})
                    if endpoint == '/api/export':
                        try:
                            pack = baypack.pack(settings['svg'])
                            baypack.checked(pack)
                        except Exception:
                            return self.reply(400, {})
                        return self.reply(200, pack, 'application/zip')
                    if endpoint == '/api/character':
                        key, svg = settings.get('id'), settings.get('svg')
                        if (not isinstance(key, str) or not re.fullmatch('[a-z][a-z0-9_-]{0,47}', key)
                                or not isinstance(svg, str) or len(svg.encode()) > 131072
                                or re.fullmatch('con|prn|aux|nul|com[0-9]|lpt[0-9]', key)):
                            return self.reply(400, {})
                        folder = root / 'characters'
                        folder.mkdir(exist_ok=True)
                        try:
                            package = baypack.pack(svg)
                            normal = baypack.checked(package)
                            if baypack.xml(normal).get('data-id') != key:
                                raise ValueError()
                        except Exception:
                            return self.reply(400, {})
                        path = folder / (key + '.baychar')
                        prior = settings.get('prior')
                        if prior is not None:
                            if (not key.startswith('own_') or path.is_symlink() or not path.is_file()
                                    or baypack.checked(path.read_bytes()) != prior):
                                return self.reply(409, {})
                            fd, temp = tempfile.mkstemp(dir=folder, suffix='.tmp')
                            try:
                                with os.fdopen(fd,'wb') as stream:
                                    stream.write(package)
                                os.replace(temp,path)
                            finally:
                                Path(temp).unlink(missing_ok=True)
                        else:
                            try:
                                with path.open('xb') as stream:
                                    stream.write(package)
                            except FileExistsError:
                                return self.reply(409, {})
                        pack_characters(root)
                        return self.reply(200, {'ok': True,'svg':normal})
                    settings.pop('__rigs', None)
                    settings.pop('__blocks', None)
                    settings.pop('__monitors', None)
                    stored = {**settings, '__monitors': monitors()}
                    revision = pack_characters(root)
                    if revision:
                        stored['__rigs'] = revision
                    bundle = block_bundle(root)
                    stored['__blocks'] = pack_blocks(root, bundle=bundle)
                    write_settings(root, stored)
                    synced = False
                    if installation.has_marker(installed):
                        try:
                            pack_characters(root, installed)
                            pack_blocks(root, installed, bundle=bundle)
                            write_settings(installed, stored)
                            synced = True
                        except OSError:
                            pass
                return self.reply(200, {'ok': True, 'installed': synced})
            except blockpack.Conflict as exc:
                return self.reply(409, {'error': str(exc)})
            except (ValueError, UnicodeError) as exc:
                return self.reply(400, {'error': str(exc)} if builder_request else {})
            except OSError:
                result = {'error': 'Не удалось прочитать или сохранить архив'} if builder_request else {'ok': False}
                return self.reply(500, result)

    server = StudioServer(('127.0.0.1', 0), Handler)
    server.daemon_threads = True
    server.panel_url = f'http://127.0.0.1:{server.server_port}/studio/editor.html?token={token}'
    def watch():
        while not server.finished.wait(1):
            if time.monotonic() - activity[0] >= 180:
                server.shutdown()
                return
    server.finished = threading.Event()
    server.watch = watch
    return server


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--pack', action='store_true')
    args = parser.parse_args()
    # Only create a neutral profile on a fresh checkout. Never replace user settings.
    try:
        with (ROOT / 'settings.local.js').open('x', encoding='utf-8') as profile:
            profile.write('window.BaySettings({});\n')
    except FileExistsError:
        pass
    if args.pack:
        pack_characters(ROOT)
        pack_blocks(ROOT)
        shipped.prepare(ROOT, atomic_write)
        return
    server = make_server()
    print(server.panel_url, flush=True)
    if not args.no_browser:
        webbrowser.open(server.panel_url)
    threading.Thread(target=server.watch, daemon=True).start()
    try:
        server.serve_forever(poll_interval=0.5)
    finally:
        server.finished.set()
        server.server_close()


if __name__ == '__main__':
    main()
