p='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/mkdesign.py'
t=open(p).read()
def rep(a,b,count=1):
    global t
    n=t.count(a)
    assert n==count, ('expected %d, found %d: %s'%(count,n,a[:70]))
    t=t.replace(a,b)

# decision 26
rep('''25. **Translations are done part by part**, as soon as a part's wording is final, because some tests assert Arabic or Kurdish text; the pass at the end is the last sweep and the four-language crawl.''',
    '''25. **Translations are done part by part**, as soon as a part's wording is final, because some tests assert Arabic or Kurdish text; the pass at the end is the last sweep and the four-language crawl.
26. **Room names that hold a "hall" word** (line 16). The words that only mean "hall" (salon, hall, صالة, هۆڵ) are tried after the dining words, so "Dining hall", "صالة طعام", "صالة الطعام", "هۆڵی نانخواردن" and "Yemek salonu" are dining rooms; with the reader's order they would be typed as living rooms. Tried on the reader's 69 names: none of them changes (`design321/recheck/rt2.js`). The complete word lists are in section 11 and go to the owner to read.''')

# FIXNOTE 16
rep('''    16: "The Arabic, Kurdish and Turkish word lists (`design321/c-roles/rt.js`) are shown to the owner to read. Build with them as they stand and correct any word he changes.",''',
    '''    16: "(1) The complete word lists are printed in section 11 and shown to the owner to read (Arabic and Kurdish in his summary). Build with them as they stand and correct any word he changes. (2) Decision 26 changes the test order for the words that only mean \\"hall\\" (salon, hall, صالة, هۆڵ): they are tried after the dining words. The order is therefore: bathroom, kitchen, stair, balcony, corridor, store, living (all its other words), dining, living (the four hall words), office, bedroom. The unit table gains: 'Dining hall' -> dining, 'صالة طعام' -> dining, 'صالة الطعام' -> dining, 'هۆڵی نانخواردن' -> dining, 'Yemek salonu' -> dining, 'Salon' -> living, 'صالة' -> living, 'هۆڵ' -> living, 'Entrance hall' -> corridor, 'هۆڵی چوونەژوور' -> corridor.",''')

# section 11: the word lists
rep('''**"What's new" for 3.2.1** (draft; the builder may tighten the wording):''',
    '''**Room-name words for "Detect from name"** (line 16; pending the owner's reading). A name is tried against the types in this order and the first hit wins: bathroom, kitchen, staircase, balcony, corridor, store, living room (all its words except the four hall words), dining room, living room (the hall words: salon, hall, صالة, هۆڵ; decision 26), office, bedroom; no hit = Other. Words in Latin letters (English and Turkish) must begin a word of the name; Arabic and Kurdish words are matched anywhere in the name.

@@ROOMWORDS@@

**"What's new" for 3.2.1** (draft; the builder may tighten the wording):''')

# generator: read the data file and fill the placeholder
rep('''t2 = TOP2.replace('@@NSTR@@', str(nStr))''',
    '''RW = json.load(open(S + '/design321/roomwords.json'))
rw = ['| Type | English and Turkish | Arabic | Kurdish |', '|---|---|---|---|']
for r in RW:
    rw.append('| %s | %s | %s | %s |' % (r['label'], ', '.join(r['latin']), '، '.join(r['arabic']), '، '.join(r['kurdish'])))
t2 = TOP2.replace('@@ROOMWORDS@@', '\\n'.join(rw)).replace('@@NSTR@@', str(nStr))''')

# header date and status
rep("Owner: Bawar Abbas · Written 6 December 2026 · Status: **@@STATUS@@**",
    "Owner: Bawar Abbas · Written 6 December 2026, checked and corrected 13 December 2026 · Status: **@@STATUS@@**")
open(p,'w').write(t)
print('patched 3')
