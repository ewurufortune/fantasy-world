"""Paints the baked-in place names out of the scene art, once.

The club, police and courthouse backdrops were rendered with Poppywood's names on them (VELOUR, POPPYWOOD POLICE
DEPARTMENT, COUNTY COURTHOUSE). Every city names those places differently, so the art carries a blank sign and the app
writes the city's own name on it (src/location-signs.tsx). Run from the repo root against the original art:
    python3 scripts/scene-signs/erase_signs.py
It edits the PNGs in place, so run it only on art that still has the old names.
"""
import cv2
import numpy as np

ROOT = 'assets/scene/locations/'


def load(path):
    im = cv2.imread(ROOT + path, cv2.IMREAD_UNCHANGED)
    return im


def save(path, im):
    cv2.imwrite(ROOT + path, im)


def inpaint(im, mask, radius=7):
    """Fills the masked pixels from their surroundings, keeping any alpha channel."""
    if im.shape[2] == 4:
        rgb = cv2.inpaint(np.ascontiguousarray(im[:, :, :3]), mask, radius, cv2.INPAINT_TELEA)
        return np.dstack([rgb, im[:, :, 3]])
    return cv2.inpaint(im, mask, radius, cv2.INPAINT_TELEA)


def box_mask(shape, box, test, grow):
    x0, y0, x1, y1 = box
    m = np.zeros(shape[:2], np.uint8)
    m[y0:y1, x0:x1] = test.astype(np.uint8) * 255
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow * 2 + 1, grow * 2 + 1))
    m = cv2.dilate(m, k)
    clip = np.zeros_like(m); clip[y0 - grow:y1 + grow, x0 - grow:x1 + grow] = 255
    return m & clip


def neon(path, box, grow=8, thresh=18, radius=9):
    """A pink neon word: its tubes and their glow are redder than the room around them (the beams are cyan)."""
    im = load(path)
    x0, y0, x1, y1 = box
    b, g, r = [im[y0:y1, x0:x1, i].astype(int) for i in range(3)]
    m = box_mask(im.shape, box, (r - g > thresh), grow)
    save(path, inpaint(im, m, radius))


def lettering(path, box, grow=3, delta=28, radius=5):
    """Dark lettering on a light wall or stone: darker than the wall around it."""
    im = load(path)
    x0, y0, x1, y1 = box
    gray = cv2.cvtColor(np.ascontiguousarray(im[:, :, :3]), cv2.COLOR_BGR2GRAY).astype(int)
    bg = cv2.medianBlur(cv2.cvtColor(np.ascontiguousarray(im[:, :, :3]), cv2.COLOR_BGR2GRAY), 31).astype(int)
    m = box_mask(im.shape, box, (bg - gray > delta)[y0:y1, x0:x1], grow)
    save(path, inpaint(im, m, radius))


def light_lettering(path, box, grow=3, delta=40, radius=5):
    """Light lettering on a darker panel: brighter than the panel around it."""
    im = load(path)
    x0, y0, x1, y1 = box
    gray = cv2.cvtColor(np.ascontiguousarray(im[:, :, :3]), cv2.COLOR_BGR2GRAY)
    bg = cv2.medianBlur(gray, 61).astype(int)
    m = box_mask(im.shape, box, (gray.astype(int) - bg > delta)[y0:y1, x0:x1], grow)
    save(path, inpaint(im, m, radius))


def bridge(path, box, band=4, across=False):
    """Rebuilds a band from the rows just above and below it, column by column. Right for lettering crossed by
    vertical shadows or light, which carry straight through."""
    im = load(path).astype(np.float32)
    x0, y0, x1, y1 = box
    if across:  # carry the plain dark on its left across, for a sign in a dark mirror with lights to its right
        left = im[y0:y1, x0 - band:x0].mean(axis=1, keepdims=True)
        im[y0:y1, x0:x1] = left
        save(path, np.clip(im, 0, 255).astype(np.uint8))
        return
    top = im[y0 - band:y0, x0:x1].mean(axis=0)
    bot = im[y1:y1 + band, x0:x1].mean(axis=0)
    t = np.linspace(0, 1, y1 - y0)[:, None, None]
    fill = top[None] * (1 - t) + bot[None] * t
    im[y0:y1, x0:x1] = fill
    save(path, np.clip(im, 0, 255).astype(np.uint8))


def board(path, box, color, edge, radius=10):
    """Covers a sign with a blank dark board for the app to write the city's name on."""
    im = load(path)
    x0, y0, x1, y1 = box
    over = im.copy()
    cv2.rectangle(over, (x0 + radius, y0), (x1 - radius, y1), color, -1)
    cv2.rectangle(over, (x0, y0 + radius), (x1, y1 - radius), color, -1)
    for cx, cy in ((x0 + radius, y0 + radius), (x1 - radius, y0 + radius), (x0 + radius, y1 - radius), (x1 - radius, y1 - radius)):
        cv2.circle(over, (cx, cy), radius, color, -1, cv2.LINE_AA)
    # A faint rim so it reads as a fitted sign and not a hole.
    cv2.rectangle(over, (x0 + 2, y0 + 2), (x1 - 2, y1 - 2), edge, 2, cv2.LINE_AA)
    save(path, over)


if __name__ == '__main__':
    BOARD = (34, 14, 30, 255)
    RIM = (90, 40, 85, 255)
    bridge('velour-floor/layer-4.png', (612, 62, 1334, 192))
    board('velour-vip/layer-4.png', (1135, 290, 1410, 372), BOARD, RIM)
    bridge('velour-vip/layer-4.png', (552, 324, 652, 424), band=3, across=True)
    # The floor's glossy reflections of the old sign and monogram.
    bridge('velour-vip/layer-3.png', (1140, 126, 1400, 192), band=3)
    bridge('velour-vip/layer-3.png', (562, 352, 668, 432), band=3, across=True)
    light_lettering('velour-floor/layer-2.png', (385, 130, 435, 185))
    lettering('police/layer-3.png', (748, 128, 1248, 162))
    bridge('courthouse-steps/layer-4.png', (740, 34, 1180, 76), band=3)
