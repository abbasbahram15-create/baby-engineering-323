# Plan editor and 3D view — design (version 3.1)

Owner: Bawar Abbas · Written 1 December 2026 · Status: waiting for the owner's approval

## Why
Today the bill of quantities is built from rooms that are lists of numbers (length × width × height, or a traced outline). Nobody can see the building, rooms typed by hand have no position, and a wall between two rooms is easy to count twice — people avoid it by remembering to leave it out in one of the rooms. The owner wants to see the building in 3D, arrange rooms like in Revit, create halls from the space left between rooms, and let the app know which walls are shared so it counts them right by itself.

## Goals
1. **A plan view (2D) for editing** every apartment type and every floor: rooms as shapes, walls between them, doors and windows as gaps.
2. **A 3D view for looking**: the whole building, or one floor, one apartment or one room, chosen from the same tree as *Building & rooms* (project → floor → apartment → room). Turn, zoom, pan; works on a phone.
3. **Rooms from every source appear**: traced from DXF (AutoCAD), PDF or image (they already carry their outline and position) and typed by hand (placed in a row the first time, then dragged into place).
4. **Revit-style editing** in the plan, in an *Edit* mode:
   - select a room → drag it; select a wall → drag it (both rooms on either side follow);
   - **temporary dimensions** appear on whatever is selected (its length, and the distance to the nearest walls); click a number and type a new value — the plan moves to match;
   - **your own dimensions**: add a dimension between two walls; it stays on the plan and can be typed into the same way;
   - snapping to walls and to a 5 cm grid; *Undo / Redo* as elsewhere in the app.
5. **Halls from the space between rooms**: select the empty space bounded by rooms (or draw a rectangle) → *Make a room here* → choose its type (hall, corridor, lobby). It joins the bill of quantities like any room.
6. **Walls counted right, automatically** (owner's rule):
   - a wall's **body** (blockwork / concrete) is counted **once**;
   - its **finishes** (plaster, paint, tiles, skirting) are counted **per room, per face** — as today;
   - between two apartments a wall can be **single** or **double** (two leaves with a gap): project setting *Walls between apartments*, default **double**; any wall can be switched in Edit mode (thickness of each leaf, gap). A double wall's two bodies are counted separately; the faces inside the gap get no finish.
7. The **wall length per floor** for masonry items comes from the plan (each wall once, split by type: outside, inside, between apartments), instead of being typed by hand — when the user chooses *From plan* on the item.

## Non-goals (this version)
- Reading DWG (closed Autodesk format): the app keeps asking for DXF.
- Revit models: **stage 2** — import of IFC exported from Revit into the same 3D view. Designed separately.
- Editing in 3D (the 3D view only shows), structural calculation, MEP, stairs and slabs as objects, rendering/textures.

## Anti-goals (would make it a failure even if it works)
- Changing the quantities of a project that never opens the plan. Nothing changes until rooms are placed; wall dedupe and *From plan* lengths apply only to placed rooms / items switched to *From plan*.
- Losing a room's typed numbers: area, perimeter and openings stay the source of the finishes; moving a room never changes its size unless the user changes a dimension.
- A heavy app: the 3D library loads only when the 3D view is opened.

## How it works (decided)
- **Rooms stay the main thing** (the BOQ is built on them). The plan adds to each room: position (x, y in metres), rotation (0/90/180/270) and, for rectangles, the outline from length × width. Traced rooms keep their outline and get their drawing position.
- **Walls are worked out from the rooms**, the Revit way of seeing them: two room sides that face each other within a wall's thickness (up to 40 cm apart) are one shared wall; a side with nothing opposite is an outside wall (or faces a hall when one is made). Moving a shared wall moves both rooms' sides.
- **Two plan levels**: an *apartment plan* per apartment type (its rooms), and a *floor plan* per floor (its apartments placed as blocks, plus halls/lobbies/stairs space between them). Repeated apartments (Type A ×4) are four blocks on the floor plan; typical floors (×11) share one floor plan and are stacked in 3D.
- **Doors and windows** already belong to rooms; in the plan each gets a place along a wall (offset; default centred) and shows as a gap; in 3D as an opening.
- **3D** uses three.js (a standard 3D library, loaded from the approved library site only when needed). Walls are drawn as solid blocks with their thickness and the room height; floors as thin slabs; the top is left open so rooms are visible. Colour per apartment; the selected part is highlighted, the rest faded or hidden.
- **Where**: a new *Plan & 3D* view inside *Building & rooms* (button next to the tree), and the same tree drives what is shown.
- **Permissions**: editing needs the same right as editing rooms; the site app and read-only/admin/client views can look at 3D but not edit.
- **Languages**: all new words in English, Arabic, Kurdish and Turkish; plan and 3D work right-to-left.
- **Backups and old data**: plan positions are saved with the project and in backups; projects without positions open with rooms placed in a row.

## Left to the builder (sensible defaults, can be changed in settings)
- Default thicknesses: outside 20 cm, inside 10 cm, between apartments 2 × 10 cm with a 5 cm gap.
- Snap distance and grid (5 cm); temporary dimensions show the two nearest walls on each side.
- Which catalogue items are "wall body": the *Masonry* category (by length) and concrete walls; everything else on walls is a finish.
- The exact look of the editor (toolbar icons, colours), within the app's design.

## Testing
- Unit tests for the geometry: shared-wall detection (same apartment, two apartments, single/double), wall length per floor, hall detection from enclosed space, dimension edits moving the right sides.
- Browser tests: place rooms, drag, type a dimension, make a hall, switch a wall to double, check the bill (body once, finishes per room), 3D view opens with each filter, phone size, four languages, read-only views can't edit.
- Old projects unchanged (same quantities before and after).
- Guides: a new chapter in English, Arabic and Kurdish.
