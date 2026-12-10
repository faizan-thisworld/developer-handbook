# Developer Handbook

A structured set of reference documents for software developers. Every document introduces its topic for a beginner, covers the topic comprehensively, can be read in a single sitting, and closes with concrete actions. Each document records the versions it covers and the date on which it was last verified against official sources.

## How to use this handbook

1. Choose a topic from the index below. The tracks are ordered from foundations to professional practice, but each document is self-contained.
2. Read the **Currency** section first. It states the versions covered and when the content was last verified.
3. Use the **Quick reference** section for later lookups, and the **Hello World+** section for a broad, runnable first contact with the topic (code lives in [`examples/`](examples/)).
4. Follow the **Related topics** links, or consult the [knowledge graph](graph/GRAPH.md), to see how topics connect.
5. Finish with the **Action items** at the end of each document.

## Topics

Status legend: `planned` (not yet written), `draft`, `review`, `published`.

<!-- TOPICS:START -->
### Foundations

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| [Linux, Part 1: Shell, Files, Permissions, and Processes](docs/01-foundations/linux-1.md) | tool | draft | 2026-12-10 |
| Linux, Part 2: Networking, systemd, SSH, and Security | tool | planned | - |
| [Git and GitHub](docs/01-foundations/git-github.md) | tool | draft | 2026-12-10 |
| SQL | language | planned | - |
| REST APIs | theory | planned | - |

### Languages

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| Advanced JavaScript | language | planned | - |
| TypeScript | language | planned | - |
| PHP | language | planned | - |
| Python | language | planned | - |
| Java | language | planned | - |
| Kotlin | language | planned | - |

### Runtimes and Frameworks

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| Node.js | framework | planned | - |
| [Express](docs/03-runtimes-frameworks/express.md) | framework | draft | 2026-12-10 |
| Laravel | framework | planned | - |
| [React](docs/03-runtimes-frameworks/react.md) | framework | draft | 2026-12-10 |
| Angular | framework | planned | - |
| React Native | framework | planned | - |

### Data and Infrastructure

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| [MongoDB](docs/04-data-infrastructure/mongodb.md) | tool | draft | 2026-12-10 |
| Apache HTTP Server | tool | planned | - |
| Nginx | tool | planned | - |
| CI/CD | tool | planned | - |
| Cloudflare and Workers | tool | planned | - |

### Architecture and AI

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| Data Structures and Algorithms | theory | planned | - |
| System Design | theory | planned | - |
| AI Agent Usage | tool | planned | - |
| Retrieval-Augmented Generation (RAG) | theory | planned | - |
| Knowledge Graphs | theory | planned | - |

### Professional Practice

| Topic | Profile | Status | Last verified |
| --- | --- | --- | --- |
| Best Practices for Developers | practice | planned | - |
| Work-Life Balance | practice | planned | - |
| Staying Up to Date | practice | planned | - |
| Communication Skills | practice | planned | - |
| Knowledge Seeking | practice | planned | - |
| Professional Ethics and Conduct | practice | planned | - |
<!-- TOPICS:END -->

## Repository layout

```text
docs/        Reference documents, grouped by track
examples/    Runnable Hello World+ projects, one folder per topic
graph/       Generated knowledge graph (Mermaid and JSON)
scripts/     Validation, graph generation and staleness tooling
topics.yml   Registry of topics, tracks, profiles and planned relations
STYLE.md     Writing and structure conventions
```

## Working on the handbook

```bash
pip install -r scripts/requirements.txt
python scripts/validate_frontmatter.py   # validate documents against the template rules
python scripts/build_graph.py            # regenerate the graph files and this index
```

New documents start from [`docs/_template.md`](docs/_template.md) and follow [`STYLE.md`](STYLE.md). Continuous integration validates structure, formatting and links on every pull request, and a scheduled workflow opens an issue when a document has not been re-verified for 180 days.

## Contributing

Contributions are welcome when they follow the rules in [`CONTRIBUTING.md`](CONTRIBUTING.md): official sources for every fact, original prose, adherence to [`STYLE.md`](STYLE.md), tested examples, and content that keeps the reader focused on learning. New topics are discussed in an issue first. Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).

## Corrections

Errors, outdated statements and broken links are welcome. Open a correction report from the repository's Issues tab.

## Licence

Prose is licensed under [CC BY 4.0](LICENSE-DOCS.md). Code is licensed under the [MIT License](LICENSE).
