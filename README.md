# Scripting apps

## [Plunder](Plunder/)

Import this project directory in Scripting on iPhone or iPad

`https://github.com/swamidass/scripting-apps/tree/main/Plunder`

### Version 1.4.1

Pull the whole project in Scripting and open Plunder once. For interactive controls use iOS or iPadOS 17 or later.

- **Large Home Screen widget** — Add a large Scripting widget. Long-press it, choose Edit Widget and select Plunder. Tap Open beside the sailing die to launch Plunder. No parameter is needed. Only the large size is designed here.
- **Live Activity** — In Plunder tap the upper-right ••• and choose Start Live Activity. Use the same menu to end it. On supported phones hold the Dynamic Island to expand controls. Unlock to interact.
- **Shared game** — The widget and Live Activity show the latest rolls and use instant results. The full app provides animation and history. Wait for the updated result before tapping again. Stale controls refresh instead of rolling twice.
- **History** — Local to this script on this device. Reopen to resume. After 12 hours of inactivity, the next load starts fresh. Choose ••• → New game to clear sooner.

- Plunder enables rotation while open. Turn off Portrait Orientation Lock to rotate. The speaker and waveform buttons control sound and haptics separately. Availability depends on Scripting version and device hardware.

- A boxed sailing 1 starts a Storm spin after the die settles. The compass also has Storm, X and Other controls. Rows run A–L from top to bottom and columns 1–18 from left to right.
- Choose attack bonuses up to +2 and defense bonuses up to +3 before or after rolling. Tap the same level twice to remove it. Attack wins ties.
- Tap the result to reset the battle and bonuses. The dice keep their last faces until you roll again. Initial faces are examples.
- Use each panel's arrows to browse its entire session history. Tap its counter to return to the newest roll. Timestamps show the local roll time including seconds. Bonus edits preserve the roll time.

Rules reference [Plunder: A Pirate’s Life](https://www.buffalolib.org/sites/default/files/gaming-unplugged/inst/121%20Plunder%20Instructions.pdf). This is an unofficial dice and compass utility.

## [PitWatch](PitWatch/)

In Scripting, import the GitHub directory `https://github.com/swamidass/scripting-apps/tree/main/PitWatch` or pull updates from that source. Run PitWatch and tap **Skip ahead 30 min** to follow a simulated brisket cook.

Version 1.0.2 saves the simulation step and target temperature to `PitWatch-demo.json` in Scripting’s iCloud Drive documents after each change. Restart demo resets both values. Reopen the script to load the file. Edits from multiple devices are not merged. If iCloud is unavailable or the file cannot be read, the demo runs in memory and shows a warning.

No grill, backend or credentials are involved. The repository contains only code and demo data.
