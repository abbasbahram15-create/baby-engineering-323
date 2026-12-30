DONE 25 Dec 2026, 17:36 UTC. App 1798220149-819d, guides 1798220250-6a88, owner page 1798221570-ddf4. See audit33/STATE.md.

# Release of 3.2.3: steps, only after his word (checked against the live state on 25 Dec 2026, 16:10 UTC)
Live now: app version 1798001113-a27e, declaration = `live_2026_12_23`; guides version 1798001128-6229, 10 files. Not between 21:00 and 24:00 UTC if it can wait.
1. read_declaration (slug 9ef2a414-635c-4ae7-bc5a-3a2ae3206a95): must equal `live_2026_12_23` in declaration.json (contract 0.2.96, read public). Different: stop and look.
2. get_artifact + list_files (live version, sha of index.html must be 1056099149a7b234e25c72197ea949d4a742945a9a3807f0f615b05f2a2592bb).
3. Only if he chose the lock: declare_capabilities with `new_323` (whole declaration), base_version = live, shared_live "public", artifact_title "B.A.B.Y Engineering". It publishes a version with the old page and the new rules.
4. list_files again (new base version), then publish_files index.html = release323/index.html (frame + protected page + end), shared_live "public", artifact_title. list_files: sha256 must be 3f082e29183009d040b2d9ed8931c42b6a28b9fca9193e4953cebe6e84f6691c.
5. db_rules_get: 10 rules (8 without the lock). db_get asLevel "view" on t/none/x/meta and w/none/x and sh/none/x: t and w refused, sh answered with "not found".
6. Guides (slug e608e41e-3857-4bc2-ba6d-d534fcae9bb3, artifact_title "B.A.B.Y Engineering Guides", shared_live "public"): publish_files with the seven files of release323/guides under the same names; remove the three BABY-Engineering-What-Changed-3.2.2*.pdf; ar.jpg, ckb.jpg, user.jpg stay. list_files: index.html must be c04ffb74fb471f35bb7622b1455ca7ff4b999a2e67d2ca728fb5676d3cccbc2e.
7. Owner's page: STATE=online python3 fill.py && python3 build.py, new version of the page. STATE.md, safe copy.
Way back: publish_files release322/index.html on the newest version; the two new rules may stay (3.2.2 reads t/ and w/ only for contributors too).
