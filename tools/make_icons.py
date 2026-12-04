"""
Draw the extension's toolbar icons: the ring mark in jade on a green-black rounded square.
Pure standard library, so it runs anywhere Python 3.12 does: python tools/make_icons.py
"""

import struct
import zlib
from pathlib import Path

ICON_SIZES = [16, 32, 48, 128]
OUT_DIR = Path(__file__).resolve().parent.parent / "extension" / "icons"
GROUND = (0x16, 0x1C, 0x1A)
RING = (0x9F, 0xC7, 0xB8)
# The ring's radii and the square's corner, as fractions of the icon's side; the ring follows the
# 24-unit mark in style.css (outer 10, inner 4.5), drawn a little smaller to leave a margin.
OUTER_RADIUS = 0.36
INNER_RADIUS = 0.162
CORNER_RADIUS = 0.22
# Samples per pixel along each axis, for smooth edges at 16px.
SAMPLES = 4


def drawIcon(size: int) -> bytes:
    """
    Draw one icon as RGBA rows.

    Parameters:
        Mandatory:
            - size (int): The icon's side in pixels, e.g. 16.
    Returns:
        bytes: PNG scanlines, each a filter byte (0) followed by size RGBA pixels.
    """

    rows = bytearray()

    for row in range(size):
        rows.append(0)

        for column in range(size):
            groundHits = 0
            ringHits = 0

            for sampleRow in range(SAMPLES):
                for sampleColumn in range(SAMPLES):
                    pointX = (column + (sampleColumn + 0.5) / SAMPLES) / size
                    pointY = (row + (sampleRow + 0.5) / SAMPLES) / size

                    if not isInsideRoundedSquare(pointX, pointY):
                        continue

                    groundHits += 1
                    distance = ((pointX - 0.5) ** 2 + (pointY - 0.5) ** 2) ** 0.5

                    if INNER_RADIUS <= distance <= OUTER_RADIUS:
                        ringHits += 1

            coverage = groundHits / SAMPLES**2
            ringShare = ringHits / groundHits if groundHits else 0
            colour = [round(ground + (ring - ground) * ringShare) for ground, ring in zip(GROUND, RING)]
            rows.extend((*colour, round(coverage * 255)))

    return bytes(rows)


def isInsideRoundedSquare(pointX: float, pointY: float) -> bool:
    """
    Whether a point in the unit square falls inside the icon's rounded square.

    Parameters:
        Mandatory:
            - pointX (float): 0 to 1, left to right.
            - pointY (float): 0 to 1, top to bottom.
    Returns:
        bool: True inside the shape.
    """

    cornerX = min(max(pointX, CORNER_RADIUS), 1 - CORNER_RADIUS)
    cornerY = min(max(pointY, CORNER_RADIUS), 1 - CORNER_RADIUS)

    return (pointX - cornerX) ** 2 + (pointY - cornerY) ** 2 <= CORNER_RADIUS**2


def writePNG(path: Path, size: int, scanlines: bytes) -> None:
    """
    Write RGBA scanlines as a PNG file.

    Parameters:
        Mandatory:
            - path (Path): Where to write it.
            - size (int): The image's side in pixels.
            - scanlines (bytes): What drawIcon returns.
    """

    def chunk(kind: bytes, payload: bytes) -> bytes:
        return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", zlib.crc32(kind + payload))

    header = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(scanlines, 9)) + chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    OUT_DIR.mkdir(parents = True, exist_ok = True)

    for eachSize in ICON_SIZES:
        writePNG(OUT_DIR / f"icon-{eachSize}.png", eachSize, drawIcon(eachSize))
        print(f"icon-{eachSize}.png")
