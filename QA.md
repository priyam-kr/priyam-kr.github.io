# XP portfolio verification

Run `sh build.sh` or `BUILD_WINDOWS.bat` to check the Java generator and rebuild the site in `docs/`. The main branch publishes that directory through GitHub Actions.

The tests cover all nine QA records, templates, local links, asset integrity, desktop shortcuts, initial window state, the empty Recycle Bin, metadata and the main site address. See [the recorded build results](QA_RESULTS.txt).

## Browser checks for future changes

1. Open the homepage in a fresh browser. The dark desktop should show nine shortcuts and no open windows.
2. Open each section, close it, then open the Recycle Bin. It should show zero objects.
3. Use the clock to browse the calendar. Try the light theme and change it back.
4. Open the résumé and case studies directly. Search for ANTS and check the diagnostics entry.
5. Test in portrait and landscape. Desktop shortcuts should remain reachable, and open windows should fit above the taskbar.
6. With motion enabled, watch the shortcuts appear in sequence, hover over an icon, and move the mouse across the desktop. Check that the check marks fade and a tap ripple finishes when you lift your finger.
7. Minimize to the taskbar, restore, maximize, and close. Repeat quickly. There should be no stuck or duplicate windows.
8. Select **Start → Pause motion**. Open a folder and switch themes. Check that the wallpaper, cursor trail, window effects and automatic Testing Lens rotation have stopped. Select **Start → Enable motion** to resume.

## Animation verification

A browser run covered 23 checks at each of 320×568, 393×672, 844×390 and 1280×720. All 92 passed, including the startup sequence, window transitions, rapid clicks, theme changes, calendar, motion toggle, pointer feedback and empty Recycle Bin. Phone dimensions and touch events were simulated in Chromium. Physical iPhone testing remains unverified.
