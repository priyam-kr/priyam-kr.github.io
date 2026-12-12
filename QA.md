# Portfolio verification

## Automated verification completed

- **41 Java checks passed** for the integrated enhanced edition, generating four HTML pages, six assets, a sitemap and crawler instructions.
- Checks cover the eight expertise records and generated views, profile editing and escaping, the requested organization address, page-specific canonical URLs, sitemap contents, deterministic output, local links and fragment targets.
- Negative checks confirm that a broken local link, duplicate ID or excluded portfolio topic stops the build.
- Dark-theme and motion defaults, the single-line PostgreSQL label and five-second animated Testing Lens contract are retained in generated output.
- Both JavaScript files passed Node syntax checks during frontend implementation. Live interaction behavior is checked separately in the browser.

See `QA_RESULTS.txt` for captured results.

## Build environment and publishing

The local environment has a compact Java 21 runtime with its compiler module but without the `javac` launcher or `ct.sym`. The local build therefore used `-source 17 -target 17`; this verifies source and bytecode compatibility but does not independently guarantee Java 17 API compatibility.

The deployment workflow uses a complete Temurin JDK 17 and `javac --release 17`. It rebuilds the website from source and runs all checks before publishing. Pull requests run the same checks. Editing source through GitHub does not require manually rebuilding or committing `docs/`.

The Windows batch launcher and Maven configuration have not been executed in this Linux environment.

## Browser and deployment verification

Desktop Chromium checks passed for the generated enhanced pages on 12 December 2026:

- Fresh load selected the dark theme and running motion.
- Pointer movement displayed the custom QA cursor and hid the native cursor; Pause restored the native pointer.
- The Testing Lens was observed cycling Data → Live media → Diagnostics → Data at roughly five-second intervals, with one accessible visible panel after each transition.
- Light/dark switching, search for PostgreSQL, no-match recovery, and reset to all eight areas worked.
- The database case dialog opened, offered the correct full-page link, and closed with Escape while returning focus to its opener.

Responsive viewport checks passed at 320, 390 and 768 px using same-origin browser frames. No horizontal overflow was found; the phone menu and theme controls worked; the PostgreSQL label stayed on one line; and skill search returned the expected database area. A missing mobile heading line break was fixed and rechecked. These are viewport simulations, not physical-device tests.

## Public release

Published on **12 December 2026** at **https://priyam-kr.github.io/**.

[GitHub Actions run 48955189854](https://github.com/priyam-kr/priyam-kr.github.io/actions/runs/48955189854) completed successfully. The hosted build used Temurin **Java 17.0.21**, passed all **41 Java checks**, generated the website from source, and deployed it to GitHub Pages.

Live Chrome verification confirmed the enhanced homepage (`java-2.0`), dark theme and running motion, light/dark switching, the visible animated QA cursor with the native cursor hidden, native-pointer restoration when motion is paused, PostgreSQL search returning the database area, the expertise dialog, the full case-study page with eight areas, and the recruiter brief. The public site is accessible at the organization address above.

All **62 repository files** were checked against the prepared project. The browser editor added a final newline to some text files; no source content was otherwise changed. The previously published personal-account repository was not edited.

## Java 2.1: Automation & Scripting update

Added the ninth expertise record for AutoIt v3, Batch scripting and PowerShell. The new content presents broad script-development and script-assisted testing experience without naming particular internal scripts or products. The homepage, case-study page and recruiter brief include the three skills. All 47 checks passed in a local build using JDK 21 with `javac --release 17`. Local Chromium navigation was blocked by the environment; the Java regression checks verify generation and content coverage, not live browser behavior. The existing search, theme and animation assets are unchanged. Public deployment completed successfully in [run 48985063489](https://github.com/priyam-kr/priyam-kr.github.io/actions/runs/48985063489), which confirmed all 47 Java checks.

## Java 2.2: Balanced expertise layout and UMDH diagnostics

The nine expertise areas are retained. UMDH and GFlags heap-snapshot comparison, long-run allocation-delta analysis and suspected memory leak reporting are documented alongside ProcDump and WinDbg within Windows diagnostics. The existing Automation & Scripting area is unchanged.

Local JDK 21 with `javac --release 17`: **55 checks passed**. Chromium tests of the generated page with local assets inlined confirmed three columns at 1160, 1440 and 1920 px; two columns with a full-width final card at 768 and 1024 px; one column at 320, 390 and 720 px. UMDH search, reset, diagnostics filtering and the diagnostic detail dialog passed. The local dark-mode grid was visually inspected. These checks are simulated viewports, not physical-device tests or live deployment verification. The existing theme, cursor, rotation and interaction scripts were not modified.

## Expertise ordering update

The nine expertise areas now begin with database QA, Automation & Scripting, and Windows diagnostics. The remaining areas retain their relative order. The homepage, detailed case-study index and recruiter brief share the same source ordering. Regression checks cover the prioritized automation placement; hosted verification runs with the main-branch deployment. Styling, animation assets and case content are unchanged.

## ANTS Memory Profiler update

Added ANTS Memory Profiler to the existing Windows diagnostics expertise, describing managed .NET memory profiling as complementary to UMDH heap-delta analysis and ProcDump crash capture. The homepage, detail view, technical toolkit, recruiter brief, and search content include the tool. No new expertise area, layout change, or unverified profiling outcome is claimed. Automated checks verify the tool's presence and the distinction between managed profiling and UMDH heap analysis. The deployment workflow provides hosted verification.
