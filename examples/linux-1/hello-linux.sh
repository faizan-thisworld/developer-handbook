#!/usr/bin/env bash
# Hello World+ for Linux, Part 1: a guided, self-contained tour of the shell,
# the filesystem, permissions, and processes.
#
# The script works inside a temporary directory, never uses elevated privileges,
# and removes everything it created when it finishes.
#
# Usage:  bash hello-linux.sh          # run the tour
#         KEEP=1 bash hello-linux.sh   # keep the temporary directory for inspection
# Requires: Linux with Bash 4 or later and the GNU or uutils versions of the
#           standard utilities (stat -c and find -print0 are used).

set -euo pipefail

WORK="$(mktemp -d)"
cleanup() {
  jobs -p | xargs -r kill 2>/dev/null || true
  if [ "${KEEP:-0}" = "1" ]; then echo "Kept: $WORK"; else rm -rf "$WORK"; fi
}
trap cleanup EXIT

step() { printf '\n== %s ==\n' "$1"; }
show() { printf '$ %s\n' "$1"; eval "$1"; }   # print a command, then run it

cd "$WORK"

step "1. Orientation: where am I, and what is running this?"
show 'uname -s'
show '. /etc/os-release && echo "$NAME"'
show 'echo "login shell: $(basename "$SHELL")"; echo "this script: bash ${BASH_VERSION%%.*}"'
show 'type cd ls'                 # cd is a shell builtin; ls is an external program
show 'ls -d /etc /usr /var /home /tmp /proc'

step "2. Files and directories"
show 'mkdir -p project/src project/docs'
show 'touch project/README.md project/src/main.txt'
show 'echo "first line" > project/docs/notes.txt'
show 'cp project/docs/notes.txt project/docs/notes.bak'
show 'mv project/docs/notes.bak project/docs/archive.txt'
show 'find project | sort'
show 'rm project/docs/archive.txt && find project -type f | sort'

step "3. Redirection, pipes, and exit status"
show 'printf "%s\n" banana apple cherry apple banana apple > fruit.txt'
show 'sort fruit.txt | uniq -c | sort -rn'
show 'grep -c apple fruit.txt'
show 'ls does-not-exist 2> errors.txt || echo "ls failed with status $?"'
show 'cat errors.txt | wc -l'
show 'false && echo "not printed" || echo "the right-hand side of || ran"'

step "4. Text tools: grep, sed, awk, cut, tr"
cat > servers.csv <<'DATA'
name,role,port
alpha,web,8080
beta,db,5432
gamma,web,8081
DATA
show 'grep -n web servers.csv'
show "cut -d, -f1,3 servers.csv"
show "awk -F, 'NR > 1 && \$2 == \"web\" { print \$1 \" listens on \" \$3 }' servers.csv"
show "sed 's/web/frontend/' servers.csv | head -n 2"
show "echo 'Hello, Linux' | tr 'a-z' 'A-Z'"

step "5. Finding files and handling awkward names"
mkdir -p logs && printf 'a\nb\n' > "logs/app one.log" && printf 'c\n' > logs/app2.log
show 'find logs -name "*.log" | sort'
show 'find logs -name "*.log" -print0 | xargs -0 wc -l'
show 'for f in logs/*.log; do echo "quoted expansion: [$f]"; done'

step "6. Permissions"
show 'touch report.txt && chmod 644 report.txt && stat -c "%a %A %U" report.txt'
show 'chmod 600 report.txt && stat -c "%a %A" report.txt'
show 'printf "#!/usr/bin/env bash\necho hello from a script\n" > run.sh'
show './run.sh 2>&1 || echo "refused: the execute bit is not set"'
show 'chmod u+x run.sh && ./run.sh'
show '(umask 077; touch private.txt; stat -c "umask 077 gives %a" private.txt)'
show '(umask 022; touch shared.txt; stat -c "umask 022 gives %a" shared.txt)'

step "7. Links and inodes"
show 'echo data > original.txt'
show 'ln original.txt hard.txt && ln -s original.txt soft.txt'
show 'stat -c "%n inode=%i links=%h" original.txt hard.txt'
show 'readlink soft.txt'
show 'rm original.txt && cat hard.txt && (cat soft.txt 2>&1 || echo "the symbolic link now dangles")'

step "8. Variables, the environment, and quoting"
show 'name="my file"; touch "$name"; ls -1 | grep -c "^my file$"'
show 'GREETING=hello bash -c '"'"'echo "child sees: $GREETING"'"'"
show 'echo "parent sees: [${GREETING:-unset}]"'
show 'export GREETING=hello; bash -c '"'"'echo "after export: $GREETING"'"'"
show 'echo "$PATH" | tr ":" "\n" | head -n 3'

step "9. Processes and signals"
show 'sleep 60 & pid=$!; ps -o pid=,stat=,comm= -p "$pid"'
show 'status=0; kill "$pid"; wait "$pid" || status=$?; echo "terminated by SIGTERM, status $status (128 + 15)"'
show 'bash -c '"'"'trap "echo child: SIGTERM received, cleaning up; exit 0" TERM; while :; do sleep 1; done'"'"' & child=$!'
show 'sleep 1; kill -TERM "$child"; wait "$child"; echo "handled gracefully, status $?"'
show 'echo "this shell is PID $$; its parent is PID $PPID"'

step "10. A small script with arguments and a safe prologue"
cat > countwords.sh <<'SCRIPT'
#!/usr/bin/env bash
set -euo pipefail
usage() { echo "usage: $0 FILE" >&2; exit 64; }
[ "$#" -eq 1 ] || usage
[ -r "$1" ] || { echo "error: cannot read '$1'" >&2; exit 66; }
echo "$(wc -w < "$1") words in $1"
SCRIPT
chmod +x countwords.sh
show './countwords.sh fruit.txt'
show './countwords.sh; echo "exit status $?"' || true
show './countwords.sh missing.txt; echo "exit status $?"' || true

printf '\nTour complete. Every concept above is explained in docs/01-foundations/linux-1.md.\n'
