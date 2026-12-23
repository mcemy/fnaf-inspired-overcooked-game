<div align="center">

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/banner.gif" alt="FNAF Pizza Kitchen: Freddy behind a conveyor belt full of pizzas, under a flickering neon sign" width="820"></a>

**You run the kitchen at Freddy's. It's midnight, the orders keep coming, and the animatronics are awake.**<br>
A co-op cooking game for 1 to 8 players that runs in the browser, on computers and phones, in English and Portuguese.

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/button-play.png" alt="Play now" width="300"></a>

[How to play](#how-to-play) · [Animatronics](#animatronics) · [Stars](#stars) · [Online co-op](#online) · [World ranking](#ranking) · [Controls](#controls) · [Recipes](#recipes) · [Run locally](#run) · [Tech stack](#tech)

<img src="docs/art/gameplay.gif" alt="A shift in level 4: Freddy builds and bakes two pizzas, the lights go out, he delivers them in the dark and then walks into Taylor" width="820">

</div>

<h2 id="how-to-play" align="center"><img src="docs/art/title-play.png" alt="How to play" width="820"></h2>

Orders show up on the right. Build each pizza at the stations, bake it, and deliver it before the order's timer runs out. Play alone with **SINGLE PLAYER**, or [online](#online) with up to 7 friends.

<div align="center">
<img src="docs/art/flow.gif" alt="Dough, then sauce, then toppings, then oven, then delivery" width="820">
</div>

- Always start with **dough**, then add the ingredients the order asks for.
- The oven takes 5 seconds. When the pizza is ready, a bell rings and a <img src="docs/art/icon-pizza.png" alt="pizza" width="20">**!** pops up over the oven. Pick it up quickly: once the burn bar passes the halfway mark it turns into a blinking <img src="docs/art/icon-fire.png" alt="fire" width="20">**!**, and then **it burns**. Burnt pizzas go in the <img src="docs/art/icon-trash.png" alt="trash can" width="20"> trash.
- Deliver orders back to back to build a **combo** for bonus points.
- The first time you play, a short **tutorial** points at each station until you deliver your first pizza. In solo games the clock waits for you. Press <kbd>T</kbd> to skip it.
- There are **5 levels**. Each one has a longer shift, a higher star goal, new pizzas on the menu and more animatronics in the way.

<h2 id="animatronics" align="center"><img src="docs/art/title-animatronics.png" alt="Animatronics" width="820"></h2>

You're not alone on the night shift. These animatronics wander the kitchen and get in your way:

<table align="center">
  <tr>
    <th><img src="docs/art/taylor.gif" alt="Taylor chasing Freddy" width="256"><br>TAYLOR</th>
    <th><img src="docs/art/caixinha.gif" alt="Caixinha hopping to an oven and locking it" width="256"><br>CAIXINHA</th>
    <th><img src="docs/art/turbo.gif" alt="Turbo dashing across the kitchen and knocking the pizza out of Freddy's hands" width="256"><br>TURBO</th>
  </tr>
  <tr>
    <td align="center">A yellow hen carrying<br>a plate of pizza. Bump into her,<br>get <b>pecked</b> and a <b>jumpscare</b>.</td>
    <td align="center">A jack-in-the-box that parks<br>in front of a station and<br><b>locks</b> it for a few seconds.</td>
    <td align="center">Flashes a warning lane,<br>then dashes across.<br>Get hit and you <b>drop</b> the pizza.</td>
  </tr>
  <tr>
    <td align="center">Levels 1–5</td>
    <td align="center">Levels 2–5 (two in level 5)</td>
    <td align="center">Levels 3–5 (two in level 5)</td>
  </tr>
</table>

Every bump also **costs points**: −30 the first time, and if you bump into one again within 10 seconds it costs −60, then −90.

From level 4 on, the **power goes out** every now and then. The lights flicker, the kitchen goes dark, and each Freddy only sees a circle of light around them... and the animatronics' glowing eyes. The music stops too, and something starts playing the *Toreador March*.

<div align="center">
<img src="docs/screenshots/blackout.png" alt="The kitchen during a blackout: a circle of light around Freddy and glowing eyes in the dark" width="49%">
<img src="docs/screenshots/jumpscare.png" alt="Game over jumpscare" width="49%">
</div>

<h2 id="stars" align="center"><img src="docs/art/title-stars.png" alt="Stars" width="820"></h2>

Every level lasts until the clock hits zero, so the more pizzas you deliver, the better you score. The goals go up with each level:

<table align="center">
  <tr>
    <th>Level</th>
    <th>Shift</th>
    <th><img src="docs/art/icon-star.png" alt="1 star" width="20"></th>
    <th><img src="docs/art/icon-star.png" alt="2 stars" width="20"><img src="docs/art/icon-star.png" alt="" width="20"></th>
    <th><img src="docs/art/icon-star.png" alt="3 stars" width="20"><img src="docs/art/icon-star.png" alt="" width="20"><img src="docs/art/icon-star.png" alt="" width="20"></th>
    <th>What's new</th>
  </tr>
  <tr><td align="center"><b>1</b></td><td align="center">3:00</td><td align="center">10</td><td align="center">13</td><td align="center">16</td><td>Taylor</td></tr>
  <tr><td align="center"><b>2</b></td><td align="center">3:30</td><td align="center">12</td><td align="center">15</td><td align="center">18</td><td>Corn, Caixinha</td></tr>
  <tr><td align="center"><b>3</b></td><td align="center">4:00</td><td align="center">14</td><td align="center">17</td><td align="center">20</td><td>Turbo</td></tr>
  <tr><td align="center"><b>4</b></td><td align="center">4:30</td><td align="center">16</td><td align="center">19</td><td align="center">22</td><td>Pepper, blackouts</td></tr>
  <tr><td align="center"><b>5</b></td><td align="center">5:00</td><td align="center">18</td><td align="center">21</td><td align="center">24</td><td>Two Caixinhas, two Turbos</td></tr>
</table>

You need at least **one star** to reach the next level. Finish a shift with zero stars and Freddy comes to say hi. The top bar shows how many pizzas you still need for the next star, and online the goals grow with the size of the team.

<h2 id="online" align="center"><img src="docs/art/title-online.png" alt="Online co-op" width="820"></h2>

Run the same kitchen with your friends, each one on their own device. Everyone plays as a Freddy wearing a top hat in their own color, with their name above their head.

<table align="center">
  <tr>
    <th><img src="docs/art/icon-players.png" alt="" width="20"> Create a room</th>
    <th><img src="docs/art/icon-door.png" alt="" width="20"> Join a room</th>
  </tr>
  <tr>
    <td>
      1. Pick <b>CREATE ROOM</b><br>
      2. Type your name<br>
      3. Share the <b>room ID</b> or the invite link<br>
      4. Press <b>START</b> when everyone is in
    </td>
    <td>
      1. Pick <b>JOIN ROOM</b><br>
      2. Type the <b>room ID</b><br>
      3. Type your name<br>
      4. Wait for the host to start
    </td>
  </tr>
</table>

Opening an invite link skips step 2: the room ID is already filled in.

<div align="center">
<img src="docs/screenshots/online-lobby.png" alt="Online room with four players, each with a different hat color" width="49%">
<img src="docs/screenshots/online-game.png" alt="Four Freddys with colored hats and name tags cooking together while Taylor walks around" width="49%">
</div>

- Up to **8 players** on computers. If anyone joins from a phone, the room is capped at **2**.
- From 3 players on, a third oven opens up, and orders come in faster.
- Everyone who worked on a pizza (dough, toppings, oven or delivery) splits its points. At the end of each level you see the **top 3 players**, and after level 5 the **full room ranking**.
- Each player sees the game in their own language, even in the same room.
- The match runs in the host's browser, so the host needs to keep the game tab open. If the host leaves, the room closes.
- Online games don't pause. <kbd>Esc</kbd> opens the room menu while the kitchen keeps going.

Players connect straight to each other's browsers (WebRTC through [PeerJS](https://peerjs.com)). The free PeerJS cloud server only introduces the browsers to each other, so there is no game server to host or pay for.

<h2 id="ranking" align="center"><img src="docs/art/title-ranking.png" alt="World ranking" width="820"></h2>

Before every game you type a **name of up to 4 characters**, like on an arcade cabinet, and your score goes up against everyone who plays. The top 10 is the same on every device. There is one board for solo runs and one for online games, where each player enters with the points they made.

<div align="center">
<img src="docs/screenshots/level-complete.png" alt="Level complete screen with stars and score" width="49%">
<img src="docs/screenshots/ranking.png" alt="World ranking with the ten best scores and your own row highlighted" width="49%">
</div>

- Retrying a level after a game over continues the same run, so it updates its row instead of adding a new one.
- Playing offline? The score waits in the browser and is sent the next time the game opens. Until the server answers, the ranking screen shows the games from that device.

<h2 id="controls" align="center"><img src="docs/art/title-controls.png" alt="Controls" width="820"></h2>

<table align="center">
  <tr>
    <th></th>
    <th>Keyboard</th>
    <th><img src="docs/art/icon-phone.png" alt="" width="20"> Phone</th>
  </tr>
  <tr>
    <td><b>Move</b></td>
    <td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows</td>
    <td>Joystick</td>
  </tr>
  <tr>
    <td><b>Use station</b></td>
    <td><kbd>Space</kbd></td>
    <td><img src="docs/art/icon-bolt.png" alt="Lightning" width="20"> button</td>
  </tr>
  <tr>
    <td><b>Pause / room menu</b></td>
    <td><kbd>Esc</kbd> or <kbd>P</kbd></td>
    <td><img src="docs/art/icon-pause.png" alt="Pause" width="20"> button (<img src="docs/art/icon-door.png" alt="door" width="20"> online)</td>
  </tr>
  <tr>
    <td><b>Mute</b></td>
    <td><kbd>M</kbd></td>
    <td><img src="docs/art/icon-sound.png" alt="Speaker" width="20"> button</td>
  </tr>
  <tr>
    <td><b>Skip the tutorial</b></td>
    <td><kbd>T</kbd></td>
    <td><b>SKIP</b> button</td>
  </tr>
  <tr>
    <td><b>Zoom</b></td>
    <td>—</td>
    <td><b>+</b> and <b>−</b> buttons on the left edge</td>
  </tr>
  <tr>
    <td><b>Names and room IDs</b></td>
    <td>Type the letters, <kbd>Tab</kbd> to switch fields</td>
    <td>Tap to open the keyboard, or use the arrows</td>
  </tr>
</table>

On phones, play in landscape. Solo games pause themselves if you rotate to portrait or switch tabs.

The <img src="docs/art/icon-gear.png" alt="gear" width="20"> button on the start screen (or **OPTIONS** in the pause menu) sets the music and effects volume, the language and the CRT screen effect, and brings the tutorial back. The game starts in Portuguese if the browser is in Portuguese, and in English otherwise. The CRT effect starts on for computers and off for phones.

<h2 id="recipes" align="center"><img src="docs/art/title-recipes.png" alt="Recipes" width="820"></h2>

<table align="center">
  <tr>
    <th>Pizza</th>
    <th>Ingredients</th>
    <th>Points</th>
    <th>From level</th>
  </tr>
  <tr><td>Margherita</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"></td><td align="center">100</td><td align="center">1</td></tr>
  <tr><td>Double Cheese</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"></td><td align="center">140</td><td align="center">1</td></tr>
  <tr><td>Bacon</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"></td><td align="center">150</td><td align="center">1</td></tr>
  <tr><td>Mushroom</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-mushroom.png" alt="mushroom" width="24"></td><td align="center">150</td><td align="center">2</td></tr>
  <tr><td>Corn</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"></td><td align="center">150</td><td align="center">2</td></tr>
  <tr><td>Supreme</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"><img src="docs/art/icon-mushroom.png" alt="mushroom" width="24"></td><td align="center">200</td><td align="center">3</td></tr>
  <tr><td>White <i>(no sauce)</i></td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-mushroom.png" alt="mushroom" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"></td><td align="center">180</td><td align="center">3</td></tr>
  <tr><td>Spicy</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"><img src="docs/art/icon-pepper.png" alt="pepper" width="24"></td><td align="center">210</td><td align="center">4</td></tr>
  <tr><td>Double Bacon</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"></td><td align="center">190</td><td align="center">4</td></tr>
  <tr><td>House Special</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"><img src="docs/art/icon-mushroom.png" alt="mushroom" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"><img src="docs/art/icon-pepper.png" alt="pepper" width="24"></td><td align="center">320</td><td align="center">5</td></tr>
  <tr><td>Diavola <i>(no cheese)</i></td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-pepper.png" alt="pepper" width="24"><img src="docs/art/icon-pepper.png" alt="pepper" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"></td><td align="center">240</td><td align="center">5</td></tr>
</table>

<h2 id="run" align="center"><img src="docs/art/title-run.png" alt="Run locally" width="820"></h2>

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/mcemy/fnaf-inspired-overcooked-game.git
cd fnaf-inspired-overcooked-game
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`). To try the online mode alone, open it in two tabs: create a room in one and join it from the other.

Other scripts:

- `npm run build` builds the production version into `dist/`
- `npm run preview` serves that build locally

> [!NOTE]
> Opening `index.html` directly in the browser won't work. The game imports its libraries from `node_modules`, so it needs Vite to run.

### Turning on the world ranking

The scores live in a Redis database, outside the site, so a new deploy doesn't erase them. It only has to be connected once:

1. In the project on Vercel, open **Storage** and create an **Upstash for Redis** database (the free plan is enough).
2. Connect it to the project. Vercel adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables by itself.
3. Redeploy.

Without a database the game still works, and the ranking screen shows only the games from that device. The same happens with `npm run dev`, which doesn't run the `/api` function. To run the function locally, use [`vercel dev`](https://vercel.com/docs/cli/dev).

<h2 id="tech" align="center"><img src="docs/art/title-tech.png" alt="Tech stack" width="820"></h2>

- **[Kaplay](https://kaplayjs.com)**: game engine (scenes, input, drawing, audio)
- **[PeerJS](https://peerjs.com)**: online rooms, with WebRTC between the players' browsers
- **[Vite](https://vite.dev)**: dev server and build
- **[Vercel](https://vercel.com)**: hosting, plus one function for the ranking
- **[Upstash Redis](https://upstash.com)**: ranking database

```text
main.js              starts the game
api/
└── ranking.js       the world ranking (Vercel Function + Redis)
src/
├── config.js        levels, recipes, stations and player limits
├── engine.js        Kaplay setup, text and sprite helpers
├── i18n.js          English texts and the language setting
├── palette.js       the 32 colors everything is drawn with
├── pixel.js         tiny pixel art rasterizer (no smoothing)
├── icons.js         10×10 icons, drawn as text
├── font.js          the bitmap font, with the icons as extra letters
├── sprites.js       characters, stations and backgrounds
├── crt.js           upscaling, CRT effect and screen transitions
├── draw.js          boxes, bars and characters
├── animatronics.js  obstacle behavior and drawings
├── tutorial.js      what to do next, for the level 1 tutorial
├── music.js         the songs, written as notes
├── audio.js         synthesizer for music and sound effects
├── settings.js      saved options
├── device.js        phone detection, joystick and on-screen keyboard
├── touch.js         pixel art for the phone controls
├── zoom.js          zoom buttons on phones
├── net.js           creating and joining rooms
├── ranking.js       names, local top 10 and sending scores
├── ui.js            buttons, panels, options and the letter inputs
└── scenes/          menu, lobby, game, results and ranking screens
```

The game is drawn at 500×250 and scaled up, so every pixel has the same size. All of the art, the font, the music and the sound effects are generated in code when the page opens, so there are no images or fonts to load. The only recording is the honk of Freddy's nose. The pictures on this page are made from the same sprites.

<h2 id="license" align="center"><img src="docs/art/title-license.png" alt="License" width="820"></h2>

This is a fan project made for learning and indie game development practice.
It is not affiliated with *Overcooked* or *Five Nights at Freddy's*.
Freddy and the honk of his nose come from *Five Nights at Freddy's*, by Scott Cawthon.

<div align="center">

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/continue.gif" alt="Continue? Press here to play" width="820"></a>

<sub>Psst: try clicking Freddy's nose on the start screen.</sub>

</div>
