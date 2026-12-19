# Live desk copy (read only)

Copied 12/13/2026 from urbancanvasapparelco.com/desk/ (Hostinger u732570899). 189 live files.
This is the base for every Command Center clean-up step. The live site was not changed.

Left out on purpose:
- About 120 `.bak` backup files on the server.
- Images, sounds and zips (brand/, bg/, avatars/, app/, sounds/, posts-words.zip).
- `words.php`, `.htaccess` and the `api/` folder (server code; not readable over the web).
- `orlando.js` and `machine.js`: kept locally only, because they hold prospect contact lists and this repo is public.

## Clean-up findings

Not loaded by any other desk file (confirm, then archive):
brandbar.v1.js, cf-animate.js, cf-media.js, cf-tools.js, companion-face-v3.js, market.preview-tv.js,
pf-gallery.js, print-studio-preview.js, theme-pack-v3.js, vault-lib-preview.js, orlando.js (check: may load from api/).

Old and new versions side by side (the newer one is in use unless noted):
- cf-tools.js → cf-tools-n3.js · cf-media.js → cf-media-n6.js · cf-animate.js → cf-animate-n5.js
- theme-pack.js is in use (15 refs); theme-pack-v3.js is not.
- companion-face.js is in use; companion-face-v3.js is not.
- sidebar.js and sidebar-v2.js are both loaded; cf-help.js and cf-help-v2.js are both loaded (check which wins).
- connections-classic.html still linked from 2 places; connections.html from 6.
- studio.html (old Crown Studio) still linked from 8 places; studio/index.html (AI Creative Studio) from 31.

Note: these files are public on the live site. Anyone can download the prospect lists in orlando.js and machine.js
without signing in. Moving that data behind the signed-in API is on the clean-up list.

## Phase 2 clean-up done (12/13/2026)

On the live server, by a one-time locked script that deleted itself after running:
- 117 backup files (3.58 MB) zipped into `_backup_2026-12-13_desk-cleanup/desk-backup-files.zip` and removed from desk/.
- 10 unused files moved to `_backup_2026-12-13_desk-cleanup/unused-desk-files/` (mirrored here in `_archived-2026-12-13/`).
- orlando.js kept: the server file api/orlando.php still uses it.
- The archive folder is blocked from the web (403). To undo, copy any file back into desk/.

Tested before and after in demo mode, desktop and phone: no page errors, no missing files, 49 tabs both times.
Also checked: print-files, apps, word-quote-files, studio, content-studio, dstore, companion, academy, outreach, grant-machine.

Privacy note, corrected: orlando.js and machine.js hold church names with public phone numbers (public listings), not private data. Low risk.

## Phase 2 menu change live (12/19/2026)

Uploaded by a one-time locked script that pulled commit 9d02d5c from GitHub, checked each file's SHA-256, then deleted itself:
- navgroups.js and cc-config.js: 7 menus, 74 items (was 99). Backups on the server: navgroups.js.bak-20261213, cc-config.js.bak-20261213 (blocked from the web).
- registry.html and registry-data.js: new Registry page, 231 items, in Settings.
- The "📱 Social" link added by wall.js is hidden (a duplicate of Posts).

To undo: copy the two .bak-20261213 files back over navgroups.js and cc-config.js.

Live test, demo mode: all 74 items found, visible, and opening (tabs pressed, or link pages return 200). No page errors, no missing desk files. The Registry search works. The phone drawer opens.
