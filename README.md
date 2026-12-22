# Kitchen Clash

Open `index.html` in Chrome or Edge, or drag this whole folder onto Netlify. There is no build step, but the page needs the `css` and `js` folders beside it.

| File | What is in it |
|---|---|
| `index.html` | Page layout and menus |
| `css/style.css` | Colors, HUD, tickets, menus |
| `js/rules.js` | Kitchen map, recipes, difficulty, movement and collision. Used by both host and friends. |
| `js/simulation.js` | The host's authoritative game: cooking, orders, storage, fire, rounds, scoring. |
| `img/` | Link preview picture and site icon. |
| `js/audio.js` | All sound effects and music, synthesized with Web Audio. |
| `js/images.js` | The menu and restaurant logo pictures used in the 3D scene, embedded. |
| `js/engine.js` | Three.js setup and helpers for building 3D shapes. |
| `js/food.js` | 3D models for food, plus the ticket icons made from them. |
| `js/diner.js` | The restaurant itself: counters, stations, booths, jukebox. |
| `js/characters.js` | Chef and customer models. |
| `js/effects.js` | Particles (smoke, fire, cash) and the end-of-shift podium. |
| `js/render.js` | Draws each frame: camera, chefs, customers, order tickets, banners. |
| `js/settings.js` | Settings panel: volume sliders and keybinds, remembered in the browser. |
| `js/input.js` | Keyboard, mouse and touch controls. |
| `js/network.js` | PeerJS rooms: creating, joining, syncing. Add a TURN relay here. |
| `js/main.js` | Game loop, menus and startup. Loads last. |
