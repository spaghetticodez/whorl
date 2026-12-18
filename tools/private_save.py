"""Atomic private saves for WHORL. Only the store name is accepted on argv."""
import json
import os
from pathlib import Path
import secrets
import stat
import sys


def location(store):
    is_config = store == 'config'
    key = 'XDG_CONFIG_HOME' if is_config else 'XDG_STATE_HOME'
    base = Path(os.environ.get(key, ''))
    if not base.is_absolute() or base == Path('/'):
        base = Path.home() / ('.config' if is_config else '.local/state')
    name = {'config': 'spiral-launcher.json', 'usage': 'usage.json', 'cache': 'catalog-cache.json'}[store]
    return base / ('omarchy' if is_config else 'spiral-launcher'), name


def save(store, data):
    directory, name = location(store)
    if not isinstance(json.loads(data), dict):
        raise ValueError('invalid snapshot')
    # Only the child changes umask. Pin the destination directory across rename.
    os.umask(0o077)
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    parent = os.open(directory, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY)
    try:
        info = os.fstat(parent)
        if info.st_uid != os.getuid() or info.st_mode & 0o022:
            raise PermissionError('unsafe parent')
        if store != 'config' and stat.S_IMODE(info.st_mode) != 0o700:
            raise PermissionError('non-private state directory')
        try:
            current = os.stat(name, dir_fd=parent, follow_symlinks=False)
        except FileNotFoundError:
            pass
        else:
            if not stat.S_ISREG(current.st_mode) or current.st_uid != os.getuid() or current.st_nlink != 1:
                raise PermissionError('unsafe destination')
        temp = '.whorl-' + secrets.token_hex(16)
        fd = os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600, dir_fd=parent)
        try:
            with os.fdopen(fd, 'wb') as output:
                output.write(data)
                output.flush()
                os.fsync(output.fileno())
            os.replace(temp, name, src_dir_fd=parent, dst_dir_fd=parent)
        except BaseException:
            os.unlink(temp, dir_fd=parent)
            raise
    finally:
        os.close(parent)


if __name__ == '__main__':
    try:
        save(sys.argv[1], sys.stdin.buffer.read())
    except (OSError, ValueError, KeyError, IndexError, RecursionError):
        sys.exit(1)
