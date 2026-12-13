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
