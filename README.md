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

## Rebuild from Nagi-source.zip

Run npm ci and npm run build with Node.js 22 or newer inside the extracted source directory. Outputs go to dist/. The game is an arcade simulation and the shaders are custom GLSL. Rive is optional for the rev display. GLB export uses static portable materials and separate wheel nodes. The game supplies the live reflections, shading and physics.

The land, bridges and collision geometry are defined in land.js and props.js. route.js links sampled roads at junctions. tour.js manages checkpoints. car.js and fleet.js build vehicles in metres. mesh.js, land.js and sky.js include the shaders. The HUD is in page.html, instrument.js and game.js.
