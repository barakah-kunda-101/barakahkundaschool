"""Start the bundled local school app and open it in the default browser."""
import os
import secrets
import shutil
import socket
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path


def app_root():
    return Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parent))


def prepare_local_data():
    data_dir = Path(os.environ.get('LOCALAPPDATA', Path.home())) / 'Barakah Kunda School' / 'BKS MIS'
    data_dir.mkdir(parents=True, exist_ok=True)
    os.environ['BKS_DATA_DIR'] = str(data_dir)
    static_dir = data_dir / 'static'
    bundled_static = app_root() / 'static'
    if not static_dir.exists() and bundled_static.exists():
        shutil.copytree(bundled_static, static_dir)
    os.environ['BKS_STATIC_DIR'] = str(static_dir)
    key_file = data_dir / 'secret.key'
    if not key_file.exists():
        key_file.write_text(secrets.token_hex(32), encoding='ascii')
    os.environ['SECRET_KEY'] = key_file.read_text(encoding='ascii').strip()
    os.environ['APP_ENV'] = 'desktop'
    db_file = data_dir / 'school.db'
    bundled_db = app_root() / 'instance' / 'school.db'
    if not db_file.exists() and bundled_db.exists():
        shutil.copy2(bundled_db, db_file)
    os.environ['DATABASE_URL'] = 'sqlite:///' + db_file.as_posix()
    return data_dir


def available_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def main():
    prepare_local_data()
    port = available_port()
    from waitress import serve
    from app import app

    threading.Thread(target=serve, kwargs={'app': app, 'host': '127.0.0.1', 'port': port}, daemon=True).start()
    url = f'http://127.0.0.1:{port}'
    for _ in range(60):
        try:
            with urllib.request.urlopen(url, timeout=1):
                break
        except Exception:
            time.sleep(0.5)
    else:
        raise RuntimeError('The school system did not start. Please contact your system administrator.')
    if os.environ.get('BKS_NO_BROWSER', '').lower() not in ('1', 'true', 'yes'):
        webbrowser.open(url)
    print('Barakah Kunda School MIS is running in your browser.')
    print(f'Address: {url}')
    print('Demo login: demo_admin / School123!')
    print('Keep this window open while you use the app. Press Ctrl+C to stop it.')
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print('School system stopped.')


if __name__ == '__main__':
    main()
