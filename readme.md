<div align="center">

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/banner.gif" alt="FNAF Pizza Kitchen: Freddy behind a conveyor belt full of pizzas, under a flickering neon sign" width="820"></a>

A co-op cooking game for 1 to 8 players, in English and Portuguese. Play it in the browser or [install it](#install) on your computer, phone or TV.

<a href="https://fnaf-pizza.vercel.app"><img src="docs/art/button-play.png" alt="Play now" width="300"></a>

[How to play](#how-to-play) · [Animatronics](#animatronics) · [Stars](#stars) · [Endless & shop](#shop) · [Same screen](#same-screen) · [Online co-op](#online) · [Install](#install) · [World ranking](#ranking) · [Controls](#controls) · [Recipes](#recipes) · [Run locally](#run) · [Tech stack](#tech)

<img src="docs/art/gameplay.gif" alt="A shift in level 5: Freddy builds two pizzas while the animatronics get in his way, the lights go out, Taylor jumpscares him, and he still delivers both" width="820">

</div>

<h2 id="how-to-play" align="center"><img src="docs/art/title-play.png" alt="How to play" width="820"></h2>

Orders show up on the right. Build each pizza at the stations, starting with the **dough**, bake it, and deliver it before the order's timer runs out.

<div align="center">
<img src="docs/art/flow.gif" alt="Dough, then sauce, then toppings, then oven, then delivery" width="820">
</div>

- The oven takes 5 seconds. A bell and a <img src="docs/art/icon-pizza.png" alt="pizza" width="20">**!** tell you the pizza is ready, and a blinking <img src="docs/art/icon-fire.png" alt="fire" width="20">**!** means it's about to **burn**. Burnt pizzas go in the <img src="docs/art/icon-trash.png" alt="trash can" width="20"> trash.
- Deliver orders back to back to build a **combo** for bonus points.
- The first time you play, a short **tutorial** guides you until you deliver your first pizza. In solo games the clock waits for you.

When you play alone, on the same screen or in a room you create, you first pick **NORMAL** or **STORY**. Normal goes straight to the kitchen. Story plays cutscenes between levels and remembers where you stopped, once for solo games and once for group games. It starts with a cheerful pizzeria commercial that goes wrong: Freddy breaks down on stage, and a new employee has to put on his costume to serve the tables. In group games, everyone gets a costume of their own. In levels 1 to 5, each animatronic shows up in a short scene with its name card, in place of the text warning. Gancho comes out of **Pirate Cove**. After level 10, the clock turns 6 AM, the band corners the cook, and finds out who is inside the costume. In an online room the host's choice counts for everyone, and the room shows it, like "STORY · LEVEL 3". Any button skips a cutscene. Online, everyone watches together, and a cutscene is skipped when more than half the room votes.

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

Bumping into Taylor, Turbo or Gancho also **costs points**: −30 the first time, and if it happens again within 10 seconds it costs −60, then −90.

You meet them **one at a time**: each of the first five levels brings in someone new. After that they take turns, and only the final night has everyone at once.

In levels 5, 8 and 10 the **power goes out** every now and then, and all you see is a circle of light around your Freddy... and the animatronics' glowing eyes. That's when Gancho hunts. The music stops too, and something starts playing the *Toreador March*.

<div align="center">
<img src="docs/screenshots/blackout.png" alt="The kitchen during a blackout: a circle of light around Freddy and glowing eyes in the dark" width="49%">
<img src="docs/screenshots/jumpscare.png" alt="Game over jumpscare" width="49%">
</div>

Not everyone is out to get you. Once in a while, a friend follows someone around the kitchen and blocks a hit for them. Each one has a 10% chance of showing up in a level, and they never come together. After helping, they need 7 seconds to recharge: while there's no bar above them, no hit gets through. Block Riff and he stops playing and runs away.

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
    <td align="center">Looks like any other cat, until someone goes for his friend. Then he stands up and draws a scimitar.</td>
    <td align="center">A brown miniature pinscher with huge ears. He needs no weapon: he gets down on his front paws and <b>barks</b>.</td>
    <td align="center">A bantam rooster who pecks anyone in the way. But when Taylor comes close, he walks up to her and she <b>falls in love</b>, standing still for 5 seconds.</td>
  </tr>
</table>

<h2 id="stars" align="center"><img src="docs/art/title-stars.png" alt="Stars" width="820"></h2>

There are **10 levels**, plus **5 overtime levels**, and each one lasts until the clock hits zero. The stars depend on how many pizzas you deliver:

<table align="center">
  <tr>
    <th>Level</th>
    <th>Shift</th>
    <th><img src="docs/art/icon-star.png" alt="1 star" width="20"></th>
    <th><img src="docs/art/icon-star.png" alt="2 stars" width="20"><img src="docs/art/icon-star.png" alt="" width="20"></th>
    <th><img src="docs/art/icon-star.png" alt="3 stars" width="20"><img src="docs/art/icon-star.png" alt="" width="20"><img src="docs/art/icon-star.png" alt="" width="20"></th>
    <th>What's new</th>
  </tr>
  <tr><td align="center"><b>1</b></td><td align="center">3:00</td><td align="center">7</td><td align="center">13</td><td align="center">16</td><td>Taylor</td></tr>
  <tr><td align="center"><b>2</b></td><td align="center">3:30</td><td align="center">8</td><td align="center">15</td><td align="center">18</td><td>Corn, Caixinha</td></tr>
  <tr><td align="center"><b>3</b></td><td align="center">4:00</td><td align="center">9</td><td align="center">17</td><td align="center">20</td><td>Riff</td></tr>
  <tr><td align="center"><b>4</b></td><td align="center">4:30</td><td align="center">10</td><td align="center">16</td><td align="center">19</td><td>Pepper, Turbo</td></tr>
  <tr><td align="center"><b>5</b></td><td align="center">5:00</td><td align="center">9</td><td align="center">15</td><td align="center">18</td><td>Blackouts, Gancho</td></tr>
  <tr><td align="center"><b>6</b></td><td align="center">4:00</td><td align="center">10</td><td align="center">16</td><td align="center">19</td><td>Rush hour: orders come in faster</td></tr>
  <tr><td align="center"><b>7</b></td><td align="center">4:00</td><td align="center">11</td><td align="center">17</td><td align="center">20</td><td>Turbo oven: pizzas bake and burn faster</td></tr>
  <tr><td align="center"><b>8</b></td><td align="center">4:00</td><td align="center">10</td><td align="center">16</td><td align="center">19</td><td>The stations swap places</td></tr>
  <tr><td align="center"><b>9</b></td><td align="center">4:30</td><td align="center">9</td><td align="center">15</td><td align="center">18</td><td>Two Taylors</td></tr>
  <tr><td align="center"><b>10</b></td><td align="center">5:00</td><td align="center">8</td><td align="center">13</td><td align="center">16</td><td>Final night: everyone at once</td></tr>
  <tr><td align="center"><b>11</b></td><td align="center">4:00</td><td align="center">10</td><td align="center">17</td><td align="center">21</td><td>Overtime: skates, everyone moves faster</td></tr>
  <tr><td align="center"><b>12</b></td><td align="center">4:30</td><td align="center">9</td><td align="center">15</td><td align="center">19</td><td>Special: one flavor at a time, and it keeps changing</td></tr>
  <tr><td align="center"><b>13</b></td><td align="center">4:30</td><td align="center">9</td><td align="center">15</td><td align="center">18</td><td>Crazy kitchen: the stations move mid-shift</td></tr>
  <tr><td align="center"><b>14</b></td><td align="center">4:30</td><td align="center">9</td><td align="center">15</td><td align="center">18</td><td>Dizzy: the controls flip now and then</td></tr>
  <tr><td align="center"><b>15</b></td><td align="center">5:00</td><td align="center">8</td><td align="center">13</td><td align="center">16</td><td>Double shift: all of it at once</td></tr>
</table>

Level 10 is still an ending: the victory screen has an **OVERTIME** button that keeps the same run going into level 11. If you already beat level 10 before, level 11 is waiting for you. Level 15 has an ending of its own, and the management has a few words about how you worked.

You need at least **one star** to reach the next level. Finish a shift with zero stars and Freddy comes to say hi.

In solo games you **pick the level**: every one you've reached is open and shows your best stars, so you can go back and try for three. The overtime levels are on a second page: use the arrows, swipe on the phone, or L1/R1 on a controller. As for the card full of question marks... that one you have to find.

<div align="center">
<img src="docs/screenshots/levels.png" alt="Level select screen: levels 1 to 7 open with their best stars, 8 to 10 locked in the dark, and a tall card covered in question marks" width="70%">
</div>

<h2 id="shop" align="center"><img src="docs/art/title-shop.png" alt="Endless mode and shop" width="820"></h2>

**Endless mode** is one solo run with no levels and no clock. You have **5 lives**: each lost order costs one, and every 10 pizzas give one back. Meanwhile, anything can happen: rush hour, blackouts, stations swapping places, reversed controls, coins raining on the floor. It gets faster until you run out of lives.

<div align="center">
<img src="docs/screenshots/endless.png" alt="Endless mode: five hearts instead of a clock, and coins all over the kitchen floor" width="70%">
</div>

Every 100 points you make in any mode are worth 1 **coin** to spend in the shop:

- **Skins:** ten looks for your Freddy, from chef to robot. Your friends see yours online.
- **Themes:** Halloween, Christmas, New Year, June Festival and Easter. They redecorate the whole pizzeria, and the animatronics dress up too. On October 31 the Halloween theme is free for the day.
- **Power-ups:** small boosts, like faster shoes or a helmet that blocks the first hit. You can use two at a time, and each level spends one of each. Online, everyone brings their own. On the same screen, the ones from that device work for the whole team and are spent only once.

<div align="center">
<img src="docs/screenshots/shop.png" alt="The shop with ten Freddy skins and their prices in coins" width="49%">
<img src="docs/screenshots/theme-christmas.png" alt="The kitchen in the Christmas theme, with a tree, a snowman and the animatronics in Santa hats" width="49%">
</div>

<h2 id="same-screen" align="center"><img src="docs/art/title-same-screen.png" alt="Same screen" width="820"></h2>

On a TV or in the computer app, pick **SAME SCREEN** to play with 2 to 4 people in front of the same screen. Everyone presses a button to join, types a name and gets their own hat color. Each person uses a controller, and one of them can use the keyboard. On a TV with no controller connected, the screen reminds you to pair the controller with the TV over Bluetooth, not with the console.

The level ends with everyone's points, and each player gets their own row in the co-op ranking.

In Normal mode, pressing **START** opens the level select: whoever set up the game picks any level they have already reached playing solo, online or on the same screen.

<h2 id="online" align="center"><img src="docs/art/title-online.png" alt="Online co-op" width="820"></h2>

Run the same kitchen with your friends, each one on their own device and with their own hat color.

- <img src="docs/art/icon-players.png" alt="" width="20"> **Create a room:** pick **CREATE ROOM**, type your name and share the room ID, the invite link or the **QR code** next to the player list (handy on a TV). Press **START** when everyone is in.
- <img src="docs/art/icon-door.png" alt="" width="20"> **Join a room:** open the invite link, or pick **JOIN ROOM** and type the ID. Then type your name and wait for the host.

<div align="center">
<img src="docs/screenshots/online-lobby.png" alt="Online room with four players, each with a different hat color" width="49%">
<img src="docs/screenshots/online-game.png" alt="Four Freddys with colored hats and name tags cooking together while Taylor walks around" width="49%">
</div>

- Up to **8 players** on computers. If anyone joins from a phone, the room is capped at **2**.
- Bigger teams get orders faster and higher star goals. From 3 players on, a third oven opens up.
- Everyone who worked on a pizza splits its points. Each level ends with the **top 3 players**, and level 10 with the **full room ranking**.
- Each player sees the game in their own language and theme.
- You can open the shop from the room and between levels. **Back** returns you to the results screen without leaving the room.
- The match runs in the host's browser, so the host needs to keep the game tab open. Online games don't pause.

<h2 id="install" align="center"><img src="docs/art/title-install.png" alt="Install" width="820"></h2>

| Device | How |
| --- | --- |
| **Windows** | [Download the installer](https://github.com/mcemy/fnaf-inspired-overcooked-game/releases/latest/download/FNAF-Pizza-Kitchen-Windows.exe) |
| **Linux** | [Download the AppImage](https://github.com/mcemy/fnaf-inspired-overcooked-game/releases/latest/download/FNAF-Pizza-Kitchen-Linux.AppImage) and allow it to run as a program |
| **Android phone, Android TV, Google TV, TV Box** | Open [fnaf-pizza.vercel.app/apk](https://fnaf-pizza.vercel.app/apk) to download the APK (Android 8 or newer). On the TV, type that address in the **Downloader** app |
| **iPhone and iPad** | Open the [site](https://fnaf-pizza.vercel.app) in Safari, tap **Share** and then **Add to Home Screen** |

- Windows and Android may warn that they don't know the app, because it doesn't come from a store.
- The apps update themselves: the new version of the game downloads while you play and is there the next time you open it.
- Solo and same-screen games work offline. App and site players can join the same online rooms.
- An app starts from zero. To bring your coins, skins and levels, open the options, pick **PROGRESS** and type the code shown on the other device. Each side keeps the best of both.
- No Android on your TV? Plug the computer in with an HDMI cable and turn on **Full screen** in the options.

<h2 id="ranking" align="center"><img src="docs/art/title-ranking.png" alt="World ranking" width="820"></h2>

Before every game you type a **name of up to 4 characters**, like on an arcade cabinet, and your score goes up against everyone who plays. There is a top 10 for solo runs, one for endless mode and one for co-op games (online or on the same screen), where each player enters with the points they made.

<div align="center">
<img src="docs/screenshots/level-complete.png" alt="Level complete screen with stars and score" width="49%">
<img src="docs/screenshots/ranking.png" alt="World ranking with the ten best scores and your own row highlighted" width="49%">
</div>

- Retrying a level after a game over continues the same run, so it updates its row instead of adding a new one.
- Playing offline? The score is sent the next time the game opens.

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

In the menus, move with the stick or the arrow keys, confirm with <kbd>A</kbd> / <kbd>✕</kbd> and go back with <kbd>B</kbd> / <kbd>○</kbd>. If a controller disconnects, the game pauses and waits for it.

On phones, play in landscape. Solo games pause themselves if you rotate to portrait or switch tabs.

The <img src="docs/art/icon-gear.png" alt="gear" width="20"> button on the start screen (or **OPTIONS** in the pause menu) sets the volume, the language, full screen and the CRT screen effect, and brings the tutorial back. **Fewer flashes** keeps anything that covers the screen from flashing more than 3 times a second, following the W3C guideline: jumpscares stay dark, and the static and the flickering lights are toned down.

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
  <tr><td>Triple Cheese</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"></td><td align="center">190</td><td align="center">6</td></tr>
  <tr><td>Veggie</td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-sauce.png" alt="sauce" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-mushroom.png" alt="mushroom" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"><img src="docs/art/icon-pepper.png" alt="pepper" width="24"></td><td align="center">250</td><td align="center">7</td></tr>
  <tr><td>Country <i>(no sauce)</i></td><td><img src="docs/art/icon-dough.png" alt="dough" width="24"><img src="docs/art/icon-cheese.png" alt="cheese" width="24"><img src="docs/art/icon-pepperoni.png" alt="bacon" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"><img src="docs/art/icon-corn.png" alt="corn" width="24"></td><td align="center">230</td><td align="center">8</td></tr>
</table>

<h2 id="run" align="center"><img src="docs/art/title-run.png" alt="Run locally" width="820"></h2>

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/mcemy/fnaf-inspired-overcooked-game.git
cd fnaf-inspired-overcooked-game
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`). To try the online mode alone, open it in two tabs. `npm run build` creates the production version in `dist/`.

### Building the apps

The apps are the same game, packed: `apps/desktop` (Electron) and `apps/android` (Capacitor). After `npm run build`:

- **Computer:** in `apps/desktop`, run `npm install` and then `npm start` to open it, or `npm run build` to create the installer.
- **Android:** in `apps/android`, run `npm install`, `npm run sync` and `npm run open` (needs Android Studio).

To publish, raise the version in `package.json` and push a tag with the same number, like `v1.0.0`. GitHub builds everything and puts it in **Releases**. Before the first time, create the Android signing key:

```bash
keytool -genkeypair -keystore release.jks -storetype PKCS12 -alias fnaf-pizza -keyalg RSA -keysize 2048 -validity 10000
```

Then save two repository secrets: `ANDROID_KEYSTORE_BASE64` (the file in base64) and `ANDROID_KEYSTORE_PASSWORD`. Keep a copy of the file and never commit it: without it, nobody can update the app they installed.

### Turning on the world ranking

The scores live in a Redis database that has to be connected once:

1. In the project on Vercel, open **Storage** and create an **Upstash for Redis** database (the free plan is enough).
2. Connect it to the project. Vercel adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables by itself.
3. Redeploy.

Without a database, or with `npm run dev` (which doesn't run the `/api` function), the ranking shows only the games from that device. To run the function locally, use [`vercel dev`](https://vercel.com/docs/cli/dev).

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

<sub>Psst: try clicking Freddy's nose on the start screen. It's not the only secret in here. And if you ever see a golden plush in a corner, <b>don't</b> double-click it. The ★ button on the start screen opens the album, with a hint for the next secret and every cutscene you've seen. It also keeps your certificates: awards for how you play a shift, good or terrible, and a few of them unlock skins.</sub>

</div>
