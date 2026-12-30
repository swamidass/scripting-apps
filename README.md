# Scripting apps

## [Plunder](Plunder/)

Import this project directory in Scripting on iPhone or iPad

`https://github.com/swamidass/scripting-apps/tree/main/Plunder`

- Roll sail for 1–6 moves. A boxed 1 spins the compass and records the storm center on both panels.
- Spin for a manual coordinate. A–L run top to bottom and 1–18 left to right. The heavier lines divide six 6×6 tiles. A red marker shows the exact square.
- Roll both dice for combat. Adjust attack and defense from +0 to +3 before or after rolling. Bonuses carry forward. The attacker wins ties.
- Tap a clock to inspect the last eight entries in that panel. Numbers identify rolls across panels. Undo removes the newest entry in that panel. Undoing a storm sail also removes its linked spin without touching manual spins. Undoing just the compass leaves the sail as rolled.
- Roll buttons ignore repeated taps for 600 ms each. History and bonuses clear when the script exits.

Rules reference [Plunder: A Pirate’s Life](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/121%20Plunder%20Instructions.pdf). This is an unofficial dice and compass utility.

## [PitWatch](PitWatch/)

In Scripting, import the GitHub directory `https://github.com/swamidass/scripting-apps/tree/main/PitWatch` or pull updates from that source. Run PitWatch and tap **Skip ahead 30 min** to follow a simulated brisket cook.

Version 1.0.2 saves the simulation step and target temperature to `PitWatch-demo.json` in Scripting’s iCloud Drive documents after each change. Restart demo resets both values. Reopen the script to load the file. Edits from multiple devices are not merged. If iCloud is unavailable or the file cannot be read, the demo runs in memory and shows a warning.

No grill, backend or credentials are involved. The repository contains only code and demo data.
