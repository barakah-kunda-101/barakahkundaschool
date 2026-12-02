"""Copy public static assets into the persistent hosting volume."""
import os
import shutil
from pathlib import Path


def main():
    app_root = Path(__file__).resolve().parent
    data_dir = Path(os.environ.get('BKS_DATA_DIR', '/data'))
    static_dir = Path(os.environ.get('BKS_STATIC_DIR', data_dir / 'static'))
    data_dir.mkdir(parents=True, exist_ok=True)
    static_dir.mkdir(parents=True, exist_ok=True)
    shutil.copytree(app_root / 'static', static_dir, dirs_exist_ok=True)
    (static_dir / 'uploads' / 'students').mkdir(parents=True, exist_ok=True)
    (static_dir / 'uploads' / 'events').mkdir(parents=True, exist_ok=True)
    print(f'Persistent app files prepared in {data_dir}')


if __name__ == '__main__':
    main()
