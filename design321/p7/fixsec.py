# -*- coding: utf-8 -*-
# Rewrites three long one-line blocks of sec.txt as lists / paragraphs (easier to read for the builder).
import io
P = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/p7/sec.txt'
txt = io.open(P, encoding='utf-8').read()
parts = txt.split('\n@@@ ')
head = parts[0]
assert head.startswith('@@@ ')
blocks = [head[4:]] + parts[1:]
d = []
for b in blocks:
    k, _, body = b.partition('\n')
    d.append([k.strip(), body.rstrip('\n')])
keys = [k for k, _ in d]
assert len(keys) == len(set(keys)), keys

NEW = {}
NEW['HAND'] = ('ML_HAND', u'''**What people must do once, by hand** (the app cannot do these for them; the owner is told in his summary):

1. Open Edit once on every plan that was changed in 3.2; until then the wrong sizes and counts stay in the bill.
2. Anyone who removed a team project because of the weak-signal fault joins it again with the invite link (the app cannot bring a removed link back).
3. For each room marked "Check type", look at it: choose the right type and fill its items again, or keep the type. The bill stays as it is until then.
4. The accountant looks once at old supplier payments made in the other currency (the rate saved with them was never used before 3.2.1, line 23) and corrects a wrong one with "Change rate".
5. After the app has taken a borrowed client link off a restored copy: open the original and press "Update now", so the client sees the right project again. Where the copy is the project really in use, make a new client link in it ("Create client link") and send that to the client.
6. Two cases the app cannot settle (decision 31). A copy that was restored into another person's account still holds the original's link: that person does not edit it and does not press "Turn off" in it (that would remove the client's page of the original too); they delete the copy (deleting a project leaves the client's page alone), and the original's manager presses "Update now". Two projects that hold one link and were both restored: decide which one is in use, delete the other or leave it unedited, and press "Update now" in the one in use.
7. A wall that 3.2 left slanted: delete it and draw it again. A window that 3.2 slid along its wall: drag it back. Merged rooms whose walls were moved after the damage: put a wall between them, or join them.
8. Before a project is switched to centre lines, everyone working on it must have version 3.2.1 or newer.''')

NEW['TEXTADDED'] = ('ML_TEXTADDED', u'''**Text added by the designer's corrections** (not in the readers' lists):

- "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." · "No access" (decision 21)
- "Still working - try again in a moment." (decision 22) · "Working…" (the fallback's sign, decision 5)
- "No connection" as a heading, with "This could not be opened. Try again when the signal returns." (decision 30)
- "Change" (the name of a refused entry whose kind has no name, decision 30)
- "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." (decision 14)
- "Undo takes this back while you stay in this project. The repair is made again the next time the app is loaded and this plan is opened in Edit." (the end of the repair message, decision 14)
- "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." · "inside faces: plan not turned into walls yet" · "{n} plans not turned into walls yet are on inside faces" · "{n} apartments not turned into walls yet are not counted" · "Plans that are not walls yet follow when they are opened in Edit." (decision 17)
- "These rooms in {apartment} could not be turned into walls without changing their size: {room names}. Nothing on this floor was changed." (a floor's conversion refused, decision 17)
- "Change rate" · "Supplier payment rate changed" · "Only the rate changes. The money paid stays as recorded." (decision 33)
- "Open the original project and press Update now, so the client sees the right project again." (added to the restored-copy message, decision 31)
- "Change type" · "Keep type" (decision 9)

In the Wall settings confirmation the readers' sentence "Everyone working on this project must have version 3.2." reads "… version 3.2.1 or newer." The second check's ending "Undo brings the plan back as it was until its walls are next changed." is withdrawn.''')

NEW['THIRDCHECK'] = ('ML_THIRDCHECK', u'''**The third check** (13 December 2026) was made by five independent readers: part A against the code; the plan decisions against the code and by trial; money and papers against the code and the saved demo papers; the room-name rule on 215 new names; and the owner's paper against this document. Their findings are saved in `design321/finalcheck/` (`paper`, `plan`, `partA`, `rooms` and `partBC`: each a `.jsonl` file with a readable `_show.txt` beside it), and the designer's ruling on each in `design321/finalcheck/RULINGS.md`. No finding was of the dangerous kind; 70 smaller points were saved (paper 13, plan 8, part A 16, room names 26, money and papers 7).

**Its limit, said plainly.** The money-and-papers reader was stopped by a usage limit after it had read lines 10, 24, 11, 23, 12, 13, 30 and 20, and then 31, 25, 22, 17, 70, 54, 18 and 26, against the code; the rest of its list was not read and it was not run again. And the corrections made after this check were written by the designer and **have not themselves been read by an independent reader yet**; one narrow check of the changed text is planned after the owner's answers, before he is asked to approve.

**Where the findings went.** Decisions 5 to 9, 14, 17, 18, 21, 23, 24, 27 and 28; the new decisions 29 to 35; section 2 (non-goals); section 8 (items 1, 2, 9, 13, 15, 17 and the new items 18 to 20); section 9; section 11; section 16; and the paragraphs "Designer's correction (third check)" at the top of lines 32, 8, 3, 6, 5, 1, 31, 10, 24, 23, 17, 20, 30, 16, 35, 39, 46, 43 and 57. **Not verified, added by this check:** whether the real server lets a member update, and not only add, a supplier payment (decision 33); and the fallback's wall-line rule (decision 5), which is tried with the trial of section 12, step 2.''')

out = []
for k, body in d:
    if k in NEW:
        k, body = NEW[k]
    out.append('@@@ ' + k + '\n' + body)
io.open(P, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print([x.split('\n')[0] for x in out])
