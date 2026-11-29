# Study Notebook (static site)
Plain HTML/CSS/JS. No build step.
## Run locally
Open `index.html` in a browser.
## Publish on GitHub Pages
1. Create a new repository on github.com (e.g. `study-notebook`).
2. Upload everything in this folder (index.html, css/, js/, data/, images/, README.md) via **Add file → Upload files**, then commit.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
4. After about a minute your site is live at `https://<username>.github.io/<repo>/`.
## Edit content
- `data/meta.js` – subject, course code, semester.
- `data/unitN.js` – one file per unit: topics (HTML), quick revision, question-bank answers, flashcards, MCQs.
- To add a unit: copy `data/unit3.js`, change the id/title/colour, and add a `<script>` line in `index.html` (Units 3, 4 and 5 are already included).
Use Print → Save as PDF to export notes (zone and menus are hidden in print).

## Structure (v2)
- `index.html` – app shell (header, sidebar, mobile tab bar, search dialog).
- `css/style.css` – all styling, light/dark themes, print rules.
- `js/app.js` – hash router with Home, Unit, Topic, Practice, Saved and About views.
- `data/` – your content; unchanged by the redesign.
