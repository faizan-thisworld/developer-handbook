# Contributing

Contributions are welcome when they follow the rules below. The rules exist to keep every document accurate, original, and focused on the reader's learning.

## What to contribute

| Contribution | Process |
| --- | --- |
| Correction (error, outdated version, broken link) | Open a correction report, or submit a pull request that includes the source. |
| Improvement to an existing document | Open an issue describing the change, then submit a pull request. |
| Improvement or fix to an example or script | Submit a pull request that states how it was run. |
| New topic | Open an issue first. A topic is accepted only if it fits a track in `topics.yml` and can meet the one-sitting limit. |

Pull requests that rewrite large parts of a document without prior discussion cannot be reviewed effectively and may be declined.

## Rules

1. **Follow [`STYLE.md`](STYLE.md).** It defines the language, structure, callouts, and resource conventions.
2. **Verify against official sources.** Every version number, command, and configuration key must be checked against the official documentation. State the sources in the pull request. Update `versions` and `last_verified` in the front matter.
3. **Write original prose.** Paraphrase and link; do not copy text from books, documentation, articles, or other repositories.
4. **Keep the reader focused.** Content must serve the stated learning objectives. Advertising, sponsorship, affiliate or tracking links, promotion of products or services, badges, emojis, calls to follow or subscribe, and off-topic digressions are not accepted.
5. **Test what runs.** Code in `examples/` must run as documented. State the versions used.
6. **Do not include secrets or personal data** in any file, example, or commit.
7. **Run the checks locally** before opening a pull request:

   ```bash
   pip install -r scripts/requirements.txt
   python scripts/validate_frontmatter.py
   python scripts/build_graph.py
   ```

   Commit the files that `build_graph.py` regenerates.
8. **Keep one purpose per pull request**, and write a description that states what changed, why, and how it was verified.

## Commit messages

Commit messages follow the Conventional Commits format, so that history stays readable and a changelog can be derived from it:

```text
<type>(<scope>): <summary in the imperative, at most 72 characters>

<optional body explaining why the change was made>

Signed-off-by: Your Name <you@example.com>
```

| Type | Use |
| --- | --- |
| `docs` | Adding or changing a document (scope: the topic slug, for example `docs(git-github)`) |
| `fix` | Correcting an error in a document, example, or script |
| `feat` | A new capability in tooling or examples |
| `ci` | Workflow changes |
| `chore` | Maintenance, registry updates, dependency bumps |

## Licensing and sign-off

Contributed prose is licensed under CC BY 4.0 and contributed code under the MIT License, as described in [`LICENSE-DOCS.md`](LICENSE-DOCS.md) and [`LICENSE`](LICENSE). By contributing, you confirm that you have the right to submit the work under these licences, in accordance with the [Developer Certificate of Origin](https://developercertificate.org/). Sign off each commit with `git commit -s` to record this.

## Review

Maintainers review for accuracy, originality, adherence to the style guide, and focus. Automated checks must pass before merging. Reviewers may ask for sources, and a contribution that cannot be verified is not merged. All participants are expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
