---
title: "Git and GitHub"
slug: git-github
track: 01-foundations
profile: tool
status: draft
versions:
  - "Git 2.56.1"
  - "GitHub (github.com, features as documented in December 2026)"
last_verified: 2026-12-10
reading_time_minutes: 40
level: beginner-to-intermediate
tags: [git, github, version-control, collaboration, pull-requests, github-actions]
related:
  - slug: linux-1
    relation: used-with
---

# Git and GitHub

> [!NOTE]
> **Reading time:** about 40 minutes. **Prerequisites:** the ability to open a terminal and run commands. No prior knowledge of version control is assumed.

## Currency

| Component | Version covered | Official release information |
| --- | --- | --- |
| Git | 2.56.1 (released 2026-10-26) | [git-scm.com](https://git-scm.com/) |
| GitHub | Features as documented in December 2026 | [GitHub Docs](https://docs.github.com/en) |
| GitHub Actions used in examples | `actions/checkout` v6 | [actions/checkout](https://github.com/actions/checkout) |

Last verified: 2026-12-10.

Git follows a time-based release cycle of roughly one feature release every three months, so a document of this kind is current for a limited period. Commands described here are long established and change rarely; options introduced in recent releases are marked with the release that introduced them.

> [!WARNING]
> **Version note.** The Git project documents breaking changes planned for Git 3.0, for which no release date has been announced. Among them: the default hash function for new repositories changes from SHA-1 to SHA-256, the default reference storage format changes from "files" to "reftable", and the default branch name for new repositories becomes `main`. Until then, behavior is as described in this document.

## Introduction

### Learning objectives

After reading this document, the reader will be able to:

1. Explain what version control is and how Git models history.
2. Use the core Git commands for committing, branching, merging, rebasing, and undoing changes.
3. Collaborate through remotes, and recover from common mistakes.
4. Use GitHub pull requests, reviews, rulesets, and GitHub Actions in a team workflow.
5. Choose a branching strategy and a merge method with an understanding of the trade-offs.

### What version control is

A **version control system** (VCS) records changes to a set of files over time so that earlier states can be inspected, compared, and restored, and so that several people can work on the same files without overwriting one another. Without such a system, developers resort to copying folders with names such as `project-final-v2`, which preserves no explanation of what changed, no authorship, and no way to combine parallel work.

Early systems, such as CVS and Subversion, are **centralized**: a single server holds the history, and clients hold only a working copy. **Git**, created in 2005 by Linus Torvalds for the development of the Linux kernel, is **distributed**: every clone contains the complete history. Consequently, most operations are local and fast, work continues without a network connection, and every clone is a full backup.

### Git and GitHub are different things

Git is the open-source command-line tool that manages history on a computer. **GitHub** is a commercial web platform that hosts Git repositories and adds collaboration features: pull requests, code review, issue tracking, automation (GitHub Actions), and access control. Comparable hosting platforms include GitLab and Bitbucket. A repository can be used with Git alone, and the same repository can be moved between hosting platforms.

### Installing and verifying

Git is available through the package manager of every major platform (for example `apt install git` on Debian-based Linux, `brew install git` on macOS, and the Git for Windows installer). Verify the installation with:

```bash
git --version
```

## Concept map

```mermaid
flowchart LR
  WT["Working tree"] -- "git add" --> IDX["Index (staging area)"]
  IDX -- "git commit" --> REPO["Local repository"]
  REPO -- "git push" --> REMOTE["Remote repository (GitHub)"]
  REMOTE -- "git fetch" --> REPO
  REPO -- "git switch / restore" --> WT
  REPO --- BR["Branches and tags (references to commits)"]
  REMOTE --- PR["Pull requests, reviews, Actions"]
```

## Core concepts

### The object model

Git stores history as a collection of immutable **objects**, each identified by a cryptographic hash of its content (SHA-1 by default; SHA-256 is available for new repositories). Four object types exist:

| Object | Content |
| --- | --- |
| Blob | The contents of one file, without its name. |
| Tree | A directory listing: names, modes, and the blobs or sub-trees they refer to. |
| Commit | A pointer to one tree (a complete snapshot), the identifiers of its parent commit or commits, author, committer, timestamp, and message. |
| Annotated tag | A named, signed or unsigned pointer to a commit, with a message. |

Two consequences follow. First, Git records **snapshots**, not differences; differences are computed when requested. Second, because each commit contains the identifier of its parents, and each identifier depends on content, history cannot be altered without producing different identifiers. The commits form a **directed acyclic graph** (DAG), in which merges are commits with two parents.

### The three areas

Git distinguishes three places in which a file can exist, and most confusion among beginners arises from not distinguishing them.

| Area | Also called | Meaning |
| --- | --- | --- |
| Working tree | Working directory | The files as they appear on disk and are edited. |
| Index | Staging area | The proposed content of the next commit. |
| Repository | Object database | The committed history stored in the `.git` directory. |

The index allows a commit to contain a selected subset of the changes in the working tree. The commands that move content between the areas are summarized below.

| Command | Effect |
| --- | --- |
| `git add <path>` | Copies the working-tree version of a file into the index. |
| `git commit` | Creates a commit from the index. |
| `git restore --staged <path>` | Restores the index version from the last commit (unstages). |
| `git restore <path>` | Restores the working-tree file from the index (discards edits). |
| `git diff` | Shows working tree versus index. |
| `git diff --staged` | Shows index versus the last commit. |

### References: branches, HEAD, and tags

A **reference** is a name that points to a commit. A **branch** is a movable reference: when a commit is created on the current branch, the branch reference advances to the new commit. A branch is therefore only a small file that contains a commit identifier, which is why branching in Git is inexpensive and encouraged. A **tag** is a reference that does not move and marks a point in history, typically a release.

**HEAD** is the reference that identifies the commit currently checked out. Usually HEAD points to a branch name; when it points directly to a commit, the repository is in a **detached HEAD** state. Commits made in that state belong to no branch and become unreachable once the user switches away, although they remain recoverable for a period (see "Undoing changes").

Commits can be referred to by their full or abbreviated hash, by reference name, or by relative notation:

| Notation | Meaning |
| --- | --- |
| `HEAD~1` or `HEAD^` | The first parent of HEAD. |
| `HEAD~3` | Three commits back along first parents. |
| `main..feature` | Commits reachable from `feature` but not from `main`. |
| `main...feature` | Commits reachable from exactly one of the two (symmetric difference). |

### The everyday workflow

The basic cycle consists of inspecting, staging, and committing:

```bash
git status                # what changed, what is staged
git diff                  # unstaged changes
git add path/to/file      # stage a file
git add -p                # stage selected hunks interactively
git commit -m "Message"   # record the staged snapshot
git log --oneline --graph # compact history
```

Staging selected hunks with `git add -p` is the principal tool for producing **atomic commits**, each of which expresses one logical change. Atomic commits make review easier, allow a faulty change to be reverted in isolation, and make `git bisect` effective.

A commit message has a conventional shape: a subject line of about 50 characters in the imperative mood ("Add validation for empty input"), a blank line, and an optional body, wrapped at about 72 characters, that explains **why** the change was made. The code shows what changed; only the message can record the reason.

### Branches and merging

Work proceeds on a branch so that unfinished changes do not affect the stable line of development.

```bash
git switch -c feature/search   # create and switch to a branch
git switch main                # switch back
git branch                     # list branches
git branch -d feature/search   # delete a merged branch
```

**Merging** integrates the history of one branch into another. Two outcomes are possible:

- A **fast-forward** occurs when the target branch has not advanced since the source branch was created; Git simply moves the target reference forward, and no new commit is created.
- A **merge commit** is created when both branches have new commits. The merge commit has two parents and joins the lines of history. The option `--no-ff` forces a merge commit even when a fast-forward is possible, which preserves the fact that a group of commits belonged together.

A **merge conflict** arises when both branches changed the same lines, or when one changed a file that the other deleted. Git then stops, marks the affected files, and asks for a decision. Conflicted files contain markers:

```text
<<<<<<< HEAD
the version on the current branch
=======
the version on the branch being merged
>>>>>>> feature/search
```

Resolution consists of editing the file to the intended final content, removing the markers, staging the file, and completing the merge with `git commit`. The command `git merge --abort` returns the repository to its state before the merge. Setting `merge.conflictStyle` to `zdiff3` (available since Git 2.35) additionally shows the common ancestor version within the markers, which often makes the correct resolution evident.

### Rebase and history rewriting

**Rebasing** replays the commits of one branch on top of another base, producing new commits with new identifiers and a linear history:

```bash
git switch feature/search
git rebase main
```

The result resembles a case in which the work had been started from the latest `main`. An **interactive rebase** (`git rebase -i`) additionally allows commits to be reordered, combined (`squash`, `fixup`), reworded, or removed, which is the standard way to tidy a series of commits before review. A commit created with `git commit --fixup <hash>` can be folded into its target automatically with `git rebase -i --autosquash`.

Because rebasing creates new commits, it **rewrites history**. The governing rule follows from this:

> [!IMPORTANT]
> Rewrite only history that has not been shared. Rebasing or amending commits that others have already pulled forces them to reconcile two divergent versions of the same work.

When a rewritten branch of one's own must be pushed again, `git push --force-with-lease` is preferable to `--force`, because it refuses to overwrite remote commits that the user has not yet seen.

### Undoing changes

The correct command depends on what is to be undone and whether the change has been shared.

| Situation | Command | Notes |
| --- | --- | --- |
| Discard unstaged edits to a file | `git restore <path>` | The edits are lost; they were never recorded. |
| Unstage a file | `git restore --staged <path>` | The edits remain in the working tree. |
| Change the last commit (message or content) | `git commit --amend` | Rewrites the commit; use only before sharing. |
| Undo a commit by adding an opposite commit | `git revert <hash>` | Safe for shared history. A merge commit requires `-m 1` to select the mainline parent. |
| Move the branch to an earlier commit, keeping changes staged | `git reset --soft <hash>` | HEAD moves; index and working tree are unchanged. |
| Move the branch and unstage changes | `git reset --mixed <hash>` | The default mode; working tree unchanged. |
| Move the branch and discard all changes | `git reset --hard <hash>` | Destroys uncommitted work. |

The **reflog** records every position of HEAD and of each branch tip in the local repository. It is the principal recovery tool: after a mistaken `reset --hard`, a deleted branch, or a botched rebase, the earlier commit can usually be found with `git reflog` and restored with `git switch -c recovered <hash>` or `git reset --hard <hash>`. By default, reflog entries are retained for 90 days when reachable and 30 days when unreachable, after which garbage collection may remove the underlying commits. The reflog is local; it is not transferred by pushing or cloning.

### Remotes

A **remote** is a named reference to another copy of the repository, usually on a server. The default remote created by `git clone` is named `origin`.

```bash
git clone https://github.com/<owner>/<repository>.git
git remote -v                      # list remotes
git fetch origin                   # download new commits; change nothing local
git pull --ff-only                 # fetch, then fast-forward the current branch
git push -u origin feature/search  # publish a branch and set its upstream
```

Fetching updates **remote-tracking branches** such as `origin/main`, which record where the remote branches were at the last fetch. Fetching is always safe because it does not alter local branches or the working tree. `git pull` is a fetch followed by an integration step; when the local and remote branches have both advanced, Git requires an explicit choice of merge, rebase, or fast-forward only, supplied by a flag or by the `pull.rebase` and `pull.ff` settings. Using `git fetch` followed by an explicit `merge` or `rebase` makes the integration deliberate.

An **upstream** is the remote branch that a local branch tracks. It allows `git push` and `git pull` to be used without arguments and makes `git status` report whether the branch is ahead or behind.

### Inspecting history

| Question | Command |
| --- | --- |
| What happened recently? | `git log --oneline --graph --decorate -20` |
| What did one commit change? | `git show <hash>` |
| Who last changed each line of a file? | `git blame <path>` |
| When did a string appear or disappear? | `git log -S "text"` (pickaxe) or `git log -G "regex"` |
| What differs between two branches? | `git diff main...feature` |
| Which commit introduced a defect? | `git bisect` |

`git bisect` performs a binary search through history. The user marks one commit as good and one as bad, and Git repeatedly checks out the midpoint until it isolates the first bad commit. With `git bisect run <script>`, a script that exits with status 0 for good and non-zero for bad automates the search; for a history of 1,000 commits, about ten steps suffice.

### Stashing, cherry-picking, and tags

- **Stash.** `git stash push -m "description"` stores uncommitted changes and restores a clean working tree; `git stash pop` reapplies the most recent stash. Stashes are local and temporary.
- **Cherry-pick.** `git cherry-pick <hash>` applies the change introduced by one commit onto the current branch as a new commit. It is appropriate for back-porting a fix to a release branch; frequent use signals a branching problem.
- **Tags.** `git tag -a v1.2.0 -m "Release 1.2.0"` creates an annotated tag, which should be preferred for releases because it records the tagger, date, and message. Tags are not pushed by default; `git push origin v1.2.0` or `git push --tags` publishes them. Releases on GitHub are built on tags.

### Configuration, ignoring files, and line endings

Git reads configuration from four levels, with the more specific overriding the more general: system, global (the user's `~/.gitconfig`), local (`.git/config` in the repository), and worktree. A recommended starting configuration is:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
git config --global pull.ff only
git config --global push.autoSetupRemote true    # Git 2.37 or later
git config --global fetch.prune true
git config --global rerere.enabled true          # remember conflict resolutions
git config --global merge.conflictStyle zdiff3   # Git 2.35 or later
```

A **`.gitignore`** file lists patterns of files that Git should not track, such as build output, dependency directories, local configuration, and secrets. It must be created before the first commit of such files, because it does not affect files that are already tracked; a tracked file is removed from the index, but kept on disk, with `git rm --cached <path>`. Patterns support wildcards (`*.log`), directory markers (`build/`), and negation (`!keep.log`). Machine-specific patterns belong in a global ignore file (`core.excludesFile`) rather than in the repository.

Different operating systems end lines differently (LF on Linux and macOS, CRLF on Windows). A `.gitattributes` file containing `* text=auto` instructs Git to normalize line endings and prevents spurious whole-file differences in mixed-platform teams.

### Authentication and signing

GitHub no longer accepts account passwords for Git operations over HTTPS. Two mechanisms are in common use:

- **SSH keys.** Generate a key pair with `ssh-keygen -t ed25519`, add the public key to the GitHub account, and use SSH remote URLs (`git@github.com:<owner>/<repository>.git`).
- **HTTPS with a credential helper.** Git credential managers store a token or an OAuth credential. Personal access tokens should be fine-grained, limited to the required repositories and permissions, and set to expire.

Commits can be **signed** to prove authorship. Git supports GPG, S/MIME, and, since Git 2.34, SSH keys (`gpg.format ssh`). GitHub marks verified commits and can require signed commits through a ruleset.

## GitHub

### Repositories, forks, and pull requests

A GitHub **repository** holds the Git history together with issues, pull requests, settings, and automation. A **fork** is a personal copy of another repository on GitHub, used to propose changes to a project to which the contributor lacks write access. A **pull request** (PR) is a proposal to merge one branch into another, together with a conversation: the diff, comments on individual lines, reviews, and the results of automated checks.

A well-formed pull request is small enough to be reviewed carefully, has a title that states the change, and has a description that states the motivation, the approach, and how it was tested. Draft pull requests signal work in progress. Linking an issue with a keyword such as `Fixes #123` closes the issue when the pull request is merged.

### Merge methods

When a pull request is accepted, GitHub offers three ways to integrate it. A repository can enable any subset of them.

| Method | Result on the target branch | Typical use |
| --- | --- | --- |
| Merge commit | All commits preserved, plus a merge commit. | Preserving the full branch history. |
| Squash and merge | All commits combined into one new commit. | Short-lived branches with noisy intermediate commits; one commit per change. |
| Rebase and merge | Commits replayed individually onto the target; no merge commit. | A linear history that preserves individual commits. |

### Protecting important branches

**Rulesets** (and the older branch protection rules) let repository administrators enforce policy on branches and tags: require a pull request before merging, require a number of approving reviews, require status checks to pass, require signed commits, require a linear history, and block force pushes and deletions. A file named **`CODEOWNERS`** assigns reviewers automatically by path. Together, these mechanisms turn conventions into enforced rules, which is the foundation of safe collaboration on a shared branch.

### Automation with GitHub Actions

**GitHub Actions** runs workflows defined in YAML files under `.github/workflows/`. A workflow is triggered by events (a push, a pull request, a schedule, or a manual dispatch) and consists of jobs, each of which runs a sequence of steps on a runner. A minimal workflow that checks out the repository on every pull request is:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: echo "Run tests here"
```

Three practices improve security. Declare the minimum `permissions` for the workflow token. Reference third-party actions by a specific version or, for the highest assurance, by full commit hash. Never print secrets, and store credentials in repository or environment **secrets** rather than in files. Continuous integration and delivery are treated in depth in the CI/CD document of this handbook.

### Other platform features

| Feature | Purpose |
| --- | --- |
| Issues and Projects | Tracking tasks and planning work. |
| Releases | Publishing named versions with notes and downloadable assets, built on tags. |
| Dependabot | Opening pull requests to update dependencies and vulnerable packages. |
| Secret scanning and push protection | Detecting credentials in commits and blocking pushes that contain them. |
| Code scanning | Static analysis for vulnerabilities, for example with CodeQL. |
| GitHub Pages | Hosting static sites from a repository. |
| Codespaces | Cloud-hosted development environments. |
| GitHub CLI (`gh`) | Creating pull requests, issues, and releases from the terminal. |

The availability of some security features depends on repository visibility and on the account plan; the GitHub documentation states the current conditions.

### Collaboration workflows

| Workflow | Description | Suited to |
| --- | --- | --- |
| GitHub flow | A protected `main` that is always deployable; short-lived feature branches; review by pull request; merge; deploy. | Most teams and web services. |
| Trunk-based development | Very short-lived branches or direct commits to `main`, with feature flags and strong automation. | Mature teams with fast, reliable pipelines. |
| Fork and pull request | Contributors work in personal forks and propose changes to an upstream repository. | Open-source projects and external contributors. |
| Gitflow | Long-lived `develop` and release branches in addition to `main`. | Products with scheduled, versioned releases that must support several versions. |

The trend in current practice favors the first two because long-lived branches accumulate divergence and make integration progressively harder.

### Large repositories and files

Git handles text well and large binary files poorly, because every version of a binary file is stored in full. GitHub blocks files larger than 100 MB. **Git LFS** stores large files outside the repository and keeps lightweight pointers in history. For very large repositories, a **shallow clone** (`--depth 1`) downloads only recent history, a **partial clone** (`--filter=blob:none`) downloads file contents on demand, and **sparse checkout** materializes only selected directories.

## When to use and when not to use

Git is appropriate for almost all source code and for most text-based work, including documentation, configuration, and infrastructure definitions. It is less suitable for large binary assets that change often (design files, video, game assets), for which Git LFS, or a system built for large binaries, is more appropriate.

| Need | Option | Consideration |
| --- | --- | --- |
| Distributed history, branching, offline work | Git | The dominant standard; the largest ecosystem of tools and hosting. |
| Very large monorepos with strict per-path permissions | Perforce Helix Core, or Git with partial clone and sparse checkout | Git requires additional tooling at very large scale. |
| Simple centralized workflow with locking of binary files | Subversion | Largely replaced by Git, but still in use. |
| Hosting with built-in CI, registry, and issue tracking | GitHub, GitLab, Bitbucket, Azure DevOps | Choose by existing organizational tooling and licensing. |
| Self-hosted hosting | GitLab (self-managed), Gitea, Forgejo | Greater control, with operational responsibility. |

## Hello World+

The Hello World+ exercise performs the complete everyday workflow once and then repeats the collaborative part on GitHub. It consists of two parts, both located in [`examples/git-github/`](../../examples/git-github/README.md):

- **Part A (local).** A script, `hello-git.sh`, creates a temporary repository and runs eleven scenarios: first commit, the three areas, branch and merge, conflict resolution, rebase, stash, undoing changes, recovery with the reflog, bisect, tagging, and working with a remote. It uses a local bare repository in place of GitHub, requires no account, and leaves the user's configuration untouched.
- **Part B (GitHub).** Seven manual steps: create a repository, push, open a pull request, add the workflow file `ci.yml`, create a ruleset for `main`, merge, and synchronize the local copy.

Run Part A first:

```bash
cd examples/git-github
bash hello-git.sh
```

The expected result is a transcript of every command followed by the line "Tour complete." Reading the transcript together with the corresponding sections above is the intended way to learn the commands. The expected result of Part B is a merged pull request with one passing check and a protected `main` branch.

## Quick reference

### Commands by task

| Task | Command |
| --- | --- |
| Start a repository | `git init -b main` |
| Copy a repository | `git clone <url>` |
| Review changes | `git status`, `git diff`, `git diff --staged` |
| Stage selectively | `git add -p` |
| Commit | `git commit -m "Subject"` |
| Compact history | `git log --oneline --graph --decorate` |
| Create and switch branch | `git switch -c <branch>` |
| Merge | `git merge <branch>` (`--no-ff`, `--abort`) |
| Rebase | `git rebase main`, `git rebase -i <base>` |
| Undo (see table above) | `git restore`, `git revert`, `git reset` |
| Recover | `git reflog` |
| Download without integrating | `git fetch` |
| Integrate safely | `git pull --ff-only` |
| Publish | `git push -u origin <branch>` |
| Overwrite own rewritten branch | `git push --force-with-lease` |
| Temporarily shelve changes | `git stash push -m "text"`, `git stash pop` |
| Find a defect | `git bisect start <bad> <good>`, `git bisect run <script>` |
| Release | `git tag -a v1.0.0 -m "Release 1.0.0"`, `git push origin v1.0.0` |
| Stop tracking a file | `git rm --cached <path>` |

### Pattern reference for `.gitignore`

| Pattern | Matches |
| --- | --- |
| `*.log` | Every file ending in `.log`, at any depth. |
| `build/` | The directory `build` and its contents. |
| `/secrets.env` | Only the file in the repository root. |
| `docs/**/*.tmp` | `.tmp` files at any depth beneath `docs/`. |
| `!keep.log` | An exception to an earlier pattern. |

## Best practices and pitfalls

1. **Commit atomically with informative messages.** One logical change per commit allows targeted review, revert, and bisect. The message records the reason, which the diff cannot.
2. **Review before committing.** Run `git status` and `git diff --staged`. Prefer `git add -p` to `git add .`, which stages unintended files.
3. **Never commit secrets.** Credentials, tokens, and private keys must be kept out of the repository. If one is committed, treat it as compromised: revoke and rotate it immediately. Removing it from history does not make it safe, because clones, forks, and caches may retain copies.
4. **Ignore generated and local files from the start.** Build output, dependency directories, and editor settings enlarge the repository and cause conflicts. Dependency lock files, by contrast, should be committed.
5. **Keep branches short-lived and pull requests small.** Integration cost grows with divergence, and reviewers examine small changes more thoroughly than large ones.
6. **Never rewrite shared history.** Rebase, amend, and force-push only branches that no one else has based work on, and use `--force-with-lease`.
7. **Prefer `fetch` and deliberate integration to habitual `pull`.** Configure `pull.ff only` so that an unexpected merge commit is never created silently.
8. **Protect the main branch.** Require pull requests, reviews, and passing checks, and block force pushes, so that policy does not rely on individual discipline.
9. **Pin and minimize automation permissions.** Grant workflows the least privilege and reference third-party actions by version or commit hash.
10. **Mind case and line endings.** Case-insensitive file systems (default on Windows and macOS) hide renames that differ only by case; use `.gitattributes` to normalize line endings.
11. **Do not use `git reset --hard` or `git clean -fd` without checking.** Both destroy uncommitted work irrecoverably; run `git status` and, for `clean`, the dry-run option `-n` first.

## Decision guide

### Which undo command?

| Has the change been pushed or shared? | Goal | Use |
| --- | --- | --- |
| No | Discard working-tree edits | `git restore` |
| No | Rework recent commits | `git commit --amend`, `git reset`, interactive rebase |
| Yes | Reverse the effect of a commit | `git revert` |

### Which merge method?

| Priority | Choose |
| --- | --- |
| Preserve the complete record of how the work progressed | Merge commit |
| One clean commit per pull request, hiding intermediate commits | Squash and merge |
| Linear history with each commit preserved | Rebase and merge (commits should already be tidy) |

## Glossary

| Term | Definition |
| --- | --- |
| Branch | A movable reference to a commit. |
| Clone | A complete copy of a repository, including its history. |
| Commit | A snapshot of the project with metadata and parent references. |
| Detached HEAD | A state in which HEAD points to a commit rather than to a branch. |
| Fast-forward | A merge that only moves a branch reference forward, creating no commit. |
| Fork | A personal copy of a repository on a hosting platform. |
| HEAD | The reference identifying the currently checked-out commit. |
| Index | The staging area holding the proposed next commit. |
| Origin | The conventional name of the default remote. |
| Pull request | A proposal on GitHub to merge one branch into another, with review. |
| Rebase | Replaying commits onto a new base, producing new commits. |
| Reflog | A local log of where references have pointed. |
| Remote | A named reference to another copy of the repository. |
| Tag | A fixed reference to a commit, typically a release. |
| Upstream | The remote branch tracked by a local branch. |
| Working tree | The files on disk that are being edited. |

## Related topics

The following topics are planned for this handbook and will be linked when available.

- Used with: [Linux, Part 1](linux-1.md) (the command-line environment).
- Builds on this document: CI/CD (automation triggered by repository events).
- Used with: Best Practices for Developers (code review and collaboration conventions).

## Resources

| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| [Pro Git (Chacon and Straub)](https://git-scm.com/book/en/v2) | Free book | A thorough, authoritative treatment of Git | Beginner to advanced |
| [Git reference documentation](https://git-scm.com/docs) | Official reference | Exact command and option behavior | All |
| [Git breaking changes](https://git-scm.com/docs/BreakingChanges) | Official project document | Planned changes for Git 3.0 | Intermediate |
| [GitHub Docs](https://docs.github.com/en) | Official documentation | Pull requests, rulesets, Actions, security features | All |
| [GitHub Skills](https://skills.github.com) | Interactive courses | Guided practice inside GitHub | Beginner |
| [GitHub CLI manual](https://cli.github.com/manual/) | Official reference | Using GitHub from the terminal | Intermediate |

## Action items

Ordered from quickest to most demanding. Each item states the outcome by which completion can be judged.

- [ ] **Configure Git.** Apply the recommended configuration and run `git config --global --list`. Outcome: the list shows your name, email, and `init.defaultBranch=main`.
- [ ] **Run Part A of the exercise.** Execute `hello-git.sh` and read the transcript beside the matching sections. Outcome: the line "Tour complete." appears, and you can state what each of the eleven scenarios demonstrated.
- [ ] **Set up SSH authentication.** Generate an ed25519 key, add it to GitHub, and clone a repository over SSH. Outcome: `ssh -T git@github.com` greets you by username.
- [ ] **Create a global ignore file.** Place editor and operating-system files in a global ignore file referenced by `core.excludesFile`. Outcome: such files no longer appear in `git status` in any repository.
- [ ] **Practice recovery.** In a scratch repository, delete a branch with unmerged work, then restore it from the reflog. Outcome: the branch exists again with its commits.
- [ ] **Resolve a conflict deliberately.** Create two branches that edit the same line, merge them, and resolve the conflict with `merge.conflictStyle zdiff3` enabled. Outcome: a merge commit with no conflict markers remaining.
- [ ] **Complete Part B.** Open a pull request with a passing workflow check on a repository protected by a ruleset. Outcome: a merged pull request and a local `main` identical to the remote.
- [ ] **Adopt a team convention.** Write down, for a project of your own, the branching workflow, merge method, and commit message format. Outcome: a short `CONTRIBUTING.md` that a newcomer could follow.
