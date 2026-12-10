# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Relations that referred to `linux` now refer to `linux-1` (Git and GitHub, CI/CD) or `linux-2` (Apache, Nginx); the Git and GitHub document links to Part 1.

### Added

- Document "React" (React 19.3.1) with its Hello World+ example (`examples/react/`).
- Document "Express" (Express 5.3.0) with its Hello World+ example (`examples/express/`).
- Document "Linux, Part 1: Shell, Files, Permissions, and Processes" (`linux-1`) with its Hello World+ example (`examples/linux-1/`).
- Topic "Linux" split into two numbered parts in the registry: `linux-1` (written) and `linux-2` (planned).
- Pilot document "Git and GitHub" with its Hello World+ example (`examples/git-github/`).
- Topic "Cloudflare and Workers" registered in the registry (planned).
- Commit message convention in `CONTRIBUTING.md`.
- Contribution guidelines (`CONTRIBUTING.md`), code of conduct, and reader-focus rules in `STYLE.md`.
- Repository skeleton: topic registry, document template, style guide, validation and graph tooling, continuous integration and staleness workflows (GitHub Actions on current Node 24 majors).
- Document "MongoDB" (MongoDB Server 9.0, Node.js driver 7.10.0) with its Hello World+ example (examples/mongodb/).