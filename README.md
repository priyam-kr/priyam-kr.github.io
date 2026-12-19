# Priyam Kumar · QA portfolio

An interactive Windows XP–style QA portfolio built with a dependency-free Java 17 site generator. The website presents practical experience across software testing, database integrity, live media, diagnostics and release validation.

- **Website:** https://priyam-kr.github.io/
- **Repository:** https://github.com/priyam-kr/priyam-kr.github.io
- **Beginner guide:** [Learn GitHub using this project](GITHUB_BEGINNER_GUIDE.md)

Java reads the profile and expertise records, validates them, and generates the pages. GitHub Actions runs that build and GitHub Pages publishes its output. Visitors receive HTML, CSS and JavaScript; they do not need Java installed. No running Java server or paid hosting plan is needed.

## What the portfolio includes

- Nine QA practice areas, including Automation & Scripting (AutoIt v3, Batch scripting and PowerShell) and Windows diagnostics (ProcDump, WinDbg, UMDH, GFlags and ANTS Memory Profiler), supporting case studies and a printable résumé.
- A dark desktop with nine shortcuts, a working Start menu, a clock and a calendar. Explorer opens maximized. Related examples stay in their folder tab. Other folders open beside the active tab. Each tab keeps its own Back and Forward history. The + button opens a folder picker. The red close button returns to the desktop. The Recycle Bin stays empty.
- Three featured cases on the desktop, a direct email link and a [one-page PDF résumé](docs/assets/Priyam-Kumar-QA-Resume.pdf).
- A light theme, a QA cursor and a layout that fits the available space on phones. Explorer grows from the selected shortcut. Hover over icons and buttons for highlights or use the keyboard to see focus feedback. Choose **Start → Pause motion** or **Enable motion** to change the setting. The site respects the device’s reduced motion preference until you make a choice.
- Direct links to the [résumé](https://priyam-kr.github.io/profile.html) and [QA expertise](https://priyam-kr.github.io/case-studies.html).
- An animated Testing Lens that cycles through data, live media and diagnostics approximately every five seconds.
- Search and category filtering to find relevant experience quickly.
- Separate page titles, descriptions, canonical URLs, a sitemap and crawler instructions.
- Automated build checks for required content, escaped text, internal links, duplicate IDs and excluded portfolio topics.

## Editing your website on GitHub

1. Open a source file in the repository and click the pencil icon.
2. Edit the relevant value while keeping the property name to the left of `=` unchanged.
3. Choose **Commit changes**, write a short description, and commit to `main` for a small, reviewed correction. Use a branch and pull request when you want to review larger changes before publishing.
4. Open **Actions**. The main-branch deployment workflow compiles Java, runs the checks, generates a fresh site, and publishes it.
5. When the workflow succeeds, open the website and refresh it.

There is no need to regenerate `docs/` on your own computer for an online source edit. Every deployment generates new pages from `src/`. The committed `docs/` folder is a convenient snapshot; manually changing that folder does not change the source and will be overwritten during the next build.

| What to change | Source file or folder |
| --- | --- |
| Name, email, LinkedIn, role, experience and website address | `src/main/resources/content/profile.properties` |
| QA experience, tools and supporting examples | `src/main/resources/content/cases/` |
| Résumé tab | `src/main/resources/templates/profile.html` |
| Downloadable résumé (update separately when experience changes) | `src/main/resources/assets/Priyam-Kumar-QA-Resume.pdf` |
| Page titles and search descriptions | `src/main/resources/content/pages.properties` |
| Page layout and reusable sections | `src/main/resources/templates/` |
| Colors, spacing and browser interactions | `src/main/resources/assets/` |
| Java generation and validation | `src/main/java/` |
| Automated checks | `src/test/java/` |
| Publication steps | `.github/workflows/pages.yml` |

All content files are UTF-8. The `.properties` files are ordinary text files: keep one value on each line. If adding a numbered list item, also update its `.count` value. Use the existing entries as examples. All values placed into HTML or JSON are escaped by the generator.

## Build on your own computer

A free JDK 17 or newer is enough. Maven is optional.

**Windows:** double-click `BUILD_WINDOWS.bat` from the extracted project folder, or run it in a terminal.

**Linux/macOS:**

```sh
sh build.sh
```

**Maven, when installed:**

```sh
mvn clean package
```

The build compiles the source, runs the Java checks, and generates four pages, the browser assets, `sitemap.xml`, `robots.txt` and `.nojekyll` into `docs/`. Open `docs/index.html` to review the generated website. For a local HTTP preview with a full JDK 18 or newer, run `jwebserver -p 8080 -d docs` and open `http://localhost:8080/`.

The Linux/macOS build script uses `javac --release 17` when available. Its fallback supports compact runtimes with the compiler module but no `javac` launcher; that fallback checks Java 17 source and bytecode compatibility. GitHub Actions always uses the complete JDK 17 to verify API compatibility as well. A runtime without the compiler module cannot build the site; install a complete JDK in that case.

## GitHub Pages setup

The repository is public and is named `priyam-kr.github.io` under the `priyam-kr` organization. In **Settings → Pages**, the publishing source must be **GitHub Actions**. The workflow in `.github/workflows/pages.yml` deploys only when `main` changes or when manually started.

The separate verification workflow checks pull requests before they are merged. Neither workflow needs a personal access token stored in the project. GitHub supplies its scoped workflow token and Pages deployment identity automatically.

If a deployment fails, open **Actions**, select the failed run, and open the failed step. The error message identifies whether the problem is content validation, compilation or Pages configuration. Make a corrective commit instead of deleting the repository.

GitHub documentation: [About Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages) · [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow).

## Verification notes

See [QA.md](QA.md) for the checks performed for this edition and any remaining verification limits. `QA_RESULTS.txt` contains the captured Java build results. Do not interpret a prepared workflow as proof of successful public deployment; confirm the run in the repository's Actions tab.
