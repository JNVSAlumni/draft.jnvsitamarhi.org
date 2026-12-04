# Post Studio

Post Studio creates square, on-brand social media posts for **JNV Sitamarhi Alumni Association**. Pick a post type or a festival template, type the details, add a photo when the post is about a person, and download the image for WhatsApp, Facebook or Instagram.

Live site: <https://draft.jnvsitamarhi.org>

## What it does

- **Nine post types:** Congratulations, Achievement, Birthday, Welcome, Thank you, Tribute, Announcement, Event and Festival greetings. Each one starts with sample text you replace.
- **Festival templates:** 44 ready-made greetings for Indian festivals and national days, such as Diwali, Chhath Puja, Eid, Christmas and Independence Day. Choose one under **Festival template** (it starts on Custom) to fill in the greeting, stickers and colours, then change anything you like. **Reset** goes back to the chosen template.
- **Photo:** posts about a person take one photo. Drag it in the preview to frame the face, and pinch, scroll or use the slider to zoom. Tribute posts use black and white by default. Event and Festival greetings posts can take an optional photo too, such as the chief guest for an event or a Ganpati photo for Ganesh Chaturthi; without one, the stickers carry the post.
- **Style:** nine colour themes and 3D stickers in the Fluent Emoji style, including festival, sacred and national symbols. The chosen stickers sit in a row above the list, where you can drag them into a new order or remove them.
- **Brand:** the logo (the association logo by default, or an uploaded file; it can also be turned off), the name, and the website and handle line at the top of every post. Changes apply to all post types.
- **Reset:** the button at the top starts the current post over (text, colours, stickers and photo), with Undo.
- **Export:** always PNG, for the best quality, at 1080 × 1080 px (standard) or 2160 × 2160 px, chosen from the arrow next to Download. Phones show Reset, Download (with the options arrow attached) and Share as equal icon buttons. On phones and tablets you can also share the image straight to an app, and where the browser allows it, copy it to the clipboard. <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>S</kbd> downloads.
- **Private:** photos are read in the browser and never uploaded. Text you change, settings and an uploaded logo are remembered in the browser's local storage; photos are not.

Posts follow the Microsoft/Fluent style of the approved Alumni Meet 2026 banner. Text sizes adjust automatically to fit, and a field shows a warning if its text is too long and had to be shortened.

## Run locally

The app is plain HTML, CSS and JavaScript with no build step. Serve the folder over HTTP, because browsers block image export when `index.html` is opened directly as a file:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy

GitHub Pages serves the repository root from the `main` branch. The `CNAME` file points it at `draft.jnvsitamarhi.org`.

## Project files

| Path | Purpose |
| --- | --- |
| `index.html` | App shell: top bar, preview stage, tabs and panels |
| `css/app.css` | Editor styles |
| `js/templates.js` | Post types (fields and sample text), festival templates, colour themes and the sticker catalog |
| `js/renderer.js` | Draws a post on a canvas at any size; used for the preview, thumbnails and exports |
| `js/photo.js` | Reads and prepares the chosen photo |
| `js/main.js` | Editor state, interactions and export |
| `assets/` | Fallback copy of the logo, stickers and the Selawik font |

To add or change a post type, festival template, theme or sticker, edit `js/templates.js`. Sticker images live in `assets/stickers/` as 256 px WebP files named after their id.

## Fonts

Posts use Segoe UI Variable Display when the device has it (Windows) and fall back to the bundled Selawik font, Microsoft's open-source substitute for Segoe UI, so posts look alike on every device. Hindi text uses the device's Devanagari font.

## Credits

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the Fluent Emoji, Fluent System Icons and Selawik licences, and for which stickers were made for this project.
