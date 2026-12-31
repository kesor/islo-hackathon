#!/usr/bin/env python3
"""Python entry point to the shared, dependency-free Node calculation."""
import os
import subprocess
import sys

if __name__ == '__main__':
    try:
        result = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cli.mjs'), *sys.argv[1:]], check=False)
        sys.exit(result.returncode)
    except OSError as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(2)
