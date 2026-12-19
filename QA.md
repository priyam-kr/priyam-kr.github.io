# XP portfolio verification

Run `sh build.sh` or `BUILD_WINDOWS.bat` to check the Java generator and rebuild the site in `docs/`. The main branch publishes that directory through GitHub Actions.

The tests cover all nine QA records, templates, local links, asset integrity, desktop shortcuts, initial window state, the empty Recycle Bin, metadata and the main site address. See [the recorded build results](QA_RESULTS.txt).

## Browser checks for future changes

1. Open the homepage in a fresh browser. The dark desktop should show nine shortcuts and no open windows.
2. Open each section, close it, then open the Recycle Bin. It should show zero objects.
3. Use the clock to browse the calendar. Try the light theme and change it back.
4. Open the résumé and case studies directly. Search for ANTS and check the diagnostics entry.
5. Test in portrait and landscape. Desktop shortcuts should remain reachable, and open windows should fit above the taskbar.
6. With motion enabled, watch the shortcuts appear in sequence, hover over an icon, and move the mouse across the desktop. Check that the marks fade, the highlight tracks the pointer and the ripple fades after tapping. Hover over the résumé and email actions to see their different icon movements.
7. Minimize to the taskbar, restore, maximize, and close. Repeat quickly. There should be no stuck or duplicate windows.
8. Select **Start → Pause motion**. Open a folder and switch themes. Check that the wallpaper, cursor trail, window effects and automatic Testing Lens rotation have stopped. Select **Start → Enable motion** to resume.
9. Open My Portfolio, QA Expertise and a case study. Expect two tabs in one maximized Explorer window and one taskbar button. Use Back and Forward within QA Expertise. Choose My Résumé from + and confirm that the third tab appears beside the active tab. Check that reopening an existing folder does not duplicate it.
10. Switch tabs while a search is active and while reading a long example. Check that both the filter and the reading position survive switching. Closing and reopening a tab should reset its view.
11. Check the active tab, a background tab, and the last tab with the individual × buttons. Use the red × to close the whole Explorer window.
12. Check the featured examples, email address and one-page résumé link on the desktop.

## Explorer and résumé verification

All 141 browser checks passed at 320×568, 393×672, 844×390 and 1280×720 in Chromium. Checks covered the initial desktop, maximized windows, the folder picker, related examples, independent histories, search and scroll position, closing and reopening Explorer, the empty bin and the résumé layout. Phone dimensions were simulated. A physical iPhone was not used.

The one-page PDF was rendered for visual review. The public résumé text and links were compared with the four generated pages. Email, LinkedIn and the current portfolio address are linked. Both download buttons use the same PDF.

## Interaction animation checks

The animation run passed 104 checks across the same four simulated layouts. It covered shortcut launch position, opening and closing, content entrances, tab movement, history, the folder pane, rapid close and reopen, minimizing, restoring, the Start menu, theme switching and pausing and resuming motion. All 141 navigation checks passed again. Mouse checks in the desktop preview covered shortcut highlights, a résumé button, a featured example and an expertise card.

## Mobile Folders view

Open My Portfolio, then choose View → Toggle folders. On a narrow screen, Folders should cover the entire reading area from the first frame. The tab strip and taskbar stay visible. Try Done, Back, Escape, the Folders toolbar button and View → Toggle folders a second time. Each should return to the same page without changing the reading position. On a wide screen, check that the sidebar and document remain side by side.

All 101 Folders checks passed in Chromium at 320×568, 354×644, 393×672, 698×760, 699×695, 844×390 and 1280×720. The checks included switching between narrow and wide layouts. The 141 navigation checks, 104 animation checks and 122 Java checks also passed. The mobile layouts were simulated. The Instagram browser on iOS was not tested directly.
