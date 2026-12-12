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

The public deployment is pending in this initial publication record. See the Actions run for the deployment result.
