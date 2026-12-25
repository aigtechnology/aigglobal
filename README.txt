AIG CORPORATE WEBSITE V6 — RESPONSIVE NAVIGATION AND BRANDING
Advanced Innovative Global Technologies Private Limited
Engineering the Future. Transforming the World.

OPEN
Extract the ZIP and open website/index.html in Chrome or another modern browser.
CONTACT DETAILS
Open tools/contact-editor.html after extracting the entire ZIP. The current contact details load automatically. Edit and click Download contact-data.js. Replace website/assets/contact-data.js with the download. On first deployment upload the updated website folder. For later contact edits replace only assets/contact-data.js on your server. Do not publish tools/. Empty fields are hidden. The AIG Care email and website also update the related footer and business links.

DESIGN
- Custom animated abstract technology globe; it does not represent real AIG locations.
- Desktop: scroll-linked three-chapter card deck with cinematic depth and image motion. Mobile/tablet: one lightweight, opaque horizontal rail with compositor-friendly snap-to-chapter transitions and no overlapping text. The card always settles at its complete position.
- Phone globe uses a lower render resolution, fewer mesh/dot samples and approximately 30 FPS; desktop retains the richer effect. Scroll layout geometry is cached and refreshed only when layout changes.
- Use vertical scrolling, horizontal swipes on touchscreens, previous/next arrows, or tap a chapter title.
- Very short viewports and reduced-motion preferences receive the readable, stacked fallback.
- Scroll-linked hero motion, reveal animations, logo entrances and a premium charcoal/blue colour palette.
- Reduced-motion system preference disables motion-heavy effects.
- The supplied transparent corporate logo (AIG_Global_Transparent_20K.webp) is used without changing its bytes. Business logos use transparent, cropped web renditions of the existing assets; no redraw. The light-neutral footer and business-brand areas retain the dark lettering's contrast without solid logo tiles.
- Interactive business capability panels, search, leadership and team profiles. Each individual profile card reveals on scroll; desktops also get subtle hover lift and photo zoom.
- All previous generated building/showroom/technician photographs are removed.

PHOTOGRAPHY
Only genuine, generic technology photography is used. These are not photographs of AIG assets, premises or employees.
Computer Motherboard Closeup — Lenharth Systems, CC0 1.0:
https://commons.wikimedia.org/wiki/File:Computer_Motherboard_Closeup.jpg
Laptop in close-up — Seth Schwiet, CC0 1.0:
https://commons.wikimedia.org/wiki/File:Laptop_in_close-up_(Unsplash).jpg
The photographs have been embedded at the retrieved preview resolution; the webpage uses display cropping and dark overlays.

TEAM PROFILES
Open tools/team-editor.html from within the extracted folder.
Add, edit or remove directors and team members, with real names, roles, biographies and authorized photos.
Photos: JPEG, PNG or WebP, up to 5 MB each.
Select Download profile data. Replace website/assets/team-data.js with the downloaded file and reload the website.
The tool is an offline editor, not a live admin panel or server-side CMS.
Keep the tools directory outside the public website folder.

DEPLOYMENT
Copy only the website/ contents (index.html and assets/) to the desired corporate web root on your Windows server.
No extra backend, database, NPM install or build step is required.
Use a dedicated Caddy site block for the confirmed domain, for example:

corporate.example.com {
    root * "D:/AIG CORPORATE/site"
    file_server
}

Configure the intended domain separately, validate the Caddy configuration and do not modify existing AIG Care routes accidentally.

BEFORE PUBLIC RELEASE
Confirm the registered company name, legal business relationships, corporate contact information, and the 11+ years of industry-experience wording.
Replace the draft leadership profiles with real approved information and photographs.
The present design is a static, unpublished prototype. JavaScript logic, mobile rail selection, desktop transitions, swipe/tab/arrow handlers, profile reveal, reduced-motion fallback, source references and asset integrity were tested. The local browser executable was unavailable, so actual mobile/desktop visual and device-frame-rate QA remains to be performed on your devices.
