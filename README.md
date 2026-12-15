# Deck Unlock Guard

A [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin for Steam Decks whose BIOS
power and GPU limits were raised (for example with the SREP runtime patcher on BIOS F7A0131+).

- **Warns** when the unlock is gone: GPU clock range back to the stock 1600 MHz, BIOS version changed,
  or the PPT limit lower than the saved known-good state. (Stock SteamOS does not let programs read the PPT
  limits, so that check only works where `ryzenadj -i` can read the SMU table, e.g. with `iomem=relaxed`; the
  GPU clock range is the check that always works.)
- **Keeps Steam's TDP and GPU sliders raised across SteamOS updates.** A boot service in `/etc` rebuilds
  `steam-deck.toml` from the stock file and bind-mounts it over the original. It raises nothing when the
  BIOS unlock is not detected, and never sets the GPU above what the BIOS allows.
- **Compatibility guard** (`compat.json`): BIOS versions the patcher is known to work on, with SHA-256 of
  Valve's signed BIOS files, and verified patcher file sets (SHA-256 of the `.efi` and `.cfg`). The plugin
  only installs or boots a patcher whose checksums match a set verified for the running BIOS, and warns
  when the BIOS SteamOS would flash next is not on the list or has an unexpected checksum. Then you can
  block automatic BIOS updates (masks `jupiter-biosupdate.service`). New BIOS or patcher versions are
  added to `compat.json` in a release once verified on hardware.
- **Copies your own patcher files** from `~/bios-unlock` to the internal EFI partition, so the unlock can be
  redone from the boot menu (Vol+ and Power → Boot From File) without a USB stick.

It never flashes a BIOS and ships no patcher. Raising power limits is at your own risk.

## Guide: unlock the BIOS and keep it

The plugin does not download the patcher. It comes from
[Stanto's guide to unlocking the LCD and OLED Steam Deck BIOS](https://www.stanto.com/steam-deck/how-to-unlock-the-lcd-and-oled-steam-deck-bios-for-increased-tdp-and-other-features/),
which works on LCD BIOS F7A0131/F7A0133 and OLED F7G0109-F7G0114. Read it first.

1. **Back up your BIOS** in Desktop Mode and keep a copy off the Deck:
   `sudo /usr/share/jupiter_bios_updater/h2offt ~/biosbkp.fd -O`
2. **Download the toolkit** from the guide:
   [toolkittounlock-stanto.zip](https://www.stanto.com/files/toolkittounlock-stanto.zip)
   (it contains `runtime-patcher.efi` and `srep_config.cfg`).
3. **Get the files onto the Deck** - either way works:
   - *No USB stick:* extract both files into `~/bios-unlock`, install this plugin, press
     **Install patcher to internal disk**, then **Reboot into BIOS unlock**.
   - *USB stick:* copy both files to the root of a FAT32 stick, power off, hold Vol+ and Power,
     Boot From File, pick the stick and `runtime-patcher.efi`.
4. **In the Setup Utility** (AMD CBS / PBS menus) raise Fast/Slow PPT and, on BIOS F7A0131+, the GPU clock
   in small steps; the guide advises staying around 22 W on stock cooling. Save and exit.
5. **In the plugin** press **Save current BIOS state as known-good**, set the slider limits and press
   **Apply slider limits**, and switch **Automatic BIOS updates** off.

The BIOS keeps the settings, but the hidden menus need the patcher again each time you want to change
them: use **Reboot into BIOS unlock**. If the plugin warns that the unlock is gone (for example after a
BIOS update), repeat step 4.

## Install / update

Install the zip from the [releases](https://github.com/padok/decky-unlock-guard/releases) with Decky's
developer mode, or keep it updated with Decky Direct Updater.

## Build

```sh
npm ci && npm run build
```
