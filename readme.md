<div align="center">

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/banner.gif" alt="FNAF Pizza Kitchen: Freddy behind a conveyor belt full of pizzas, under a flickering neon sign" width="820"></a>

A co-op cooking game for 1 to 8 players, in English and Portuguese. Play it in the browser or [install it](#install) on your computer, phone or TV.

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/button-play.png" alt="Play now" width="300"></a>

[How to play](#how-to-play) · [Animatronics](#animatronics) · [Stars](#stars) · [Endless & shop](#shop) · [Same screen](#same-screen) · [Online co-op](#online) · [Install](#install) · [World ranking](#ranking) · [Controls](#controls) · [Run locally](#run) · [Tech stack](#tech)

<img src="docs/art/gameplay.gif" alt="A shift in level 5: Freddy builds two pizzas while the animatronics get in his way, the lights go out, Taylor jumpscares him, and he still delivers both" width="820">

</div>

<h2 id="how-to-play" align="center"><img src="docs/art/title-play.png" alt="How to play" width="820"></h2>

Orders show up on the right. Build each pizza at the stations, starting with the **dough**, bake it, and deliver it before the order's timer runs out.

<div align="center">
<img src="docs/art/flow.gif" alt="Dough, then sauce, then toppings, then oven, then delivery" width="820">
</div>

- A bell and a <img src="docs/art/icon-pizza.png" alt="pizza" width="20">**!** mean the pizza is ready. A blinking <img src="docs/art/icon-fire.png" alt="fire" width="20">**!** means it's about to **burn**.
- Back-to-back deliveries build a **combo** for bonus points.
- A short **tutorial** runs the first time you play.

Pick **NORMAL** to go straight to the kitchen, or **STORY** for cutscenes between levels: a pizzeria commercial gone wrong, a new employee stuck in Freddy's costume, and each animatronic's arrival. Any button skips a cutscene; online, the room votes.

<h2 id="animatronics" align="center"><img src="docs/art/title-animatronics.png" alt="Animatronics" width="820"></h2>

<table align="center">
  <tr>
    <th><img src="docs/art/taylor.gif" alt="Taylor chasing Freddy" width="256"><br>TAYLOR</th>
    <th><img src="docs/art/caixinha.gif" alt="Caixinha hopping to an oven and locking it" width="256"><br>CAIXINHA</th>
  </tr>
  <tr>
    <td align="center">A yellow hen who never takes<br>the same route twice. The more you<br>score, the closer she gets and<br>the more often she <b>lunges</b> at you.</td>
    <td align="center">A masked puppet in a gift box who<br>parks in front of a station and <b>locks</b> it.<br>Bump into it and the <b>jumpscare</b><br>leaves you stunned.</td>
  </tr>
  <tr>
    <th><img src="docs/art/turbo.gif" alt="Turbo, a white and purple bear on a skateboard, dashing across the kitchen and knocking the pizza out of Freddy's hands" width="256"><br>TURBO</th>
    <th><img src="docs/art/riff.gif" alt="Riff playing a red V guitar while the sound wave keeps Freddy from getting through" width="256"><br>RIFF</th>
  </tr>
  <tr>
    <td align="center">A little bear on a skateboard,<br>balloon in hand. Flashes a warning<br>lane, then dashes across. Get hit<br>and you <b>drop</b> the pizza.</td>
    <td align="center">A purple rabbit who plays his guitar<br>right in your path. The sound wave<br><b>blocks the way</b>, and touching it<br>costs <b>10 points</b>.</td>
  </tr>
  <tr>
    <th colspan="2"><img src="docs/art/gancho.gif" alt="Gancho running out of the dark and hooking Freddy" width="256"><br>GANCHO</th>
  </tr>
  <tr>
    <td align="center" colspan="2">A red fox with an eyepatch and a hook for a hand.<br>When the <b>lights go out</b>, he comes running after you.<br>He turns slowly, so dodge sideways.</td>
  </tr>
</table>

Getting hit by Taylor, Turbo or Gancho **costs points**, more if it keeps happening. Each of the first five levels brings in someone new, and in levels 5, 8 and 10 the **power goes out**: all you see is the light around your Freddy, and Gancho starts hunting.

<div align="center">
<img src="docs/screenshots/blackout.png" alt="The kitchen during a blackout: a circle of light around Freddy and glowing eyes in the dark" width="49%">
<img src="docs/screenshots/jumpscare.png" alt="Game over jumpscare" width="49%">
</div>

Not everyone is out to get you: once in a while a friend shows up and blocks a hit for you.

<table align="center">
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/khalid.png" alt="Khalid, an orange cat, standing up with a scimitar to protect Freddy from Taylor"></td>
    <td align="center" width="33%"><img src="docs/screenshots/toddy.png" alt="Toddy, a brown miniature pinscher, barking at Taylor to protect Freddy"></td>
    <td align="center" width="33%"><img src="docs/screenshots/pablin.png" alt="Pablin the rooster next to Taylor, with hearts over their heads"></td>
  </tr>
  <tr>
    <td align="center"><b>Khalid</b></td>
    <td align="center"><b>Toddy</b></td>
    <td align="center"><b>Pablin</b></td>
  </tr>
  <tr>
    <td align="center">A cat who draws a <b>scimitar</b> when someone goes for his friend.</td>
    <td align="center">A tiny pinscher who <b>barks</b> the danger away.</td>
    <td align="center">A rooster who makes Taylor <b>fall in love</b> and stand still.</td>
  </tr>
</table>

<h2 id="stars" align="center"><img src="docs/art/title-stars.png" alt="Stars" width="820"></h2>

<div align="center">
<img src="docs/screenshots/levels.png" alt="Level select screen: levels 1 to 7 open with their best stars, 8 to 10 locked in the dark, and a tall card covered in question marks" width="70%">
</div>

<h2 id="shop" align="center"><img src="docs/art/title-shop.png" alt="Endless mode and shop" width="820"></h2>

**Endless mode** is one solo run with **5 lives** and no clock: each lost order costs a life, and anything can happen, from blackouts to coins raining on the floor.

<div align="center">
<img src="docs/screenshots/endless.png" alt="Endless mode: five hearts instead of a clock, and coins all over the kitchen floor" width="70%">
</div>

Every 100 points are worth 1 **coin** for the shop:

- **Skins:** ten looks for your Freddy. Your friends see yours online.
- **Themes:** Halloween, Christmas, New Year, June Festival and Easter, which redecorate the whole pizzeria. Halloween is free on October 31.
- **Power-ups:** small boosts, two at a time, one of each spent per level.
- **Shady:** power-ups that are way too cheap, each with a side effect.

<div align="center">
<img src="docs/screenshots/shop.png" alt="The shop with ten Freddy skins and their prices in coins" width="49%">
<img src="docs/screenshots/theme-christmas.png" alt="The kitchen in the Christmas theme, with a tree, a snowman and the animatronics in Santa hats" width="49%">
</div>

<h2 id="same-screen" align="center"><img src="docs/art/title-same-screen.png" alt="Same screen" width="820"></h2>

On a TV or in the computer app, **SAME SCREEN** lets 2 to 4 people play together, each with a controller (one can use the keyboard). Whoever set up the game picks the level.

<h2 id="online" align="center"><img src="docs/art/title-online.png" alt="Online co-op" width="820"></h2>

Everyone plays on their own device:

- <img src="docs/art/icon-players.png" alt="" width="20"> **Create a room** and share the ID, the invite link or the **QR code**. Press **START** when everyone is in.
- <img src="docs/art/icon-door.png" alt="" width="20"> **Join a room** with the link or the ID.

<div align="center">
<img src="docs/screenshots/online-lobby.png" alt="Online room with four players, each with a different hat color" width="49%">
<img src="docs/screenshots/online-game.png" alt="Four Freddys with colored hats and name tags cooking together while Taylor walks around" width="49%">
</div>

- Up to **8 players** on computers, or **2** if anyone joins from a phone. Bigger teams get more orders and higher goals.
- The match runs on the host's device, so the host must keep the game open.

<h2 id="install" align="center"><img src="docs/art/title-install.png" alt="Install" width="820"></h2>

| Device | How |
| --- | --- |
| **Windows** | [Download the installer](https://github.com/mcemy/fnaf-inspired-overcooked-game/releases/latest/download/FNAF-Pizza-Kitchen-Windows.exe) |
| **Linux** | [Download the AppImage](https://github.com/mcemy/fnaf-inspired-overcooked-game/releases/latest/download/FNAF-Pizza-Kitchen-Linux.AppImage) and allow it to run as a program |
| **Android phone, Android TV, Google TV, TV Box** | Open [fnaf-pizza.vercel.app/apk](https://fnaf-pizza.vercel.app/apk) to download the APK (Android 8 or newer). On the TV, type that address in the **Downloader** app |
| **iPhone and iPad** | Open the [site](https://fnaf-pizza.vercel.app) in Safari, tap **Share** and then **Add to Home Screen** |

- Windows and Android may warn about an unknown app, since it doesn't come from a store.
- The apps update themselves, and solo games work offline.
- To bring your coins and levels to a new device, open the options, pick **PROGRESS** and type the code from the other device.

<h2 id="ranking" align="center"><img src="docs/art/title-ranking.png" alt="World ranking" width="820"></h2>

Type a **name of up to 4 characters**, arcade style, and compete in the top 10 for solo, endless and co-op. The **TODAY** tab has the **daily challenge**: the same shift for everyone that day, with its own ranking.

<div align="center">
<img src="docs/screenshots/level-complete.png" alt="Level complete screen with stars and score" width="49%">
<img src="docs/screenshots/ranking.png" alt="World ranking with the ten best scores and your own row highlighted" width="49%">
</div>

<h2 id="controls" align="center"><img src="docs/art/title-controls.png" alt="Controls" width="820"></h2>

<table align="center">
  <tr>
    <th></th>
    <th>Keyboard</th>
    <th>Controller</th>
    <th><img src="docs/art/icon-phone.png" alt="" width="20"> Phone</th>
  </tr>
  <tr>
    <td><b>Move</b></td>
    <td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows</td>
    <td>Stick or D-pad</td>
    <td>Joystick</td>
  </tr>
  <tr>
    <td><b>Use station</b></td>
    <td><kbd>Space</kbd></td>
    <td><kbd>A</kbd> (Xbox) or <kbd>✕</kbd> (PlayStation)</td>
    <td><img src="docs/art/icon-bolt.png" alt="Lightning" width="20"> button</td>
  </tr>
  <tr>
    <td><b>Pause / room menu</b></td>
    <td><kbd>Esc</kbd> or <kbd>P</kbd></td>
    <td><kbd>Start</kbd></td>
    <td><img src="docs/art/icon-pause.png" alt="Pause" width="20"> button (<img src="docs/art/icon-door.png" alt="door" width="20"> online)</td>
  </tr>
  <tr>
    <td><b>Mute</b></td>
    <td><kbd>M</kbd></td>
    <td>In the menus</td>
    <td><img src="docs/art/icon-sound.png" alt="Speaker" width="20"> button</td>
  </tr>
  <tr>
    <td><b>Skip the tutorial</b></td>
    <td><kbd>T</kbd></td>
    <td><kbd>Select</kbd></td>
    <td><b>SKIP</b> button</td>
  </tr>
  <tr>
    <td><b>Zoom</b></td>
    <td>—</td>
    <td>—</td>
    <td><b>+</b> and <b>−</b> buttons on the left edge</td>
  </tr>
</table>

Controllers rumble on hits and jumpscares (in Chrome and on Android). On phones, play in landscape. The <img src="docs/art/icon-gear.png" alt="gear" width="20"> button sets the volume, the language, full screen, the CRT effect and **Fewer flashes**, which tones down jumpscares and flickering lights.

<h2 id="run" align="center"><img src="docs/art/title-run.png" alt="Run locally" width="820"></h2>

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/mcemy/fnaf-inspired-overcooked-game.git
cd fnaf-inspired-overcooked-game
npm install
npm run dev
```

Then open the URL Vite prints. To test online mode alone, use two tabs.

### Building the apps

After `npm run build`, the computer app is in `apps/desktop` (Electron) and the Android app in `apps/android` (Capacitor): run `npm install` and `npm start` (computer) or `npm run sync` and `npm run open` (Android Studio).

To publish, raise the version in `package.json` and push a matching tag, like `v1.0.0`. GitHub builds everything into **Releases**. The Android build needs a signing key saved as the `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` repository secrets:

```bash
keytool -genkeypair -keystore release.jks -storetype PKCS12 -alias fnaf-pizza -keyalg RSA -keysize 2048 -validity 10000
```

Keep a copy of the key and never commit it: without it, installed apps can't be updated.

### Turning on the world ranking

On Vercel, create an **Upstash for Redis** database under **Storage**, connect it to the project and redeploy. Without it, the ranking shows only the games from that device.

<h2 id="tech" align="center"><img src="docs/art/title-tech.png" alt="Tech stack" width="820"></h2>

- **[Kaplay](https://kaplayjs.com)**: game engine (scenes, input, drawing, audio)
- **[PeerJS](https://peerjs.com)**: online rooms. The browsers connect straight to each other (WebRTC), so there is no game server
- **[Vite](https://vite.dev)**: dev server and build
- **[Electron](https://www.electronjs.org)** and **[Capacitor](https://capacitorjs.com)**: computer and Android apps
- **[Vercel](https://vercel.com)**: hosting, plus the functions for the ranking and for moving your progress
- **[Upstash Redis](https://upstash.com)**: ranking database

<h2 id="license" align="center"><img src="docs/art/title-license.png" alt="License" width="820"></h2>

A fan project made for learning, not affiliated with *Overcooked* or *Five Nights at Freddy's*.

<div align="center">

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/continue.gif" alt="Continue? Press here to play" width="820"></a>

<sub>Psst: try clicking Freddy's nose on the start screen. It's not the only secret in here. And if you see a golden plush in a corner, <b>don't</b> double-click it. The ★ button opens the album, with hints, cutscenes and certificates for how you play, good or terrible.</sub>

</div>
