# Hello World+: Git and GitHub

## Goal

Perform the complete everyday Git workflow once, from creating a repository to collaborating through a remote, and then repeat the collaborative part on GitHub with a pull request and an automated check. The exercise is deliberately broad: each concept is touched once, and the document [Git and GitHub](../../docs/01-foundations/git-github.md) explains each in depth.

## Prerequisites

- Git 2.28 or later (`git --version`). The script was run against Git 2.43; the current stable release at the time of writing is 2.56.1.
- A POSIX shell (Linux, macOS, or Git Bash and WSL on Windows).
- For Part B only: a free GitHub account and an empty repository that you own.

## Part A: the local tour

The script `hello-git.sh` creates a temporary repository, runs eleven short scenarios, and deletes everything afterwards. It never touches your own Git configuration.

```bash
bash hello-git.sh            # run the tour and read the output
KEEP=1 bash hello-git.sh     # keep the temporary directory to explore it afterwards
```

| Step | Scenario | Commands introduced |
| --- | --- | --- |
| 1 | Create a repository and commit | `init`, `status`, `add`, `commit` |
| 2 | Working tree, index, repository | `diff`, `diff --staged`, `log` |
| 3 | Branch and merge | `switch -c`, `merge --no-ff` |
| 4 | Create and resolve a conflict | `merge`, conflict markers, `status` |
| 5 | Rebase a local branch | `rebase`, `merge --ff-only` |
| 6 | Stash unfinished work | `stash push`, `stash pop` |
| 7 | Undo changes | `restore`, `revert` |
| 8 | Recover a lost commit | `reflog`, `branch` |
| 9 | Find a bug-introducing commit | `bisect run` |
| 10 | Tag a release | `tag -a`, `show` |
| 11 | Work with a remote | `remote add`, `push`, `clone`, `fetch`, `pull` |

### Expected output (excerpt)

Commit hashes and dates differ on every run; the structure does not.

```text
== 3. Branch, commit, and merge (no fast-forward, to record the merge) ==
$ git log --oneline --graph
*   <hash> Merge feature/greeting
|\
| * <hash> Add greeting script
|/
* <hash> Extend README
* <hash> Add README

== 9. Find the commit that introduced a bug with bisect ==
<hash> is the first bad commit
...
bisect found first bad commit

Tour complete. Every concept above is explained in docs/01-foundations/git-github.md.
```

## Part B: the same workflow on GitHub

These steps require a GitHub account and cannot be scripted safely, so they are listed for you to perform.

1. Create an empty repository on GitHub (without a README, licence, or `.gitignore`).
2. In a local folder: `git init -b main`, add a `README.md`, commit, then connect and push:

   ```bash
   git remote add origin https://github.com/<your-account>/<your-repository>.git
   git push -u origin main
   ```

3. Create a branch, change the README, commit, and push it:

   ```bash
   git switch -c docs/improve-readme
   git commit -am "Improve README"
   git push -u origin docs/improve-readme
   ```

4. Open a pull request from `docs/improve-readme` into `main` in the GitHub interface. Write a description that states what changed and why.
5. Add the workflow file `ci.yml` from this folder as `.github/workflows/ci.yml` on the branch, commit, and push. The pull request now shows a running check.
6. In the repository settings, create a ruleset (or branch protection rule) for `main` that requires a pull request and a passing check.
7. Merge the pull request, then update your local copy: `git switch main && git pull --ff-only`.

Expected result: a merged pull request with one passing check, a protected `main` branch, and a local clone that matches the remote.

## Concepts touched

| Concept | Where to read more |
| --- | --- |
| Index and the three areas | Document section "The three areas" |
| Branches, merge, conflicts, rebase | Sections "Branches and merging" and "Rebase and history rewriting" |
| Undoing changes and the reflog | Section "Undoing changes" |
| Remotes | Section "Remotes" |
| Pull requests, Actions, rulesets | Section "GitHub" |

## Next steps

Work through the Action items at the end of the document, beginning with configuring Git and generating an SSH key.
