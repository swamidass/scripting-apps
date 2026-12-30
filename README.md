# Scripting apps

Personal iPhone apps for [Scripting](https://scripting.fun/).

## [PitWatch](PitWatch/)

[Download PitWatch.scripting](PitWatch.scripting?raw=true) while signed in to GitHub. Open the downloaded file in Scripting and confirm the import. Run PitWatch, choose a target and tap **Skip ahead 30 min** to follow a simulated brisket cook.

The demo resets on exit. It uses sample readings only and has no connection to a grill or backend.

To rebuild the package from the repository root after editing the source, run

```sh
python3 -m zipfile -c PitWatch.scripting PitWatch/index.tsx PitWatch/script.json
```
