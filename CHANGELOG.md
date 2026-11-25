# Changelog

## 0.4.2 — unreleased

Two defects in the update installer, both only visible when the swap goes wrong or
the app lives somewhere unusual.

- **An interrupted update can no longer leave Verse with no build to run.** If a
  swap stopped after the old exe was moved aside, the next attempt found
  `Verse.previous.exe` as the only runnable copy and deleted it instead of using
  it. The updater now puts that build back, logs
  `restored the previous build after an interrupted swap` and reopens it. A backup
  left beside an intact app is still treated as stale and removed.
- **Updates work from non-ASCII paths.** The download and install paths were passed
  to the updater as display strings, so a folder such as `José` arrived mangled and
  the swap failed. Both paths now go across as native arguments, and a regression
  test asserts they reach the updater unchanged.

Verified locally on Windows x64 with two builds of this source (0.9.0 → 0.9.1):

1. a normal swap on a copy of the old build installs the new binary, launches it,
   removes the download and leaves no `Verse.previous.exe`;
2. starting with only `Verse.previous.exe` present, the updater restores and
   launches it, and the next update attempt then installs 0.9.1;
3. the same swap under `%TEMP%\verse-proof\José` (download `Verse-néw.exe`)
   installs, launches and cleans up.

## 0.4.1

- Updates install themselves: a copy of Verse replaces the PowerShell helper,
  waits for the app to close, swaps the exe and reopens the new build.
- The update banner shows download progress and then installing state.
- A failed update reopens the previous build; the download is staged beside the
  app before anything is replaced.
