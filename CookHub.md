# CookHub 2.1

CookHub is a Scripting app for iPhone and iPad. Use the [CookHub directory](https://github.com/swamidass/scripting-apps/tree/main/CookHub) as the import URL. Existing PitWatch installations can pull from their original directory. Install only one copy because Scripting scopes credentials and local history to the script. The old simulation file is ignored.

## Connect devices

Start with **+ Add device**. Choose Pit Boss grill, MEATER account, FireBoard account or a manual device. Name each one and connect when ready. Add as many as needed. Each Pit Boss grill currently needs its own bridge endpoint. Use Manage to rename, filter past cooks, replace credentials or remove an entry. Removing a device retains its journal entries. Existing 2.0 accounts need to be added again under a new name. Old Keychain entries are left untouched.

The device list lives in CookHub-devices.json in Scripting’s iCloud Drive folder. Enable iCloud Drive and open the app again after syncing devices. Credentials stay in Keychain and may need to be reconnected on another phone or tablet. Edit from one device at a time.

- **MEATER → Connect** asks for your MEATER Cloud email and password on the phone. Keep the official app or Block linked to the probes and online. MEATER documents that a probe needs a completed cook connected to Cloud before it appears. CookHub displays internal and ambient temperatures, target, peak, cook status, elapsed time and vendor ETA when available. An unavailable estimate is omitted. [MEATER API](https://github.com/apption-labs/meater-cloud-public-rest-api)
- **FireBoard → Connect** takes the FireBoard login and lists current readings across devices by channel. FireBoard excludes older samples from latest temperatures. [FireBoard API](https://docs.fireboard.io/app/app-api/)
- **Pit Boss → Connect bridge** uses the optional [Docker service](bridge/README.md). Its HTTPS address and separate token are required. It is not hosted by this repository.

The phone submits passwords over HTTPS to the selected vendor and stores the returned token in the script's Keychain. The Pit Boss address and token are stored together in Keychain. No secrets are required in GitHub. Use Manage to refresh, reconnect or remove a local credential. Disconnect does not revoke the vendor token or delete existing logs.

## Record a cook

Tap **Start cook** and name the session. This starts a journal, not an appliance. It records all current connected sensors, including the next readings of any new device. Use **Log manual temperature** for other thermometers, **+ Note** for events, and **+ Timer** for independent iOS notification timers. Allow Scripting notifications and check Focus settings. Tap the readings count for a summary. Tap °F or °C to change units. Manual temperatures use the displayed unit.

CookHub checks each source about every 30 seconds while running in the foreground. Repeated samples and readings older than two minutes are excluded from logs. Vendor apps provide their own alerts. The dashboard does not control heat, assess food safety or guarantee unattended monitoring. Closing CookHub pauses sampling. Reopening resumes the active journal without backfilling missing readings. Scheduled timers are independent of sampling.

An active journal runs on the original device with an iCloud Drive backup. Finish requires iCloud Drive and saves CookHub-<timestamp>.json. Past cooks reads these files, including older exports, and caches up to 20 recently finished sessions locally. Tap Refresh iCloud after syncing. Select a cook to page through its readings. The device filter uses recorded device IDs, so older exports without them appear under Show all. Pit Boss vendor history cannot be imported through the current bridge. Tap a previous cook to export again. Logs include times, device/probe identifiers, readings and notes, never login credentials. iCloud exports are snapshots and do not merge simultaneous edits.

## Development

From the repository root, install TypeScript 5 in a local development environment and run `node tests/cookhub.cjs`. It exercises the real app source using mocked Scripting APIs and vendor responses. The bridge has separate Python tests. The CookHub and PitWatch source directories must be kept identical for updates.
