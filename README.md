# Deck Unlock Guard

A [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin for Steam Decks whose BIOS
power and GPU limits were raised (for example with the SREP runtime patcher on BIOS F7A0131+).

- **Warns** when the unlock is gone: GPU clock range back to the stock 1600 MHz, BIOS version changed,
  or the PPT limit lower than the saved known-good state.
- **Keeps Steam's TDP and GPU sliders raised across SteamOS updates.** A boot service in `/etc` rebuilds
  `steam-deck.toml` from the stock file and bind-mounts it over the original. It raises nothing when the
  BIOS unlock is not detected, and never sets the GPU above what the BIOS allows.
- **Blocks automatic BIOS updates** (masks `jupiter-biosupdate.service`) on request.
- **Copies your own patcher files** from `~/bios-unlock` to the internal EFI partition, so the unlock can be
  redone from the boot menu (Vol+ and Power → Boot From File) without a USB stick.

It never flashes a BIOS and ships no patcher. Raising power limits is at your own risk.

## Getting the patcher

The plugin does not download the patcher. Follow
[Stanto's guide to unlocking the LCD and OLED Steam Deck BIOS](https://www.stanto.com/steam-deck/how-to-unlock-the-lcd-and-oled-steam-deck-bios-for-increased-tdp-and-other-features/):
back up your BIOS first (`sudo /usr/share/jupiter_bios_updater/h2offt ~/biosbkp.fd -O`), check that the
toolkit supports your BIOS version, and do the first unlock from a USB stick. Then copy the patcher's `.efi`
and its config file into `~/bios-unlock` and press **Install patcher to internal disk** in the plugin, so
later unlocks need no stick.

## Install / update

Install the zip from the [releases](https://github.com/padok/decky-unlock-guard/releases) with Decky's
developer mode, or keep it updated with Decky Direct Updater.

## Build

```sh
npm ci && npm run build
```
