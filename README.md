# Modern Villa: 3D visit

- `app/`: the finished web app (upload this folder to any web host). It cannot be opened by double-clicking `index.html`; use `Open villa.cmd`.
- `Open villa.cmd`: starts a small local server and opens the app (needs Node.js).
- `build/`: tools only, not needed online. `node bake.mjs 56` recomputes the light after a change in `app/model.js` (uses gcc in WSL).

House geometry: `app/model.js`. Texts in three languages: `app/i18n.js`. Colours and layout: `app/style.css`.
Textures and furniture: Poly Haven (CC0). Font: Alexandria (OFL). 3D library: three.js (MIT).
