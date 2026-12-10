#!/usr/bin/env bash
# Hello World+ for Git: a guided, self-contained tour of the core Git workflow.
#
# The script creates a throwaway repository in a temporary directory, runs each
# command it describes, and removes the directory afterwards. It never reads or
# modifies your own Git configuration or repositories.
#
# Usage:  bash hello-git.sh          # run the tour
#         KEEP=1 bash hello-git.sh   # keep the temporary directory for inspection
# Requires: Git 2.28 or later (for `git init -b`).

set -euo pipefail

# Isolate from the user's configuration and fix the identity and timestamps.
export GIT_CONFIG_GLOBAL=/dev/null
export GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME="Example Author"   GIT_AUTHOR_EMAIL="author@example.com"
export GIT_COMMITTER_NAME="Example Author" GIT_COMMITTER_EMAIL="author@example.com"
export GIT_EDITOR=true

WORK="$(mktemp -d)"
cleanup() { [ "${KEEP:-0}" = "1" ] && echo "Kept: $WORK" || rm -rf "$WORK"; }
trap cleanup EXIT

step() { printf '\n== %s ==\n' "$1"; }
run()  { printf '$ %s\n' "$*"; "$@"; }

cd "$WORK"

step "1. Create a repository and make the first commit"
run git init -b main project
cd project
echo "# Hello, Git" > README.md
run git status --short
run git add README.md
run git commit -m "Add README"

step "2. Inspect the three areas: working tree, index, repository"
echo "A second line." >> README.md
run git status --short          # ' M' = modified in the working tree, not yet staged
run git diff                    # working tree versus index
run git add README.md
run git diff --staged           # index versus last commit
run git commit -m "Extend README"
run git log --oneline

step "3. Branch, commit, and merge (no fast-forward, to record the merge)"
run git switch -c feature/greeting
echo 'echo "hello"' > greet.sh
run git add greet.sh
run git commit -m "Add greeting script"
run git switch main
run git merge --no-ff feature/greeting -m "Merge feature/greeting"
run git log --oneline --graph

step "4. Create and resolve a merge conflict"
run git switch -c topic-a
echo "Topic A wording." > notes.txt
run git add notes.txt
run git commit -m "Add notes (topic A)"
run git switch main
run git switch -c topic-b
echo "Topic B wording." > notes.txt
run git add notes.txt
run git commit -m "Add notes (topic B)"
run git switch main
run git merge --ff-only topic-a   # main has not moved, so this is a fast-forward
if git merge topic-b -m "Merge topic-b"; then
  echo "unexpected: no conflict"; exit 1
else
  echo "Conflict detected, as expected."
fi
run git status --short          # 'AA' = both added
echo "Topic A and topic B wording, combined." > notes.txt   # resolve by editing the file
run git add notes.txt
run git commit -m "Merge topic-b (resolve conflict in notes.txt)"
run git log --oneline --graph

step "5. Rebase a local branch onto the updated main"
run git switch -c fix/typo
echo "Typo fixed." > typo.txt
run git add typo.txt
run git commit -m "Fix typo"
run git switch main
echo "Unrelated change on main." > main-change.txt
run git add main-change.txt
run git commit -m "Add unrelated change on main"
run git switch fix/typo
run git rebase main
run git log --oneline --graph
run git switch main
run git merge --ff-only fix/typo   # linear history: a fast-forward is now possible

step "6. Stash unfinished work"
echo "Work in progress." >> README.md
run git stash push -m "wip: README"
run git status --short             # clean again
run git stash list
run git stash pop

step "7. Undo changes safely"
run git restore README.md          # discard the unstaged edit
echo "Mistake." > mistake.txt
run git add mistake.txt
run git commit -m "Add a mistaken file"
run git revert --no-edit HEAD      # undo by adding a new commit (safe for shared history)
run git log --oneline -3

step "8. Recover a lost commit with the reflog"
run git switch -c scratch
echo "Precious work." > precious.txt
run git add precious.txt
run git commit -m "Add precious work"
lost="$(git rev-parse --short HEAD)"
run git switch main
run git branch -D scratch          # the commit is now unreachable from any branch
run git reflog -4
run git branch recovered "$lost"   # recreate a branch at the lost commit
run git log --oneline -1 recovered

step "9. Find the commit that introduced a bug with bisect"
echo "ok" > health.txt
run git add health.txt
run git commit -m "Add health file"
good="$(git rev-parse HEAD)"
echo "ok" >> health.txt; run git commit -am "Harmless change 1"
echo "BROKEN" >> health.txt; run git commit -am "Introduce bug"
echo "ok" >> health.txt; run git commit -am "Harmless change 2"
run git bisect start HEAD "$good"
printf '#!/bin/sh\n! grep -q BROKEN health.txt\n' > "$WORK/check-health.sh"   # exit 0 = good, non-zero = bad
run git bisect run sh "$WORK/check-health.sh"
run git bisect reset

step "10. Tag a release"
run git tag -a v0.1.0 -m "First release"
run git tag --list
run git show --no-patch --format='%D' v0.1.0

step "11. Work with a remote (a local bare repository stands in for GitHub)"
cd "$WORK"
run git init --bare -b main remote.git
cd project
run git remote add origin "$WORK/remote.git"
run git push -u origin main --tags
cd "$WORK"
run git clone remote.git colleague
cd colleague
echo "Change from a colleague." > colleague.txt
run git add colleague.txt
run git commit -m "Add colleague change"
run git push
cd "$WORK/project"
run git fetch origin
run git log --oneline HEAD..origin/main   # commits on the remote that are not local yet
run git pull --ff-only
run git log --oneline -3

printf '\nTour complete. Every concept above is explained in docs/01-foundations/git-github.md.\n'
