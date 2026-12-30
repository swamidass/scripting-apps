# Scripting apps

## [Plunder](Plunder/)

Import this project directory in Scripting on iPhone or iPad

`https://github.com/swamidass/scripting-apps/tree/main/Plunder`

### Version 1.1.1

The Battle panel turns red for attack or black for defense. Clear resets dice and bonuses while preserving history. Tap the left arrow to revisit the last battle.

- Rotate between portrait and landscape. Each panel reveals a roll in about a second and ignores repeat taps during the reveal.
- A boxed sailing 1 automatically spins Storm. Read the coordinate on the Compass panel.
- Choose Storm (blue), the red X, or Other (teal) for a manual spin. Rows A–L run from top to bottom and columns 1–18 from left to right. The heavier lines divide six 6×6 tiles.
- Tap Battle! to roll both dice. The attacker wins ties. Tap 1, 2 or 3 on either side to set that bonus, then tap the selected level again to clear it. You can edit bonuses after rolling. The latest battle's bonuses carry forward.
- Each panel keeps eight results until the script exits. Use the left and right arrows to inspect older and newer entries. The footer shows when the displayed result was rolled and its age. Editing a past battle does not change the latest bonuses or the original time.

Rules reference [Plunder: A Pirate’s Life](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/121%20Plunder%20Instructions.pdf). This is an unofficial dice and compass utility.

## [PitWatch](PitWatch/)

In Scripting, import the GitHub directory `https://github.com/swamidass/scripting-apps/tree/main/PitWatch` or pull updates from that source. Run PitWatch and tap **Skip ahead 30 min** to follow a simulated brisket cook.

Version 1.0.2 saves the simulation step and target temperature to `PitWatch-demo.json` in Scripting’s iCloud Drive documents after each change. Restart demo resets both values. Reopen the script to load the file. Edits from multiple devices are not merged. If iCloud is unavailable or the file cannot be read, the demo runs in memory and shows a warning.

No grill, backend or credentials are involved. The repository contains only code and demo data.
