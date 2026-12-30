# Mr. Jack for TableTop Beamer

A companion add-on for the board game **Mr. Jack** (London, revised edition), made for [TableTop Beamer](https://github.com/McFredward/TableTop-Beamer) 2.4 or later. You track the characters from the dashboard, and the projector shows on the real board what they can do. No camera is needed.

> **Status:** tested from the dashboard on a PC only. It has not been tested yet with a real projector on the physical board.

## Install

In TableTop Beamer, open **Settings → Add-ons**, add this repository as a custom GitHub add-on, then restart if asked:

```
https://github.com/bbosson/ttb-mr-jack
```

## What it projects

- **Reachable cells:** yellow footprints, sewers included.
- **Possible arrests:** a cartoon brawl on reachable cells occupied by another character.
- **Escape routes:** a running figure on each open exit within reach.
- **Lighting:** lit gaslights and Watson's lantern, with the cells they light.
- **Tiles:** open manholes and police cordons.
- **Witnesses:** who is seen, who is not, and who is innocent.

The dashboard is in English, or in French if your browser is.

## Board image

The add-on draws a schematic board, because the printed artwork is copyrighted. You can use your own image under **Display and board**. It must be straight, cropped to the playing area without the round track, with the yellow edge at the bottom. It stays on your computer.

Manual calibration works with either one. Automatic calibration compares the camera picture with the board image, so it needs an image of the real board.

## Good to know

- Leaving through an exit counts as one step from the corner cell. The rulebook we used does not say so explicitly.
- An escape is shown for any character. Whether it is Jack, and was not seen last round, is for the players to know.
- The round counter is not implemented.

## Development

Commit your changes, then add this folder in TableTop Beamer under **Settings → Add-ons → + Local folder**. Restart TableTop Beamer after changing the files used by the server: `index.mjs`, `server/` and `page/rules.js`.

```
npm test
```

To run the add-on checks, from a TableTop Beamer folder where the add-on is installed:

```
node scripts/validate-addon.mjs extensions/mr-jack
```

## License

Copyright (C) 2026 bbosson. The code and drawings of this add-on are under the [GNU General Public License v3.0](LICENSE).

This is an unofficial fan project. The game Mr. Jack, its name and its artwork belong to their respective owners and are not covered by this license.
