"""Isolated Grade 6 private reader batch."""
from pathlib import Path
import sys
from g2 import main

if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), grade=6)
