"""Console script entry point for `dingcode` / `uvx dingcode mcp`."""

import os
import sys


def main():
    pkg_dir = os.path.dirname(os.path.abspath(__file__))
    if pkg_dir not in sys.path:
        sys.path.insert(0, pkg_dir)
    import handoff  # noqa: E402

    raise SystemExit(handoff.main(sys.argv))


if __name__ == "__main__":
    main()
