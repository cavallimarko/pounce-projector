# 🐾 Pounce Projector

Floor games for cats. Point a projector at the floor, open the page, and your cat can chase mice, laser dots, bugs, feathers, wiggly strings and fish. It runs entirely in the browser with no install, no build step and no tracking, so it can be hosted for free on GitHub Pages.

## Games

| # | Game | What it does |
|---|------|--------------|
| 1 | **Mice** | Mice that dart, pause, twitch, squeak, and hide off the edges |
| 2 | **Laser dot** | Zips, circles, jitters, zig-zags, stops dead, vanishes and reappears |
| 3 | **Bugs & flies** | Erratic flyers with flapping wings that land and take off again |
| 4 | **Feather wand** | A feather on a springy string that swoops, flicks and lifts away |
| 5 | **Wiggly string** | A slithering ribbon or worm |
| 6 | **Fish pond** | Calm fish with ripple bursts, a slower game for older cats |
| 7 | **Peekaboo holes** | Mice poke their heads out of holes and dash between them |
| 8 | **Mixed bag** | A bit of everything at once |
| 9 | **You drive** | Your mouse or finger moves the laser dot |

## Options

- **Shadow look:** dark prey on a lit floor (the "projected shadow" effect).
- **Light look:** glowing prey on a dark floor. Blue and yellow are the default colors because cats are dichromats and see them best, while red looks dull to them.
- Speed, number of prey, size, background brightness
- Synthesized squeaks, chirps and bloops (no audio files needed)
- **Session timer** that slows the prey for a cool-down in the last minute, then ends with a reminder to give your cat a real "catch"
- **Auto-cycle** to a new game every 2 minutes so your cat doesn't get bored
- **Fit to the floor:** margins shrink the play area to match the projected patch. Everything outside it stays black, so no light spills onto walls.
- **Tap to catch:** on a tablet lying on the floor, a paw tap on the prey counts as a catch.
- **Camera mode (beta):** a webcam watching the play area spots movement. Prey runs away when your cat gets close, and a pounce right on it counts as a catch. All processing happens on your device and no video leaves the browser.

Your settings are saved in the browser.

## Controls

**TV / projector remote:** arrows pick a game on the menu and **OK** starts it. While playing, **◀ ▶** change the game, **▲ ▼** change the speed, **OK** opens the settings and **Back** returns to the menu. In the settings, **▲ ▼** move between options and **◀ ▶** change them.

**Keyboard:** `H` settings · `F` fullscreen · `Space` pause / play again · `1`–`9` change game

## Playing on an Android projector (e.g. Magcubic HY320 / HY300)

1. On the projector, open Google Play and install a TV-friendly browser such as **TV Bro**.
2. Open your GitHub Pages link (see below). Bookmark it so next time is one click.
3. Use the remote: pick a game, press **OK**, and it goes fullscreen.
4. Turn off auto keystone, point the projector at the floor, and use **Fit to the floor** in the settings to trim the picture.
5. Small projectors are fairly dim, so in daylight use the **Light** look with blue or yellow prey.

## Setup tips

1. Mount or place the projector so it points down at the floor, ideally from above and behind the cat so its body casts fewer real shadows over the image. A short-throw or mini projector on a shelf works well.
2. Darken the room. "Shadow" mode works better in brighter rooms, "Light" mode in dark rooms.
3. Turn on **Show the play area outline** and adjust the margins until the outline matches your floor area.
4. For camera mode, place a webcam (a laptop camera works) so it sees the same patch of floor. Turn on **Show motion** and adjust **Sensitivity** and **Flip** until the pink motion overlay lines up with real movement.

## Hosting it on GitHub Pages

1. Create a public repository on GitHub and push these files to the `main` branch.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
3. After a minute or so the game is live at `https://<your-username>.github.io/<repo-name>/`.

The camera needs HTTPS, which GitHub Pages provides. To test on your own machine, run `python3 -m http.server` and open `http://localhost:8000`.

## Cat safety

- With laser-style games there's nothing to physically catch, which frustrates some cats. End every session with a real toy or a treat. The session timer reminds you.
- Keep sessions short, about 5–15 minutes, a few times a day.
- Don't let your cat stare straight into the projector lens.

## Ideas / roadmap

- [ ] Phone as remote: control the dot from your phone while a laptop drives the projector (needs WebRTC or a relay)
- [ ] Proper 4-corner camera calibration (a homography), so the camera can sit anywhere
- [ ] Bird shadows that sweep across the floor and a "hawk overhead" game
- [ ] Butterfly, cockroach and lizard prey types
- [ ] "Hunt sequence" mode that strings together stalk → chase → catch → rest, matching a cat's natural hunting cycle
- [ ] Per-cat profiles with play history and favourite games
- [ ] Two-cat mode: split the floor so each cat gets its own prey
- [ ] Scheduled play sessions while you're away
- [ ] An installable PWA that works offline

## License

MIT
