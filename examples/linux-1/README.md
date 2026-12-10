# Hello World+: Linux, Part 1

## Goal

Run a guided tour of the shell, the filesystem, permissions, and processes in a throwaway directory, and read the transcript beside the matching sections of the document [Linux, Part 1](../../docs/01-foundations/linux-1.md). The exercise is deliberately broad: each concept is touched once, and the document explains each in depth.

## Prerequisites

- A Linux environment: a native installation, a virtual machine, WSL 2 on Windows, or a container. The script uses `stat -c` and `find -print0`, which macOS does not provide in the same form.
- Bash 4 or later (`bash --version`). The script was run against Bash 5.2.21 on Ubuntu 24.04 with GNU coreutils. Ubuntu 26.04 LTS uses the uutils implementation of the same commands by default; the script restricts itself to options that both implementations document.
- No elevated privileges are required or used.

## Steps

The script `hello-linux.sh` creates a temporary directory, runs ten short scenarios, and deletes the directory afterwards.

```bash
bash hello-linux.sh            # run the tour and read the output
KEEP=1 bash hello-linux.sh     # keep the temporary directory to explore it afterwards
```

| Step | Scenario | Commands introduced |
| --- | --- | --- |
| 1 | Orientation | `uname`, `type`, `ls -d` |
| 2 | Files and directories | `mkdir`, `touch`, `cp`, `mv`, `rm`, `find` |
| 3 | Redirection, pipes, exit status | `>`, `2>`, `\|`, `sort`, `uniq`, `grep -c`, `\|\|`, `&&` |
| 4 | Text tools | `grep -n`, `cut`, `awk`, `sed`, `tr` |
| 5 | Finding files and awkward names | `find -print0`, `xargs -0`, quoted globs |
| 6 | Permissions | `chmod`, `stat -c`, `umask` |
| 7 | Links and inodes | `ln`, `ln -s`, `readlink`, `stat` |
| 8 | Variables, environment, quoting | `export`, `VAR=value command`, `$PATH` |
| 9 | Processes and signals | `&`, `$!`, `ps`, `kill`, `wait`, `trap` |
| 10 | A script with arguments and exit codes | `set -euo pipefail`, `$#`, `$1`, `exit` |

## Expected output

Process identifiers, inode numbers, the user name, and some error-message wording differ between systems; the structure does not. An excerpt:

```text
== 3. Redirection, pipes, and exit status ==
$ sort fruit.txt | uniq -c | sort -rn
      3 apple
      2 banana
      1 cherry

== 6. Permissions ==
$ chmod u+x run.sh && ./run.sh
hello from a script
$ (umask 077; touch private.txt; stat -c "umask 077 gives %a" private.txt)
umask 077 gives 600

== 9. Processes and signals ==
$ status=0; kill "$pid"; wait "$pid" || status=$?; echo "terminated by SIGTERM, status $status (128 + 15)"
terminated by SIGTERM, status 143 (128 + 15)

Tour complete. Every concept above is explained in docs/01-foundations/linux-1.md.
```

## Concepts touched

| Concept | Where to read more |
| --- | --- |
| Kernel, distribution, shell | Section "Architecture: kernel, user space, and distributions" |
| Filesystem hierarchy and links | Sections "The filesystem hierarchy" and "Links and inodes" |
| Pipes, redirection, text tools | Sections "Streams, redirection, and pipes" and "Text-processing tools" |
| Permissions and `umask` | Section "Users, groups, and permissions" |
| Environment, quoting, scripts | Sections "Variables, quoting, and the environment" and "Shell scripts" |
| Processes and signals | Section "Processes and signals" |

## Next steps

Work through the Action items at the end of the document. Part 2 (planned) continues with networking, services, SSH, and security.

The script uses `eval` to print each command before running it. This pattern is acceptable for a closed teaching script and must not be copied into code that handles untrusted input.
