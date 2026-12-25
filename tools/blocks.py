"""Rebuild source-controlled block archives. User profiles are not inputs."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from content.bay import library

if __name__ == "__main__":
    library.scene()
    print(f"{len(library.blocks)} stock blocks, {len(library.layers)} layers")

    if (library.ROOT.parent / 'content/effects/library.py').is_file():
        from content.effects.library import blocks
        from studio.blockpack import pack_block
        for manifest in blocks():
            path = library.LIB / (manifest['id'] + '.bayblock')
            data = pack_block(manifest)
            if not path.exists() or path.read_bytes() != data:
                path.write_bytes(data)
