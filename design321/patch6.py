#!/usr/bin/env python3
# Correction after the final check (13 Dec 2026): decision 14's "net" counted by lists alone and gave a false
# message when two rooms are joined, when an opened room is closed again and after the Room tool.
# The corrected rule is proved on 13 saves in design321/final/net_sim2.js.
import io
P='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/mkdesign.py'
s=io.open(P,encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:70])
    s=s.replace(old,new)

# 1. the Line 46 correction paragraph: the count
rep(r'''where n counts the openings that were on the plan before the save, were in no room's list as that room's own (an entry with their `wl` id and without side "other") and are in one after it. A door added to a shared wall is not counted, because it was not on the plan before; ordinary edits show nothing.''',
    r'''where n counts the doors and windows that the 3.2 rule had left out and this save adds: on the plan as it is stored before the save they get a room only through the fall-back by point, they are in no room's list as that room's own (an entry with their `wl` id and without side "other"), and after the save they are in one (decision 14; tried on 13 saves in `design321/final/net_sim2.js`). Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a shared wall, two rooms joined, a room opened and closed again.''')

# 2. the Line 46 correction paragraph: the test
rep(r'''add a door to a wall between two rooms: no message; Undo of the repair: 22 / 20.''',
    r'''add a door to a wall between two rooms: no message; join two rooms that each have a door or a window: no message; delete an outside wall of a room and draw it again: no message; Undo of the repair: 22 / 20. And the net by itself: after the plan has been checked in this page load, put the rooms' lists back as 3.2 saved them (22 / 20) and add a window: the message with 5, lists 24 / 24; the save after that: no message. Found while proving this, and left for 3.3 (section 2, non-goals): a room made with the Room tool gets the doors and windows of its walls only at the next save of that plan.''')

# 3. decision 14: the net
rep(r'''In the wrapper, before and after the save, the app notes which of the plan's own doors and windows are in a room's list as that room's own: an entry carrying the opening's `wl` id and no side "other" (typed entries and the neighbour's copy of a shared door are not looked at; `features30.js:224-227`). n = the openings that were on the plan before the save, were in no room's list then, and are in one after it. When n is above 0 it shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." A door added to a wall between two rooms was not on the plan before the save, so an ordinary edit shows nothing; `wlRepair` takes the same count for its own message and silences the net for its own save.''',
    r'''In the wrapper, before the save, the app works out which of the plan's own doors and windows the 3.2 rule had left out. It takes the plan as it is stored at that moment (its walls, its doors and windows, its rooms) and picks those that get no room by the edge rule (no room outline has an edge on their wall at their place), get one by line 46's fall-back by point, and are in no room's list as that room's own: an entry carrying the opening's `wl` id and no side "other" (typed entries and the neighbour's copy of a shared door are not looked at; `features30.js:224-227`). n = those of them that are in a room's list as its own after the save. When n is above 0 it shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a wall between two rooms (it was not on the plan before); two rooms joined (the second room is deleted before the save, `features30.js:126-135`, and its doors and windows pass to the first by the edge rule); a room opened and closed again; a room made with the Room tool, which gets the doors and windows of its walls at the next save of that plan, as today (`plMakeRoom`, `features27.js:284-298`, saves no plan; left for 3.3). An earlier wording counted by the lists alone (on the plan before, in no list then, in one after) and gave a false message in those last three cases. Both wordings were tried on 13 saves in `design321/final/net_sim2.js`; the one above is right on all 13. Two rare cases are written here so that nobody is surprised by them: after the Room tool, a door in a not-room-bounding wall inside the new room is counted at the next save (a true message: it belonged to no room); and when the first save of a plan whose lists 3.2 built is a Join, a left-out door that stood in the room that is deleted is added without being counted. `wlRepair` uses the same rule on the plan as it stands after its own steps (a) and (b), does not count again a door or window that it has itself put back on its wall (those are in b), and silences the net for its own save.''')

# 4. non-goals: the Room tool
rep(r'''- Imported wage payments whose date falls on a Saturday showing that whole week as paid (found beside line 12, `features12.js:89`): 3.3.''',
    r'''- Imported wage payments whose date falls on a Saturday showing that whole week as paid (found beside line 12, `features12.js:89`): 3.3.
- A room made with the Room tool getting the doors and windows of its walls into its list, and so into the bill, only at the next save of that plan (`plMakeRoom`, `features27.js:284-298`, creates the room with an empty list and saves no plan; found beside line 46 while proving decision 14): 3.3.''')

io.open(P,'w',encoding='utf-8').write(s)
print('patched',len(s),'chars')
