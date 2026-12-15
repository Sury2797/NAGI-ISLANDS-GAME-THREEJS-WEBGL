# Nagi Island · Four coasts

Open dist/index.html from the repository or index.html from the offline package in a desktop browser with hardware-accelerated WebGL 2, or serve this directory over HTTP for touch devices. The game includes the required code and fonts. The optional Rive instrument attempts to load the WebGL2 Advanced runtime from jsDelivr over HTTP(S). Local files and unavailable runtimes use the built-in tachometer. No account or server is required for gameplay.

## Free drive

Nagi is the starting island. Drive east over the red bridge to Izu's blossom roads and shrine gates, south over the gold bridge to Sola's beaches and citrus-colored houses, or west over the slate bridge to Fjord's pine forests. All locations are fictional.

- Drive with WASD or the arrows. Hold S or Down to brake and then reverse. Space is the handbrake. R recovers to the closest road.
- V opens the garage. Swap between the Kai R, Sable 4, Aero 600 and Ridge 250 in motion. The vehicle panel shows straight-line speed and relative dirt grip.
- Hold Shift with the throttle to boost. Hold Q for slow motion. Release to recharge. Focus leaves the race clock at normal speed.
- Drag to orbit. Scroll to zoom. C cycles chase, wide chase, hood or helmet, showcase and aerial views. H hides the HUD.
- M opens the chart. Tap a road for a yellow route or the same destination again to clear. Island buttons instantly transfer you. Free travel ends a time trial.
- T starts or ends a 12-gate island time trial. Drive forward through the gates in sequence. Personal bests are stored in this browser when storage is available.
- Escape opens pause, time of day, current vehicle GLB export and downloads. F toggles local Web Audio engine, tire, wind and impact effects.
- Touch controls support simultaneous steering and pedals. Hold P to slide. Tap the vehicle name or minimap to open the garage or routes.
- Standard gamepad layout uses the left stick to steer, right stick to orbit, triggers for throttle and brake, A for handbrake, B for recovery, X for camera, Y for vehicle, bumpers for focus and boost, and Start for pause.

## Development

Use Node.js 22.6 or newer. Run `npm install` from the repository root or the extracted source archive.

- `npm run format` formats the source, tests, configuration and documentation.
- `npm run check` runs strict TypeScript checks, verifies formatting and tests collisions.
- `npm run build` runs those checks before bundling the playable HTML and ZIP archives into `dist/`. Existing GLB exports in that directory are included in the offline archive.

## Source guide

`src/main.ts` connects input, the simulation loop and camera to the game systems.

- `game/` handles obstacle and rail contacts, route planning and timed checkpoints.
- `world/` defines islands, roads, bridges, terrain and scenery.
- `render/` builds geometry, materials and sky shaders.
- `vehicles/` builds the cars and bikes and exports static GLB models.
- `audio/` synthesizes engine and road sounds.
- `ui/` contains DOM helpers, the optional Rive instrument and styles for `page.html`.
