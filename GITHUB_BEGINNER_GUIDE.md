# GitHub for Priyam — learn through your portfolio

This guide starts from zero. You can manage normal portfolio updates in your browser; learning command-line Git can come later.

## 1. Your project has two different links

| Link | What you use it for |
| --- | --- |
| [github.com/priyam-kr/priyam-kr.github.io](https://github.com/priyam-kr/priyam-kr.github.io) | Open the project files, change content, review history, and check publishing. This is your **repository**. |
| [priyam-kr.github.io](https://priyam-kr.github.io/) | View the finished portfolio. This is the address to share with recruiters **after a successful deployment**. |

The first `priyam-kr` in the repository address is its owner: your GitHub organization. The second part, `priyam-kr.github.io`, is the repository name. This special naming pattern gives an organization its root website address. The hyphen matters: `priyam-kr.github.io` and `priyamkr.github.io` are different addresses. [GitHub Pages site types](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

Your personal account, `priyamkr91`, is the account you sign into. The organization, `priyam-kr`, is a workspace that owns this project. You manage it through your personal login; it does not require a separate organization password. [GitHub account types](https://docs.github.com/en/get-started/learning-about-github/types-of-github-accounts)

## 2. What Git and GitHub do

**Git** records changes to a project. It lets you compare versions and recover earlier work. Think about a QA test report: you may want to know which step changed, when it changed, and why. Git keeps that kind of history for project files.

**GitHub** hosts Git projects online and adds tools for collaboration, reviewing changes, tracking issues, and running automated tasks. You can use GitHub's website without first installing Git. [About Git](https://docs.github.com/en/get-started/using-git/about-git) · [What is GitHub?](https://docs.github.com/en/get-started/start-your-journey/what-is-github)

### The words you will see most often

| Word | Simple meaning | Portfolio example |
| --- | --- | --- |
| Repository / repo | Project files together with their recorded history. | Your Java portfolio project. |
| Commit | A saved change with a description. | “Improve database testing summary.” |
| Branch | A separate line of changes. | Try a new homepage on `homepage-update`. |
| `main` | The project's main branch. | Your publishing workflow uses this branch. |
| Pull request / PR | A proposal to bring one branch's changes into another. | Review the new homepage before publishing. |
| Merge | Combine the approved changes. | Bring `homepage-update` into `main`. |
| Clone | Make a Git copy on your computer. | Download the project with its history. |
| Push | Send local commits to GitHub. | Upload changes made on your computer. |
| Pull | Bring remote changes into your local branch. | Update your computer's older copy. |
| Actions | GitHub's automation system. | Compile Java, run checks, and publish. |
| Workflow | A named set of automated steps. | “Build Java portfolio and deploy.” |
| Deployment | Publish a built version to a hosting service. | Make the newest portfolio available online. |

The branch-and-review process is called **GitHub flow**. You can use it alone as well as with a team. [Hello World tutorial](https://docs.github.com/en/get-started/using-github/hello-world) · [Basic Git commands](https://docs.github.com/en/get-started/using-git/about-git)

## 3. How Java becomes your public website

Your Java program reads the portfolio content and templates, checks them, and generates the finished website files. GitHub Actions runs this build automatically. GitHub Pages then hosts the generated pages.

| Stage | What happens in this project |
| --- | --- |
| Edit | You change the source content in the repository. |
| Save | You create a commit, directly or through a merged PR. |
| Build and check | Actions compiles the Java generator and runs the project's tests. |
| Generate | Java produces the pages and assets in `docs/`. |
| Publish | The deployment workflow sends those freshly generated files to Pages. |
| View | Visitors open your portfolio address. |

GitHub Pages hosts static HTML, CSS, and JavaScript. It does not keep a Java web server running for each visitor. Java does its work during the build; the resulting site still supports themes, animations, filtering, and other browser interactions. [About GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 4. Know which files to edit

These paths belong to your portfolio's design, rather than being rules imposed by GitHub.

| File or folder | Purpose |
| --- | --- |
| `README.md` | Instructions and overview shown on the repository's front page. |
| `src/main/resources/content/profile.properties` | Your name, contact links, role, experience, and education. |
| `src/main/resources/content/cases/` | Individual QA case-study content. |
| `src/main/resources/content/pages.properties` | Shared page wording and headings. |
| `src/main/resources/templates/` | Page structure and reusable sections. |
| `src/main/resources/assets/` | Styles, animations, icons, and browser interactions. |
| `src/main/java/` | The Java code that builds and validates the website. |
| `src/test/java/` | Automated Java checks. |
| `.github/workflows/` | Instructions used by GitHub Actions. |
| `docs/` | Generated website output. |

**Change the source files under `src/` when updating the website.** The build recreates `docs/`, so direct edits there will be overwritten. Any committed copy of `docs/` is a convenience snapshot; the deployment workflow builds a fresh copy.

For example, a properties file uses `key=value` lines. In `role=QA Testing Engineer`, `role` is the field name and the text after `=` is its value. Keep the field names and list numbering intact when editing.

## 5. Your first safe practice: edit the README

Start with a small documentation change so you can learn the process without changing the portfolio layout.

1. Open your repository and select the **Code** tab.
2. Open `README.md`, then select its **pencil / Edit** button.
3. Add a useful sentence to the project description, or improve an existing sentence.
4. Select **Preview** and check your wording.
5. Select **Commit changes**.
6. Enter a meaningful message, such as `Clarify portfolio project description`.
7. Choose **Create a new branch** and name it `readme-practice`.
8. Select **Propose changes** or **Commit changes**, then open the proposed pull request.

GitHub's button wording can vary slightly by view. The important choices are the file, your change, a clear commit message, and a new branch. [Editing files in GitHub](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)

In the PR, open **Files changed**. Green lines are additions; red lines are removals. Check that you changed only what you intended. Once the automated checks pass, merge the PR into `main`. That is your first reviewed change. [GitHub's first PR exercise](https://docs.github.com/en/get-started/using-github/hello-world)

## 6. Updating your actual portfolio

Use the same process to edit `profile.properties` or a case-study file. For a wording update, change the value after the relevant `=` and describe the change in your commit message. For larger updates, keep using a branch and PR so you can review the complete change before merging.

After a commit reaches `main`, open **Actions**. Your Java build and publishing workflow should run automatically. Wait for the deployment job to succeed, then open the public portfolio and verify the change yourself. A commit being saved is different from the new site being published.

Check the finished page as a QA engineer: desktop and mobile layout, text, contact links, theme switching, and any interaction affected by your edit. Automated checks support that review; they do not prove every visual detail is correct.

## 7. What to do when a build fails

A red failure indicator means an automated step failed. It does not, by itself, mean your repository has been lost.

1. Open **Actions** in the repository.
2. Select the failed run associated with your latest change.
3. Open the failed job, then its failed step.
4. Read the first useful error message and note the file or check mentioned.
5. Correct the source file and commit the fix. If you need help, share the run link and the relevant error text.

Re-running an unchanged workflow is useful for a temporary service problem. A syntax error or missing required field usually needs a file correction first. GitHub provides the individual job and step logs for diagnosis. [Using workflow run logs](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs)

For publishing settings, the intended selection for this project is **Settings → Pages → Build and deployment → Source → GitHub Actions**. The supplied workflow handles the Java build. [Configure a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 8. Undoing a change

For a small wording mistake, make another edit that restores the correct wording and commit it. History will show both the mistake and the correction.

For a merged PR that needs to be undone, GitHub offers **Revert**, which creates a new PR reversing that merge. Review and merge that corrective PR, then check the next deployment. Some cases require resolving conflicts or reverting individual commits. Deleting the entire repository removes the project itself and is not the normal way to undo a change. [Reverting a pull request](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/reverting-a-pull-request)

## 9. Keeping this setup free

GitHub Pages is available with GitHub Free for a public personal or organization repository. Standard GitHub-hosted Actions runners are free for public repositories; this project uses a standard Ubuntu runner. There is no need to buy a domain or use a paid runner for this portfolio. Paid products and larger runners are separate choices. [Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages) · [Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage)

Free hosting still has service limits. GitHub lists a 1 GB maximum published site size and a soft 100 GB monthly bandwidth limit. A small portfolio fits this kind of static hosting well. Keep large recordings and unrelated archives out of the website repository. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

Your repository and site are public. Publish only the professional content you intend to share. Your personal portfolio does not need private employer documents or internal environment details.

## 10. A simple learning order

1. Learn to open files, read the README, and check Actions.
2. Make one README change using a branch and PR.
3. Update one portfolio sentence and verify the published result.
4. Learn to compare commits and undo a small change.
5. Later, learn GitHub Desktop or command-line Git for working on your own computer.

You already know the QA part: make a controlled change, inspect what changed, verify the result, and keep evidence. GitHub gives that process a recorded history and a repeatable publishing workflow.

---

Prepared for Priyam Kumar. GitHub documentation checked on 12 December 2026. This guide explains the intended project workflow; the Actions run and Pages settings show its current deployment status.
