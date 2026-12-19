# XP portfolio verification

Run `sh build.sh` or `BUILD_WINDOWS.bat` to check the Java generator and rebuild the site in `docs/`. The main branch publishes that directory through GitHub Actions.

The tests cover all nine QA records, templates, local links, asset integrity, desktop shortcuts, initial window state, the empty Recycle Bin, metadata and the main site address. See [the recorded build results](QA_RESULTS.txt).

## Browser checks for future changes

1. Open the homepage in a fresh browser. The dark desktop should show nine shortcuts and no open windows.
2. Open each section, close it, then open the Recycle Bin. It should show zero objects.
3. Use the clock to browse the calendar. Try the light theme and change it back.
4. Open the résumé and case studies directly. Search for ANTS and check the diagnostics entry.
5. Test in portrait and landscape. Desktop shortcuts should remain reachable, and open windows should fit above the taskbar.
