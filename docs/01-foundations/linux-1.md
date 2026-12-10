---
title: "Linux, Part 1: Shell, Files, Permissions, and Processes"
slug: linux-1
track: 01-foundations
profile: tool
status: draft
versions:
  - "Linux kernel 7.3 (mainline); 6.18 (longterm)"
  - "Ubuntu 26.04 LTS"
  - "Debian 13 (trixie)"
  - "GNU Bash 5.2 (tested)"
last_verified: 2026-12-10
reading_time_minutes: 40
level: beginner-to-intermediate
tags: [linux, shell, bash, filesystem, permissions, processes, signals, command-line, scripting]
related: []
---

# Linux, Part 1: Shell, Files, Permissions, and Processes

> [!NOTE]
> **Reading time:** about 40 minutes. **Prerequisites:** the ability to open a terminal. No prior knowledge of Linux is assumed. This is the first of two parts; Part 2 (planned) covers networking, services, SSH, and security.

## Currency

| Component | Version covered | Official release information |
| --- | --- | --- |
| Linux kernel | 7.3 (released 2026-10-18); longterm series 6.18, 6.12, 6.6, and 6.1 | [kernel.org releases](https://www.kernel.org/releases.html) |
| Ubuntu | 26.04 LTS "Resolute Raccoon" (released 2026-04-23; kernel 7.0; supported until April 2031) | [Ubuntu 26.04 release notes](https://documentation.ubuntu.com/release-notes/26.04/) |
| Debian | 13 "trixie" (Linux 6.12 longterm kernel) | [Debian 13 release information](https://www.debian.org/releases/trixie/) |
| GNU Bash | 5.2 (the version used to test the examples); the examples require 4.0 or later | [Bash home page](https://www.gnu.org/software/bash/) |

Last verified: 2026-12-10.

The kernel project publishes a new mainline release every nine to ten weeks, and distributions select a kernel version once per release, so the kernel found on a given system is often older than the newest mainline version. The commands in this document are long established and change rarely.

> [!WARNING]
> **Version note.** Ubuntu 25.10 and Ubuntu 26.04 LTS install the Rust-based `uutils` implementation of the core utilities (`ls`, `cp`, `stat`, and others) and `sudo-rs` instead of GNU coreutils and the original `sudo` by default. Both are designed to be compatible, some commands are configured to keep using the GNU versions, and the GNU versions remain installable as alternatives. On those releases, rare option differences and different error-message wording are possible. Debian 13 and the Red Hat family continue to use GNU coreutils by default.

## Introduction

### Learning objectives

After reading this document, the reader will be able to:

1. Distinguish the kernel, a distribution, a terminal, and a shell, and explain how they cooperate.
2. Navigate the Linux filesystem hierarchy and manipulate files, directories, and links with confidence.
3. Combine commands through redirection and pipes, and process text with the standard tools.
4. Read and change file permissions, and explain ownership, `umask`, and the special permission bits.
5. Inspect, control, and terminate processes, and explain how signals and exit statuses work.
6. Write a short, defensive shell script, and choose between a shell script and another language.

### What Linux is

Strictly speaking, **Linux** is a **kernel**: the core program that manages the processor, memory, devices, and files on behalf of all other programs. It was begun in 1991 by Linus Torvalds and is developed openly by thousands of contributors. A kernel alone cannot be used interactively. A usable system adds a **user space** of libraries, utilities, a service manager, and applications. Most of the basic utilities come from the GNU project, which is why some authors write "GNU/Linux" for the complete system.

A **distribution** (often abbreviated "distro") is a curated, versioned collection of the kernel, user-space software, an installer, and a **package manager**, together with a release policy and security updates. Distributions fall into a few families that share packaging formats and tools.

| Family | Examples | Package format and tool |
| --- | --- | --- |
| Debian | Debian, Ubuntu, Linux Mint | `.deb`; `apt`, `dpkg` |
| Red Hat | RHEL, Fedora, Rocky Linux, AlmaLinux | `.rpm`; `dnf`, `rpm` |
| Arch | Arch Linux, Manjaro | `pacman` |
| Alpine | Alpine Linux (common in containers) | `apk`; uses musl libc and BusyBox |

Commands in this document were written for the Debian family (Debian and Ubuntu), the most common choice for beginners and for servers. Equivalents for the Red Hat family are given where they differ.

### Why developers need Linux

Most server software, cloud virtual machines, and container images run on Linux, and continuous integration systems run jobs on Linux by default. A developer who is fluent on the command line can inspect a failing server, automate repetitive work, and understand the environment in which deployed code actually runs. The skills transfer across languages and frameworks, which makes this document a foundation for most others in the handbook.

### Getting a Linux environment

| Option | Description | Suited to |
| --- | --- | --- |
| Native installation | Linux is the only or the dual-boot operating system. | Daily use; best hardware access. |
| Virtual machine | Linux runs in VirtualBox, VMware, or a similar tool. | Safe experimentation; snapshots. |
| WSL 2 | A real Linux kernel integrated into Windows. | Windows users who need a Linux shell. |
| Container | A minimal Linux user space, for example `docker run -it ubuntu bash`. | Disposable, reproducible environments. |
| Cloud virtual machine | A rented Linux server. | Practicing server administration. |

macOS is not Linux. It descends from BSD, and several utilities differ in their options (`sed -i`, `stat`, `date`). The examples in this document assume Linux.

## Concept map

```mermaid
flowchart TB
  HW["Hardware"] --> K["Kernel: processes, memory, devices, filesystems"]
  K -- "system calls" --> US["User space: libraries and utilities"]
  US --> SH["Shell (Bash): interprets commands"]
  TERM["Terminal emulator"] --> SH
  SH --> CMD["Commands, pipes, redirection"]
  SH --> SCR["Shell scripts"]
  CMD --> FS["Filesystem: paths, files, links"]
  CMD --> PR["Processes and signals"]
  FS --> PERM["Ownership and permissions"]
  PR --> PERM
  DIST["Distribution: packages, releases"] --> US
```

## Core concepts

### Architecture: kernel, user space, and distributions

Programs do not touch hardware directly. A program asks the kernel to perform privileged work, such as reading a file or creating a process, through a **system call**. The CPU enforces the separation: the kernel runs in a privileged mode, and every other program runs in **user space** with restricted access. The practical consequence is that a faulty ordinary program can crash itself but, in principle, cannot crash the whole machine or read the memory of another user's program.

The commands that users type are ordinary programs in user space. The **terminal emulator** is a window that displays text and passes keystrokes onward. The **shell** is the program inside it that reads a command line, interprets it, and starts the requested programs. Bash (the Bourne-Again Shell) is the default interactive shell on most distributions; Zsh is the default on macOS, and `dash` is a minimal shell that Debian and Ubuntu use for `/bin/sh` to run system scripts quickly.

Three questions help to identify the layer of a problem. The answer to "which kernel?" comes from `uname -r`. The answer to "which distribution and release?" comes from `cat /etc/os-release`. The answer to "which shell?" comes from `echo "$0"` or `ps -p $$`. Confusing these layers is a frequent source of misleading advice: a command that works on a Red Hat system may not exist on a Debian system because the distribution, not the kernel, supplies the package manager.

### The shell and the structure of a command

A **command line** has the form `command [options] [arguments]`. **Options** modify behavior (`-l`, or the long form `--long`); **arguments** are the objects acted upon. Short options can usually be combined, so `ls -l -a -h` equals `ls -lah`.

```bash
ls -lah /var/log      # command: ls; options: -l -a -h; argument: /var/log
```

The shell finds a command in one of four ways: a **builtin** that is part of the shell itself (`cd`, `export`, `type`), a **function** or **alias**, or an **external program** located by searching the directories listed in the `PATH` variable. The `type` builtin reports which of these a name resolves to.

```bash
type cd ls    # cd is a shell builtin; ls is /usr/bin/ls (or an alias)
```

Built-in documentation is available at three levels.

| Command | Purpose |
| --- | --- |
| `command --help` | A short usage summary, available for most programs. |
| `man command` | The manual page. Navigate with the arrow keys, search with `/pattern`, quit with `q`. |
| `man -k keyword` | Search manual page titles and descriptions (same as `apropos`). |
| `help builtin` | Documentation for a Bash builtin, such as `help cd`. |

Manual pages are divided into numbered **sections**: 1 for user commands, 5 for file formats, and 8 for administration commands. A name can exist in several sections, which is why references such as `passwd(1)` (the command) and `passwd(5)` (the file format) are written with the section number, and why `man 5 passwd` selects the file format.

Efficient interactive use depends on a few editing features of Bash.

| Key | Effect |
| --- | --- |
| Tab | Completes a command or path; pressing it twice lists the candidates. |
| Up and Down arrows | Step through the history. |
| Ctrl-R | Incremental search of the command history. |
| Ctrl-C | Sends an interrupt to the foreground program. |
| Ctrl-D | Signals end of input; closes the shell if the line is empty. |
| Ctrl-L | Clears the screen. |
| Ctrl-A, Ctrl-E | Move to the start and end of the line. |
| `!!` | Expands to the previous command (for example `sudo !!`). |

### The filesystem hierarchy

Linux presents all storage as a single tree that begins at the **root directory** `/`. Unlike Windows, there are no drive letters: additional disks and partitions are **mounted** onto an existing directory, which makes their contents appear at that point in the tree. The layout follows the **Filesystem Hierarchy Standard** (FHS), and the major directories are consistent across distributions.

| Directory | Contents |
| --- | --- |
| `/etc` | System-wide configuration files, in text form. |
| `/home` | Personal directories of ordinary users (`/home/alice`); `~` abbreviates the current user's directory. |
| `/root` | The home directory of the administrator account. |
| `/usr` | Installed programs, libraries, and shared data (`/usr/bin`, `/usr/lib`, `/usr/share`). |
| `/usr/local` | Software installed manually by the administrator, outside the package manager. |
| `/var` | Data that changes during operation: logs (`/var/log`), caches, spool files, and databases. |
| `/tmp` | Temporary files, deleted at reboot or by periodic cleanup; any user may write here. |
| `/opt` | Self-contained third-party software packages. |
| `/boot` | The kernel image and boot loader files. |
| `/dev` | Device files that represent hardware (`/dev/sda`) and special devices (`/dev/null`). |
| `/proc`, `/sys` | Virtual filesystems that expose kernel and process information; no data is stored on disk. |
| `/run` | Runtime state since boot, such as process identifiers and sockets; held in memory. |
| `/mnt`, `/media` | Conventional mount points for temporary and removable storage. |

On current releases of the major distributions, `/bin`, `/sbin`, and `/lib` are symbolic links to the corresponding directories under `/usr`, a layout called **merged /usr**. Paths such as `/bin/ls` and `/usr/bin/ls` therefore reach the same program.

Two path forms exist. An **absolute path** begins with `/` and is interpreted from the root (`/etc/hosts`). A **relative path** is interpreted from the **current working directory** (`docs/notes.txt`). The entries `.` and `..` denote the current and the parent directory. File names that begin with a dot, such as `.bashrc`, are **hidden** by convention: `ls` omits them unless `-a` is given. Names are **case sensitive**: `Report.txt` and `report.txt` are different files. Spaces are permitted in names but require quoting, which is a reason to avoid them.

The principle that "everything is a file" means that the same operations (open, read, write) apply to regular files, directories, devices, and kernel information. For example, `cat /proc/cpuinfo` displays processor details, and writing to `/dev/null` discards data.

| Command | Purpose |
| --- | --- |
| `df -h` | Free and used space per mounted filesystem, in human-readable units. |
| `du -sh DIR` | Total size of a directory. |
| `lsblk` | Block devices (disks and partitions) as a tree. |
| `findmnt` | The mounted filesystems as a tree. |

Common filesystem types are **ext4** (the long-standing default), **XFS** (default in the Red Hat family), and **Btrfs**. The choice rarely affects how everyday commands behave.

### Working with files and directories

The following commands form the daily vocabulary of file management.

| Command | Purpose | Common options |
| --- | --- | --- |
| `pwd` | Print the current directory. | |
| `cd PATH` | Change directory. `cd` alone returns home; `cd -` returns to the previous directory. | |
| `ls` | List a directory. | `-l` long form, `-a` hidden files, `-h` readable sizes, `-t` by time |
| `mkdir` | Create a directory. | `-p` create parents, no error if present |
| `touch` | Create an empty file or update a timestamp. | |
| `cp SRC DEST` | Copy. | `-r` directories, `-p` keep attributes, `-i` ask before overwriting |
| `mv SRC DEST` | Move or rename. | `-i` ask before overwriting |
| `rm` | Remove files. | `-r` directories, `-i` ask first |
| `cat`, `less` | Display a file entirely or page by page. | |
| `head`, `tail` | First or last lines (`-n 20`); `tail -f` follows a growing file. | |
| `wc` | Count lines, words, and bytes (`-l` for lines). | |
| `file`, `stat` | Identify a file's type; show its metadata. | |

**Globbing** is the expansion of patterns into file names, performed by the shell before the program starts. The pattern `*` matches any characters, `?` matches one, `[abc]` matches one listed character, and braces generate alternatives: `cp report.{txt,bak}` expands to `cp report.txt report.bak`. Because the shell performs the expansion, `ls *.log` passes the program an already expanded list of names.

> [!CAUTION]
> **Deletion is permanent.** The shell has no recycle bin: `rm` unlinks the file at once, and recovery is generally impossible. A single stray space, as in `rm -rf /home/alice /cache` instead of `rm -rf /home/alice/cache`, or an unset variable in `rm -rf "$DIR"/`, can erase far more than intended. Use `ls` with the same pattern first, add `-i` when unsure, and quote variables.

#### Links and inodes

A file consists of data blocks plus metadata (owner, permissions, size, timestamps) stored in a structure called an **inode**. A **directory entry** maps a name to an inode number. This separation explains the two kinds of link.

| Kind | Command | Behavior |
| --- | --- | --- |
| Hard link | `ln target name` | A second name for the same inode. All names are equal; the data is freed when the last name is removed. Cannot cross filesystems or link directories. |
| Symbolic link | `ln -s target name` | A small file that stores a path. It may cross filesystems and point to directories. It **dangles** if the target is removed. |

`stat file` shows the inode number and the link count; `ls -li` lists inode numbers; `readlink name` prints the target of a symbolic link. Symbolic links are used widely, for example to select the active version of a program or configuration.

### Streams, redirection, and pipes

Every process starts with three **standard streams**: standard input (file descriptor 0), standard output (1), and standard error (2). By default they are connected to the terminal. Separating output from error messages allows each to be handled independently.

| Syntax | Effect |
| --- | --- |
| `cmd > file` | Write standard output to a file, replacing its contents. |
| `cmd >> file` | Append standard output to a file. |
| `cmd < file` | Read standard input from a file. |
| `cmd 2> file` | Write standard error to a file. |
| `cmd > file 2>&1` | Send both streams to the same file. In Bash, `cmd &> file` is shorthand. |
| `cmd > /dev/null` | Discard standard output. |
| `cmd1 \| cmd2` | **Pipe**: connect the output of `cmd1` to the input of `cmd2`. |
| `cmd \| tee file` | Display the output and also save it to a file. |
| `cmd <<< "text"` | A **here-string**: use the text as standard input. |

The order of redirections matters. `cmd 2>&1 > file` duplicates standard error onto the terminal before redirecting standard output, so errors still appear on screen; `cmd > file 2>&1` redirects both.

A **pipeline** runs its commands concurrently, with the kernel passing data between them in a small buffer. Combining small single-purpose programs this way is the central idea of the Unix tradition. For example, the following pipeline reports the five most frequent client addresses in a web server log, assuming that the address is the first field.

```bash
cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head -n 5
```

Each command ends with an **exit status**, an integer in the range 0 to 255 available in the variable `$?`. By convention, 0 means success and any other value means failure. The operators `&&` and `||` act on it: `make && echo ok` runs the second command only if the first succeeded, and `make || echo failed` only if it failed.

### Text-processing tools

Configuration, logs, and program output are mostly text, so a small set of tools covers a large share of daily work.

| Tool | Purpose | Example |
| --- | --- | --- |
| `grep` | Select lines matching a pattern. Options: `-i` ignore case, `-n` line numbers, `-v` invert, `-r` recurse, `-E` extended regular expressions, `-c` count. | `grep -rn "TODO" src/` |
| `sort`, `uniq` | Order lines; collapse or count adjacent duplicates (sort first). | `sort data \| uniq -c` |
| `cut` | Extract columns by delimiter or position. | `cut -d, -f1,3 data.csv` |
| `awk` | A small language for field-oriented processing. | `awk -F, '$3 > 100 {print $1}' data.csv` |
| `sed` | A stream editor, mainly for substitution. | `sed 's/old/new/g' file` |
| `tr` | Translate or delete characters. | `tr 'a-z' 'A-Z'` |
| `wc` | Count lines, words, bytes. | `wc -l file` |
| `diff` | Compare two files. | `diff -u old new` |
| `find` | Locate files by name, type, size, or time, and act on them. | `find . -name "*.log" -mtime +7` |
| `xargs` | Build a command line from standard input. | `find . -name "*.tmp" -print0 \| xargs -0 rm` |

Patterns in `grep`, `sed`, and `awk` use **regular expressions**: `.` matches any character, `*` repeats the previous item, `^` and `$` anchor the start and end of a line, and `[0-9]` matches a character class. With `grep -E`, the operators `+`, `?`, `|`, and parentheses are available without escaping.

File names that contain spaces or newlines break naive pipelines, because `xargs` splits on whitespace by default. The robust form pairs `find -print0` with `xargs -0`, which separate names with a null byte that cannot occur in a name.

For structured formats such as JSON, a dedicated tool (for example `jq`) is more reliable than `grep` and `sed`, because text patterns cannot parse nested structure correctly.

### Users, groups, and permissions

Linux is a **multi-user** system. Every file and process belongs to a **user** and a **group**, each identified internally by a number (UID and GID). The account with UID 0, named `root`, bypasses most permission checks. Account information is stored in `/etc/passwd` (names, UIDs, home directories, login shells), `/etc/group` (groups), and `/etc/shadow` (password hashes, readable only by root). The commands `id`, `whoami`, and `groups` display the current identity.

Each file carries three sets of permissions, for its **owner** (user), its **group**, and **others**. Each set contains three bits.

| Bit | On a file | On a directory |
| --- | --- | --- |
| `r` (read, value 4) | Read the contents. | List the names within. |
| `w` (write, value 2) | Modify the contents. | Create, rename, or delete entries within. |
| `x` (execute, value 1) | Run the file as a program. | Enter the directory and access entries by name. |

The command `ls -l` shows the permissions as ten characters.

```text
-rwxr-xr--  1 alice  staff  2048 Dec 10 09:30 deploy.sh
drwxr-x---  2 alice  staff  4096 Dec 10 09:31 secrets
```

The first character is the file type (`-` regular file, `d` directory, `l` symbolic link). The next nine characters are the owner, group, and other sets. Here, `deploy.sh` may be read, written, and executed by `alice`, read and executed by group `staff`, and only read by everyone else.

The command `chmod` changes permissions in two notations. **Symbolic** notation edits individual bits (`chmod u+x file` adds execute for the owner; `chmod go-rwx file` removes all access for group and others). **Octal** notation sets all nine bits at once by adding the values per class: `chmod 750 file` gives the owner 7 (4+2+1), the group 5 (4+1), and others 0. The commands `chown user:group file` and `chgrp group file` change ownership, and normally require administrator rights. Adding `-R` applies a change recursively.

Four related concepts complete the model.

- **umask.** A mask that removes bits from the default permissions of newly created files (base 666 for files and 777 for directories). The common value `022` yields 644 for files and 755 for directories; `077` yields 600 and 700, which grants access to the owner only.
- **Special bits.** *Setuid* (octal 4000) makes an executable run with its owner's identity, as `passwd` does to update `/etc/shadow`. *Setgid* (2000) makes a program run with its group's identity, and on a directory makes new files inherit the directory's group. The *sticky bit* (1000) on a directory allows entries to be deleted only by their owner; `/tmp` uses it (mode 1777).
- **sudo.** The command `sudo command` runs one command with administrator rights after authenticating the invoking user, subject to the policy in `/etc/sudoers`. Working as `root` permanently is discouraged because it removes the safety margin that permissions provide.
- **ACLs.** Access control lists (`getfacl`, `setfacl`) grant permissions to additional named users and groups when the three-class model is too coarse.

A frequent cause of the error "Permission denied" is a missing `x` bit on a **directory** along the path, not on the file itself, because every directory in a path must be searchable.

### Variables, quoting, and the environment

A **shell variable** is assigned without spaces around `=` and read with a leading `$`.

```bash
name="Ada Lovelace"
echo "Hello, $name"
```

Quoting controls how the shell interprets text, and mistakes in quoting cause many script failures.

| Form | Behavior |
| --- | --- |
| `"double quotes"` | Preserve spaces as one word; still expand `$variable`, `$(command)`, and `$((arithmetic))`. |
| `'single quotes'` | Everything is literal; nothing expands. |
| No quotes | The result is split into words at whitespace and then expanded as a glob pattern. |
| `\` | Escapes the next character. |

The rule of practice is to **quote every variable expansion**: `rm "$file"`, not `rm $file`. Without quotes, a value such as `my file` becomes two arguments. Other expansions are `$(command)` (command substitution, replacing the text with the command's output), `$((2 + 3))` (arithmetic), and parameter forms such as `${var:-default}` (use `default` if `var` is empty) and `${file%.txt}` (remove a suffix).

The **environment** is a set of named strings copied from a process to each child it starts. A variable is a plain shell variable until it is **exported** (`export NAME=value`), after which child processes inherit it. A one-time assignment before a command (`LANG=C sort file`) sets the variable only for that command. Important variables include `HOME`, `USER`, `PWD`, `SHELL`, `EDITOR`, and `PATH`, a colon-separated list of directories searched for commands. A child process can never change the environment of its parent, which is why running a script does not alter the variables of the calling shell; `source script.sh` (or `. script.sh`) runs the script inside the current shell for that purpose.

Startup files determine what is set in each new shell. A **login shell** (for example an SSH session or a console login) reads `~/.profile` or `~/.bash_profile`; an interactive **non-login shell** (a new terminal window) reads `~/.bashrc`. A common arrangement keeps environment variables in `~/.profile` and aliases and prompt settings in `~/.bashrc`.

### Processes and signals

A **process** is a running instance of a program, with its own memory, open files, environment, and identifier (**PID**). A new process is created when an existing process calls `fork`, which duplicates it, and the copy then calls `exec` to load a different program. Every process therefore has a **parent** (**PPID**), and the processes form a tree whose root is PID 1, the first process started by the kernel (normally `systemd`; see Part 2). If a parent exits first, its children are adopted by PID 1. A child that has finished but whose parent has not yet collected its exit status is a **zombie**; it consumes no resources except a table entry and disappears when the parent calls `wait`.

| Command | Purpose |
| --- | --- |
| `ps aux` or `ps -ef` | Snapshot of all processes. |
| `ps -o pid,ppid,stat,comm -p PID` | Selected columns for one process. |
| `top`, `htop` | Continuously updated view, sorted by resource use. |
| `pgrep NAME`, `pkill NAME` | Find or signal processes by name. |
| `uptime`, `free -h` | Load averages; memory and swap usage. |
| `nice -n 10 CMD`, `renice` | Start or change a process with lower priority (range -20 to 19; higher means lower priority). |

The `STAT` column of `ps` shows the state: `R` running, `S` sleeping and interruptible, `D` uninterruptible sleep (usually waiting for input or output), `T` stopped, and `Z` zombie. The directory `/proc/PID/` exposes details of each process, for example `cmdline`, `environ`, and `fd/` (open files).

A **signal** is a short asynchronous message sent to a process. A process may handle most signals with its own code, ignore them, or accept the default action. Two signals cannot be handled or ignored: `SIGKILL` and `SIGSTOP`.

| Signal | Number | Default action and typical use |
| --- | --- | --- |
| `SIGHUP` | 1 | Terminate; conventionally also "reload configuration" for daemons. |
| `SIGINT` | 2 | Terminate; sent by Ctrl-C. |
| `SIGQUIT` | 3 | Terminate with a core dump; sent by Ctrl-\\. |
| `SIGKILL` | 9 | Terminate immediately; cannot be caught. |
| `SIGTERM` | 15 | Terminate politely; the default of `kill`. Allows cleanup. |
| `SIGSTOP`, `SIGCONT` | architecture-dependent | Pause and resume a process. |

Signal numbers above 15 differ between processor architectures, so scripts should use names (`kill -TERM`, `kill -STOP`) rather than numbers. A process terminated by a signal reports the exit status 128 plus the signal number, so status 143 means `SIGTERM` and 137 means `SIGKILL`.

The recommended order for stopping a process is to send `SIGTERM`, wait a few seconds, and use `SIGKILL` only if the process remains. `SIGKILL` prevents cleanup: temporary files, locks, and unsaved data are left behind.

**Job control** lets an interactive shell manage several processes. A command followed by `&` runs in the **background**; `jobs` lists them, `fg` and `bg` move a job between foreground and background, and Ctrl-Z suspends the foreground job. Background jobs normally end when the terminal closes. The command `nohup CMD &` and the builtin `disown` detach a job from the terminal, although for long-running services a service manager or a terminal multiplexer (`tmux`) is more appropriate.

Within a shell script, `trap 'commands' SIGNAL` registers a handler. A common use is removing temporary files when the script is interrupted or terminated.

### Installing software

A **package manager** downloads software and its dependencies from a signed **repository**, installs it, and records the files so that they can be updated or removed cleanly. Installing software this way is preferred over downloading binaries by hand, because security updates then arrive through the same channel.

| Task | Debian family | Red Hat family |
| --- | --- | --- |
| Refresh the package index | `sudo apt update` | automatic with `dnf` |
| Install | `sudo apt install PKG` | `sudo dnf install PKG` |
| Upgrade all packages | `sudo apt upgrade` | `sudo dnf upgrade` |
| Remove | `sudo apt remove PKG` | `sudo dnf remove PKG` |
| Search | `apt search WORD` | `dnf search WORD` |
| Which package owns a file | `dpkg -S /path` | `rpm -qf /path` |

Distribution packages can lag behind upstream releases. Alternatives include language-specific managers (`pip`, `npm`, `cargo`), self-contained formats (Snap, Flatpak), and containers. Each trades convenience against control over versions and security updates.

### Shell scripts

A **shell script** is a text file of commands that the shell runs in sequence, with variables, conditions, loops, and functions. The first line, the **shebang**, names the interpreter: `#!/usr/bin/env bash` locates Bash through `PATH`. The file must have the execute bit (`chmod +x`) to be run as `./script.sh`, or it can be run as `bash script.sh`.

A defensive script begins with a safe prologue.

```bash
#!/usr/bin/env bash
set -euo pipefail          # stop on error, on unset variables, and on failure inside pipelines
IFS=$'\n\t'                # split words on newline and tab only

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT  # always clean up, even on error or interruption

usage() { echo "usage: $0 FILE" >&2; exit 64; }
[[ $# -eq 1 ]] || usage
[[ -r $1 ]] || { echo "error: cannot read '$1'" >&2; exit 66; }

if grep -q "ERROR" "$1"; then
  echo "errors found in $1"
else
  echo "no errors in $1"
fi

for f in /var/log/*.log; do      # loop over a glob
  [[ -e $f ]] || continue
  printf '%s\n' "$f"
done
```

The options in the first line change defaults that are hazardous in scripts. `-e` exits when a command fails, `-u` treats an unset variable as an error, and `-o pipefail` makes a pipeline fail if any stage fails rather than only the last. These options have documented exceptions (for example, commands tested in an `if` condition do not trigger `-e`), so they reduce risk but do not replace explicit checks of important commands.

Testing uses `[[ ... ]]` in Bash (for example `-f file`, `-d dir`, `-z string`, `-eq` for integers) and `case` for multi-way branches. Conventional exit statuses are 0 for success, 1 for general failure, 2 for misuse, 126 for a file that is not executable, 127 for a command that is not found, and 130 for termination by Ctrl-C. Values 64 to 78 follow the `sysexits.h` convention (64 for a usage error, 66 for an unreadable input file).

The tool **ShellCheck** analyzes scripts statically and reports quoting errors and portability problems. Running it on every script is inexpensive and catches the majority of common mistakes.

Scripts that must run on any POSIX system (for example `/bin/sh` on Debian, which is `dash`) cannot use Bash-specific features such as `[[ ]]`, arrays, and `&>`. The shebang should match the features used.

## When to use and when not to use

A shell script is a good tool for gluing existing programs together: starting processes, moving files, and passing text between commands. It becomes a poor tool when the task requires data structures, complex parsing, error handling across many cases, or testing at scale.

| Need | Preferable choice | Reason |
| --- | --- | --- |
| Run a handful of commands in order; automate deployment steps | Shell script | No dependencies; the commands already exist. |
| Quick, one-time text filtering | `grep`, `awk`, `sed` in a pipeline | Fast to write and verify interactively. |
| Parse JSON, YAML, or CSV with quoting rules | `jq`, `yq`, or a Python script | Text-pattern tools cannot parse nested or quoted structure reliably. |
| Logic with many branches, data structures, or unit tests | Python, or the project's main language | Maintainable, testable, and portable. |
| Scripts that must run on minimal systems | POSIX `sh` | Bash may be absent (Alpine images include BusyBox `ash`). |
| Frequent use on Windows without WSL | PowerShell, or a cross-platform language | Bash is not native to Windows. |

A rule of thumb is to rewrite a script in a general-purpose language when it exceeds roughly a hundred lines, requires associative data, or needs automated tests.

A graphical interface remains appropriate for tasks that are inherently visual or infrequent. The command line is most valuable where tasks are repeated, remote, or must be reproduced exactly.

## Hello World+

The Hello World+ exercise is a single script, `hello-linux.sh`, located in [`examples/linux-1/`](../../examples/linux-1/README.md). It runs ten scenarios in a temporary directory and removes everything afterwards: orientation, file operations, redirection and pipes, text tools, finding files, permissions, links, variables and quoting, processes and signals, and a small script with exit codes. It requires no elevated privileges.

```bash
cd examples/linux-1
bash hello-linux.sh
```

The expected result is a transcript of every command and its output, ending with the line "Tour complete." Reading the transcript beside the sections above is the intended way to use it. The script was run on Ubuntu 24.04 with Bash 5.2.21 and exited with status 0.

## Quick reference

### Navigation and files

| Task | Command |
| --- | --- |
| Current directory; change directory | `pwd`; `cd DIR`, `cd`, `cd -` |
| List with details, including hidden | `ls -lah` |
| Create nested directories | `mkdir -p a/b/c` |
| Copy a directory tree | `cp -r SRC DEST` |
| Move or rename | `mv OLD NEW` |
| Remove a directory tree (permanent) | `rm -r DIR` |
| Follow a log as it grows | `tail -f FILE` |
| Find files by name | `find . -name "*.txt"` |
| Search file contents recursively | `grep -rn "text" .` |
| Disk usage by directory | `du -sh *` |

### Permissions

| Octal | Symbolic | Typical use |
| --- | --- | --- |
| 644 | `rw-r--r--` | Ordinary files. |
| 600 | `rw-------` | Private files, for example SSH private keys. |
| 755 | `rwxr-xr-x` | Programs and directories. |
| 700 | `rwx------` | Private directories. |
| 1777 | `rwxrwxrwt` | Shared writable directory with the sticky bit (`/tmp`). |

### Redirection and processes

| Task | Command |
| --- | --- |
| Save output; append output | `cmd > f`; `cmd >> f` |
| Save both output and errors | `cmd > f 2>&1` |
| Discard output | `cmd > /dev/null 2>&1` |
| Run in background; last background PID | `cmd &`; `$!` |
| Find a process | `pgrep -a NAME` |
| Stop politely; force | `kill PID`; `kill -KILL PID` |
| Exit status of the last command | `$?` |

### Environment and identity

| Task | Command |
| --- | --- |
| Show the kernel; the distribution | `uname -r`; `cat /etc/os-release` |
| Show the user and groups | `id` |
| Show or set a variable | `echo "$VAR"`; `export VAR=value` |
| Locate a command | `type -a NAME` |
| Run a command as administrator | `sudo CMD` |

## Best practices and pitfalls

| Practice | Reason |
| --- | --- |
| Quote every variable expansion (`"$var"`). | Unquoted values are split at spaces and expanded as patterns, which breaks on unusual names and can delete the wrong files. |
| Preview destructive commands with `ls` or `echo` first. | Deletion and recursive changes cannot be undone. |
| Prefer `SIGTERM` over `SIGKILL`. | The process can release locks and write pending data. |
| Use the least privilege that works; avoid a permanent root shell. | A mistake then affects only what the account can reach. |
| Never set mode 777 to resolve a permission error. | It grants write access to every user; find the missing owner, group, or directory `x` bit instead. |
| Begin scripts with `set -euo pipefail` and run ShellCheck. | Failures surface early instead of producing silent, wrong results. |
| Use `mktemp` and a `trap` for temporary files. | Fixed names in `/tmp` are guessable and collide; the trap prevents leftovers. |
| Use `find -print0` with `xargs -0` for arbitrary file names. | Whitespace in names otherwise splits one name into several. |
| Install software from the distribution's repositories when possible. | Security updates then arrive with the system updates. |
| Do not pipe a downloaded script directly into a shell (`curl URL \| sh`) without reading it. | The script runs with the invoking user's rights and cannot be reviewed afterwards. |
| Keep configuration changes under version control or documented. | Servers then remain reproducible; see [Git and GitHub](git-github.md). |

Common pitfalls follow from the concepts above. A command works in the interactive shell but fails in a script because aliases and some startup settings are not loaded in non-interactive shells. A script works on one system and fails on another because the shebang selects `sh` but the script uses Bash features, or because the options of `sed -i`, `date`, or `stat` differ between GNU and BSD versions. A change to `PATH` or an exported variable seems to have no effect because it was made in a child process or in a script that was executed rather than sourced. A `cron` job or service fails because it runs with a minimal environment and a different working directory.

## Decision guide

| Question | If yes | If no |
| --- | --- | --- |
| Must the link survive moving the target, or cross filesystems or point to a directory? | Use a symbolic link (`ln -s`). | A hard link keeps the data alive until all names are removed. |
| Does a process ignore `SIGTERM` after a reasonable wait? | Send `SIGKILL`, and then look for the cause. | Wait; the process may be cleaning up. |
| Is a file readable by the owner only? | Use 600 (files) or 700 (directories). | Use 644 (files) or 755 (directories) for shared read access. |
| Does the task need structured data, tests, or more than about a hundred lines? | Use Python or the project's language. | A shell script is appropriate. |
| Does the pipeline process file names from untrusted or arbitrary sources? | Use `-print0` with `xargs -0`, or a `while read -r -d ''` loop. | A simple `for f in *` loop with quoted `"$f"` suffices. |
| Does the program need to survive logout? | Use a service manager (Part 2) or `tmux`. | Run it in the foreground or with `&`. |

## Glossary

| Term | Definition |
| --- | --- |
| Absolute path | A path that begins at the root directory `/`. |
| Builtin | A command implemented inside the shell, such as `cd`. |
| Daemon | A background process that provides a service, usually started at boot. |
| Distribution | A packaged collection of the kernel, user-space software, and a package manager. |
| Exit status | The integer returned by a finished command; 0 means success. |
| Glob | A pattern such as `*.txt` that the shell expands into file names. |
| Inode | The structure that stores a file's metadata and the location of its data. |
| Kernel | The core program that manages hardware, memory, processes, and files. |
| Mount | The act of attaching a filesystem to a directory in the tree. |
| Pipe | A connection that passes one command's output to the next command's input. |
| Process | A running instance of a program, identified by a PID. |
| Shell | A program that reads commands and starts other programs. |
| Signal | An asynchronous message sent to a process. |
| Symbolic link | A file that stores the path of another file. |
| umask | The mask that removes permission bits from newly created files. |
| Zombie | A finished process whose parent has not yet read its exit status. |

## Related topics

Related documents are listed here with their relation to this document. Topics are linked only when their documents exist.

- Used with: [Git and GitHub](git-github.md) (version control from the command line).
- Continued by: Linux, Part 2 (planned): networking, services with systemd, SSH, and security.
- Builds on this document: Nginx and Apache HTTP Server (planned), and CI/CD (planned).

## Resources

| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| [Linux man-pages](https://man7.org/linux/man-pages/) | Official reference | Exact behavior of commands, system calls, and file formats | All |
| [GNU Bash Reference Manual](https://www.gnu.org/software/bash/manual/) | Official reference | Quoting, expansion, and scripting rules | Intermediate |
| [Filesystem Hierarchy Standard](https://refspecs.linuxfoundation.org/fhs.shtml) | Specification | The purpose of each standard directory | Beginner to intermediate |
| [Linux kernel documentation](https://docs.kernel.org/) | Official documentation | Kernel interfaces such as `/proc` and `/sys` | Advanced |
| [The Linux Command Line (Shotts)](https://linuxcommand.org/tlcl.php) | Free book | A complete, patient introduction to the shell | Beginner |
| [ShellCheck](https://www.shellcheck.net/) | Static analysis tool | Finding quoting and portability errors in scripts | All |

## Action items

Ordered from quickest to most demanding. Each item states the outcome by which completion can be judged.

- [ ] **Identify your environment.** Run `uname -r`, `cat /etc/os-release`, and `echo "$0"`. Outcome: you can state the kernel version, the distribution release, and the shell in use, and explain which layer each belongs to.
- [ ] **Run the exercise.** Execute `hello-linux.sh` and read the transcript beside the matching sections. Outcome: the line "Tour complete." appears, and you can state what each of the ten scenarios demonstrated.
- [ ] **Tour the hierarchy.** List `/etc`, `/var/log`, `/usr/bin`, and `/proc/self`, and use `df -h` and `findmnt`. Outcome: you can name the purpose of ten standard directories and identify which filesystems are mounted where.
- [ ] **Build a pipeline.** Using a log file or the output of `ls -l /usr/bin`, produce a ranked count of the most common values in one column with `cut`, `sort`, `uniq -c`, and `head`. Outcome: a correct top-five list that you can verify by hand on a small sample.
- [ ] **Predict permissions.** For modes 640, 750, 4755, and 1777, write the symbolic form and who can read, write, and execute; confirm with `chmod` and `ls -l` on test files. Outcome: all four predictions match the observed output.
- [ ] **Diagnose a denial.** Create a directory with mode 600, put a file in it, and explain why access fails for a file whose own mode is 644. Outcome: a written explanation that names the missing directory `x` bit, and the `chmod` command that fixes it.
- [ ] **Control a process.** Start `sleep 300 &`, find it with `pgrep`, stop it with `SIGTERM`, and read its exit status with `wait`. Repeat with `SIGKILL`. Outcome: statuses 143 and 137 observed, with the difference explained.
- [ ] **Write a defensive script.** Write a script that takes a directory, counts the files of each extension, creates its temporary files with `mktemp`, cleans up with a `trap`, validates its arguments, and passes ShellCheck without warnings. Outcome: the script returns status 64 for wrong usage, 66 for an unreadable directory, and 0 otherwise.
