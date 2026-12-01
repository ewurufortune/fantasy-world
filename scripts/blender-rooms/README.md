# Blender-built Classic rooms

Police station (booking room and cell), courtroom, courthouse steps, yacht deck and salon, and the jet cabin.
Each script builds the room in Blender, renders the empty room plus each furniture group (with the shadows it
casts), and writes the game layers to `assets/scene/locations/<room>/` in the painted rooms' format.

    pip install bpy pillow numpy        # Blender 5.x as a Python module
    python scripts/blender-rooms/police.py [booking|cell] [--quick]
    python scripts/blender-rooms/court.py [courtroom|steps]
    python scripts/blender-rooms/yacht.py [deck|salon]
    python scripts/blender-rooms/jet.py
    python scripts/blender-rooms/emit_ts.py police police-cell ...   # location-assets.ts entries

`--quick` renders at half size with few samples for checking layout. Previews and the per-room layer list
go to `outputs/blender-rooms/`. Camera: 1.4 m eye height, 30 mm lens, horizon at y 440, so a character at
size 0.98 stands with feet at about y 920.
