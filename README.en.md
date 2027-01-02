# Gomokucube · 五子魔方

[中文](README.md) · **English**　|　**v5.4.1** · 2027.01.02

[Play solo or locally](https://awua-dcm.github.io/gomoku-3d-4d/) · [Play online](https://www.gomokucube.com/) · [Watch *Breakthrough*](https://awua-dcm.github.io/gomoku-3d-4d/trailer-720p.mp4)

A 15 × 15 board shows 25 black stones and 25 white. Press **Auto demo** to unfold those fifty points into a cube of 101 stones. Follow the winning diagonal through five layers, then switch to **Top view** to see the original position again.

**Gomokucube** takes five in a row from a flat board into a cube, then brings time and parallel worlds into play. Share a screen with a friend, challenge the computer, or meet an opponent online.

## Rules and clocks

Start with Original or choose Freestyle, Standard, Renju, Swap, Swap2, Pro or Caro. The first and second sides keep their rules regardless of stone color. In 7D Weave, Original uses 2 + 1 + 2. Other rules let you set three positive segment lengths. Without wrapping the total cannot exceed the side length. With wrapping each segment may use up to one full circuit.

Set a time bank per player, a move limit or both. An increment adds time after a completed turn. Open Rules to resume or replay games from the new panel.

## Six ways to play

| Dimension | Your move |
| --- | --- |
| **2D · Classic** | Make five across, down or diagonally. Move a black hole to clear a point, build a foundation for a second layer, or finish a line before your stones turn gray. |
| **3D · Cube** | Pick a layer and place a stone. Rotate the view to check all 13 directions. A single diagonal can pass through five layers. |
| **4D · Time** | Stones keep the phase they were placed in. Only the current phase, dawn or night, counts toward five. Delay to borrow a step, hasten to return it, or rotate a layer to change the position. |
| **5D · Gate Relay** | Choose a gate to send an echo into another world. Your opponent can intercept it by taking the marked point. Make five to claim a world. Claim two worlds to win. |
| **6D · Mirror Choice** | Offer two points in another world, one at the same coordinates and one reflected through the center of that layer. Your opponent picks one for you before taking their turn. Win two worlds to win the match. |
| **7D · Three-World Weave** | Line up the three grids. Take two stones from one world, one from another and two from the third to make a straight line of five in your color. Any world can supply the middle stone. |

## Play your first game

1. **Start in 2D.** Select **Play 2D**, choose a 15 × 15 board and an opponent, then press **Start game**. In 2D through 4D, the first player wins with exactly five. The second wins with five or more.
2. **Look across layers.** In 3D, drag the cube to find a line, then play on the layer grid. Open **Higher dimensions** for guided games with gates, mirrors and three-world lines.
3. **Replay the turning point.** After a 2D game, open **History**, expand the move list and select **Replay game**. Step through the moves, export the game as an image or save a victory poster.

## Explore the dimensions

Open **What is 2D?** beside the first board’s title or follow the same link in any chapter up to 7D. In 4D, move the slice to `w = 0.6` and watch the radius change to `0.8`. In 7D, take a particle around a full circle and compare the timestamps at the start and finish.

Underlined terms open a second explanation. Go back and the slider will be right where you left it.

## Offline play and rules

[Download the public offline source](https://github.com/AWua-Dcm/gomoku-3d-4d/archive/refs/tags/v5.4.1.zip), unzip it and open `index.html` at the top level. The game itself lives in [Web_Gomoku3D/index.html](Web_Gomoku3D/index.html). Keep `trailer-720p.mp4` beside that file to watch *Breakthrough* offline.

Choose Chinese, English, Japanese, Korean, Russian or French in the game. Open **Rules** while playing or read the [English rules](Web_Gomoku3D/RULES_SPEC.en.md) and [Chinese rules](Web_Gomoku3D/RULES_SPEC.md).

[Offline source code](https://github.com/AWua-Dcm/gomoku-3d-4d) · [MIT license](LICENSE)

## Support the game

If you enjoyed a game of Gomokucube, you can support the author on [Afdian](https://afdian.com/a/awuadcm666) or scan either code below. Thank you for playing.

<table>
  <tr>
    <td align="center">Alipay<br><img src="assets/donate-alipay.jpg" width="184" alt="Alipay donation QR code"></td>
    <td align="center">WeChat Pay<br><img src="assets/donate-wechat.jpg" width="184" alt="WeChat Pay donation QR code"></td>
  </tr>
</table>

## 📋 Changelog

### 2027.01.02

- 📱 **v5.4.1** In landscape on small phones, the 5D–7D board, layer selector and move controls now fit side by side. Tap to enlarge the active slice in 3D and 4D.
- 🎞️ Open a 2D replay from the results screen. Rotating your phone keeps the board in proportion and the replay on the same move.
- ⏱️ Original games again offer a stopwatch and a per-move timer. Resuming a game, keeping your color or undoing a mirror choice no longer resets the move clock.
- 🧩 Fixed foul checks after layer rotations, open threes in 7D Weave and three-stone wins in Swap2. Winning lines now appear after phase changes. The computer can use legal points in the second row when placing black holes.

### 2027.01.01

- 🎯 **v5.4.0** Choose from eight rule sets, customize the three segments in 7D Weave, and combine a time bank, move limit and increment. The setup controls share one row.

### 2026.12.30

- 🛠️ **v5.3.8** The computer now blocks immediate threats more reliably, reads night positions correctly and can rotate out of danger. Retry a missed swap in the 2D tutorial right away. In local 5D–7D games, opening a dialog pauses the clock, and Esc asks before you leave.

### 2026.12.29

- 🎮 **v5.3.7** Updated the setup screen and computer opponents across 2D–7D. This edition supports local two-player and computer games.
- 🛠️ **v5.3.6** Fixed several issues.

### 2026.12.28

- 🎨 **v5.3.5** Reworked the opening animation. The top view shows the original position.
- 📖 **v5.3.4** Added interactive guides for 2D through 7D.

### 2026.12.27

- 🎨 **v5.3.3** Redesigned the introduction and added the *Breakthrough* trailer.

### 2026.12.23

- 🛠️ **v5.3.2** Kept the 2D board in place when the clock starts.

### 2026.12.13

- 🛠️ **v5.3.1** Fixed the board disappearing after screen rotation and improved touch controls.
- 🎨 **v5.3.0** Added a scrolling ink landscape and refined game setup and the AI difficulty slider.

### 2026.12.11

- 🛠️ **v5.2.1 Fixes** aligns layer views and their click targets with the front of the 3D board, corrects higher-dimensional drag rotation, and fixes preview scaling and pixel transitions.

### 2026.12.06

- 🛠️ **v5.1.2** Unified the paper background, halved the width of the help area, and kept the board clear of help at its default size while allowing overlap when zoomed in. Aligned the Deep Thought lightning toggle and delayed Play Now until the AI has been thinking for 10 seconds.

### 2026.12.05

- 🛠️ **v5.1.1** Fixed the touch states for the lightning toggle and move confirmation, kept the difficulty slider in place, and refined icon size and spacing.
- 🧩 **v5.1.0** Added the Deep Thought lightning control with background analysis and timed move selection, improved tactical and rotation search, and refined the high-dimensional timing and move confirmation previews.

### 2026.12.04

- 🛠️ **v5.0.3** Improved animation.
- 🛠️ **v5.0.2** Added extra-rule toggles and plain-language descriptions for Higher Dimensions presets, and fixed the pixel transition so it reveals the live interface tile by tile.
- 🛠️ **v5.0.1** Aligned the Higher Dimensions settings layout with the main setup, added the reverse transition on return, and kept pixels fixed while revealing the full preview as soon as the transition ends.
- 🧩 **v5.0.0** Added Higher Dimensions with a full-screen pixel transition and interactive board, guide, and settings previews for 5D–7D. Renamed the playable 2D–4D modes, made tutorial hints collapsible, and clarified the rotation and day/night instructions.

### 2026.12.02

- 🛠️ **v4.2.3** Fixed several issues

### 2026.11.09

- 🧩 **v4.2.2** The online version adds copy-invite links (auto-join after sign-in) and a quick-rematch return flow; the public build is offline-only and only carries the version bump.
- 🧩 **v4.2.1** Six-language account and friends panels (including sign-in / registration, with short button labels); records show wins and losses only; new accounts start with a letter, digits optional, no underscores (online version).
- 🧩 **v4.2.0** Added social features: accounts, friends and friendly matches, cloud records and privacy settings (online version).

### 2026.11.08

- 🧩 **v4.1.1** Expanded the knowledge panels with scientific concepts for black holes, floating stones, aging, the thirteen directions, layer rotation and connected edges (event horizon, Epiphyllum, Chebyshev distance, gravitational time dilation and more); underlined terms open a second-level panel, with X / Esc returning level by level.
- 🧩 **v4.1.0** Added the **Multidimensional Entry** introduction: a scrolling long-form tour of 2D, 3D and 4D play with knowledge panels, and unified flat paper-and-indigo buttons; the introduction is isolated from real games and stays inside the single file.

### 2026.11.02

- 🧩 **v4.0.0** Added 2D gameplay (classic, black-hole, floating and aging modes plus all eight combinations) and custom keybindings, with new 2D tutorials, AI, rule tests and mobile layout fixes.

### 2026.10.26

- 🛠️ **v3.2.1** Fixed 4D day/night "Haste" losing its overflow time when only one cell was left in the phase: a full cycle is no longer one move longer (always 2 × period); 15 phase-clock regression assertions added.

### 2026.10.24

- 🧩 **v3.2.0** Game-screen, clock and online update: flat-shaded stones, five bottom keys with board-appearance settings, millisecond clocks (local clock option / online per-move limit), online start confirmation and emoji; fixed the preview pan and LAN room-code copy.

### 2026.10.22

- 🧩 **v3.1.11** Membership removed and entries reorganized (Human hides thinking level / who plays first; online builds put the Online button there; History/Membership/Online hidden in play); new full move record, victory poster and long-image export (both show the difficulty ladder; Ultra gets an exclusive badge), with a nickname dialog before export; the tip panel now shows Alipay/WeChat QR codes and the Afdian link; mobile export uses the share sheet so the image is easy to save.

### 2026.10.21

- 🧩 **v3.1.10** Added a web app icon and a **Tip** entry top-right (Alipay/WeChat QR codes + Afdian); tipping changes nothing.
- 🧩 **v3.1.9** Public release cleanup: the repository and the public distribution contain the single-player game only.

### 2026.10.14

- 🧩 **v3.1.8** Game records plus a gameplay audit: each finished game leaves a one-line summary (last 50; undoing back into the game removes its line), two 4D-vs-computer bugs fixed, and the rules text now matches the implementation.

### 2026.10.09

- 🛠️ **v3.1.7** Fixed a batch of issues found by testing, ordered by whether a player can
  feel them: UI state (particle ghosts, the rotation-preview/restart fork, `R` in a tutorial,
  an unbanner that would not go away), an interaction deadlock, layout overflow on narrow and
  phone-landscape screens, English plurals and four copy statements that contradicted the
  implementation, three rules-kernel verdicts (overline scan order, wrap double-counting,
  winning-line coordinates), and four robustness fixes in the online server; details in the commits.

### 2026.10.06

- 🧩 **v3.1.6** The redesigned start screen features a rice-paper ground, bamboo/jade controls, a
  running-script brush title (inlined font subset, 5.5 KB, single-file premise kept) and a vertical
  classical-Chinese watermark; behind it all, a character-particle layer scatters away from the
  cursor and springs back, denser on the right, and stops its rAF entirely once at rest

### 2026.10.01

- 🛠️ **v3.1.5** Various fixes

### 2026.09.30

- 🛠️ **v3.1.4** Verification gaps closed: three invariants that only a throwaway probe was watching
  are now in the real suites — canvas bitmap sizing, the phase halo (one check for the 2D panel's
  pixels, one for the 3D instance count) and self-play under wrapping; the first halo check was a
  **false test** (it only covered the 2D pass, and stayed green with the 3D pass removed)
- 🛠️ **v3.1.3** Various fixes
- 🧩 **v3.1.2** Wrapping joins the game for real: the 4D mode "4D · Time" turns all three on at once
  (Rubik rotation / space wrapping / day and night); 3D gains two checkboxes — "Rubik rotation" and
  "Space wrapping" — tick whichever you want (neither is ticked by default; unticked is plain 3D)
- 🧩 **v3.1.1** Day and night now show the phase with a **halo**: a thin ring around every stone,
  pale red for day and pale blue for night — both phases are drawn equally clearly instead of
  being told apart by opacity
- 🧩 **v3.1.0** Wrapping is **now visible**: the ring of cells hugging the outside of the board
  draws **shadows** of the stones on the boundary — a line leaving the right edge shows its
  continuation one cell past it, so a five across the seam no longer has to be imagined
- 🛠️ **v3.0.1** Various fixes

### 2026.09.29

- 🧩 **v3.0.0** New 4D mechanics: **wrapping** (the six faces are joined, so a five may cross an
  edge), **day / night** (the board alternates phase and only lines of the current phase count; a move
  may declare "hold" to stall the clock or "hasten" to push it — borrowed time is repaid out of the
  next phase, so you can only shift it, never create it) and a **phase timeline** below the flat board
  (one column per move, the background shows the phase); plus a **tutorial** whose three levels cover
  rotation, wrapping and day / night
- 🖼️ **v2.10.17** Setup screen: the mode bar is now two rows (how to look / whom to show); rotation
  cooldown becomes a typed number like the board size (3 – 10), and the freed row goes to the new
  "phase length" (10 – 30); at Ultra the slider shifts up a few pixels with a small note below it
- 🧩 **v2.10.16** Computer opponent: 4D rotation now competes with placing a stone (same search,
  higher score wins); Ultra gains a kill search over open threes (VCT); added a Zobrist table
- 🛠️ **v2.10.15** Board size upper limit lowered from 50 to 30 (`8 – 30`)

- 🧩 **v2.10.14** Stronger computer opponent: fixed "its second stone wanders off to the player's
  layer"; the leaf evaluation adds the two best threats; Extra high goes to 5 plies and Ultra deepens
  iteratively; the kill search stops missing one case

### 2026.09.28

- 🖼️ **v2.10.13** Reworked the start-screen background: the light is staged again so the demo board's lower edge no longer dissolves into the paper (the two washes used to sit on different light paths, so the page read flat and a near-white wireframe on an equally bright sheet had no structure); the vermilion seal now carries a soft glow as the page's single point of light

### 2026.09.27

- 🛠️ **v2.10.12** Various fixes
- 🖼️ **v2.10.11** 4D rotation panel: "Confirm" and "Cancel" are now permanent — greyed out and inert until you press "Rotate", when they light up with a ring. The "Restore rotation" button is gone (that slot now holds these two); use Undo or the `Y` key for the same thing.
- 🧩 **v2.10.10** Rotating a layer in 4D is now two steps: "Rotate" first **turns the board so you can see it** (no turn used, not counted as a move); the two buttons then become "Confirm" and "Cancel" with a highlighted ring, and only "Confirm" makes it real. No placing stones during the preview.
- 🖼️ **v2.10.9** Colour tweaks: ghost-layer stones are a shade deeper, and the 3D static grid is now a greyer, paler tone (it used to be a warm brown that read as too loud once a whole board was covered); in 4D the computer no longer rotates layers constantly — it rotates only when that genuinely breaks up an open three or better, and its 4D search now goes deeper
- 🛠️ **v2.10.8** Various fixes
- 🛠️ **v2.10.7** Various fixes
- 🖼️ **v2.10.6** Start screen: in all six languages the row labels share one column width and the buttons have a uniform minimum width, so every row lines up; the column was tightened to keep "Start game" above the fold
- 🖼️ **v2.10.5** Start screen: the strength slider is centred; with "Human" selected it is now dimmed and non-interactive rather than hidden (the same treatment the rotation-cooldown buttons get in 3D mode)
- 🖼️ **v2.10.4** Start screen: the strength slider now sits on its own row below the Human / Computer switch, and the two buttons are centred
- 🛠️ **v2.10.3** The strength slider is now genuinely draggable (a native range input, square corners like every other button) and its fill deepens one step per level; the opponent row is now a Human / Computer switch, with the slider appearing only once you pick the computer; all six languages updated
- 🧩 **v2.10.2** The computer opponent is now a five-stop slider (Low / Mid / High / Extra high / Ultra); replaced the evaluation (threat counting per direction, gapped shapes and double threats); the top tier adds a kill search (forced runs of fours)

- 🧩 **v2.10.1** The medium and hard tiers now search: medium looks one reply ahead, hard four plies; fixed moves outside the hard tier's win/block path never being sorted (all three tiers played near-randomly on most turns)
- 🧩 **v2.10.0** Added a computer opponent: easy / medium / hard on the start screen; in 4D it rotates layers too
- 🛠️ **v2.9.1** Desktop: right-drag (or Shift + left-drag) now pans the 3D board; fixed the trackpad pinch zooming the wrong way (the mouse wheel direction was wrong too)

### 2026.09.26

- 🛠️ **v2.9.0** Four phone fixes: setup-screen buttons overlapped, "White only" slid off the screen, the vertical drag moved against your finger, and the language button now reads 中文
- 🗣️ **v2.8.0** Added Japanese, Korean, Russian and French: six UI languages, four more full rule translations, plurals chosen per language (three forms in Russian)
- 🛠️ **v2.7.4** Fixed zooming on phones: pinch to zoom and pan, double-tap to reset
- 🖼️ **v2.7.3** Moved the language and rules buttons to the top-right of the setup screen
- 🛠️ **v2.7.2** Fixed misplaced buttons in the English portrait layout

### 2026.09.25

- 🛠️ **v2.7.1** Various fixes
- 📲 **v2.7.0** Added portrait support — playable in a phone or tablet browser
- 🧩 **v2.6.0** Added the "black only / white only" buttons

### 2026.09.24

- 🧩 **v2.5.0** Added the grid-lines switch, which hides the 3D lattice
- 🗣️ **v2.4.0** Added the English / Chinese switch
- 🛠️ **v2.3.2** Various fixes; published the project on GitHub
- 🖼️ **v2.3.1** Moved the buttons on the setup screen
- 🖼️ **v2.3.0** Reworked the setup screen so it no longer feels split in two
- 📖 **v2.2.1** Revised the rule text
- 🧩 **v2.2.0** Added the rules overlay in the top-right corner
- 🖼️ **v2.1.0** Adjusted the game screen and a few details
- 🧩 **v2.0.0** Added 4D mode: the board can be rotated like a Rubik's cube (more gameplay to come)

### 2026.09.23

- 🛠️ **v1.1.1** Various fixes
- 🧩 **v1.1.0** Added the hover lines that mark a cell
- 🛠️ **v1.0.1** Various fixes
- 🚀 **v1.0.0** First working 3D gomoku prototype
