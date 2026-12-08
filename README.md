# Tanning @ Streatham High Road website

Static site, no framework. Netlify publishes this folder from the `main` branch.

## Editing
- Business details and **opening hours**: `site.json`
- Page wording: `src/*.html`
- Colours, fonts and layout: `assets/css/site.css` (shared structure in `core.css`)
- Site-specific features: `assets/js/site.js` (shared hours, booking slots and forms in `core.js`)

After editing, run `python build.py` to rebuild the pages, then commit and push.

## Forms
Booking/reserve forms use Netlify Forms. Submissions appear in the Netlify dashboard under Forms; set up email notifications there.

## Photos
Free-licence photos from Unsplash (unsplash.com/license), resized to WebP. Replace them with the business's own photos when available.
