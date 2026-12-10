# Style guide

This guide defines how handbook documents are written and structured. Where a topic genuinely requires a different approach, adjust the document and record the reason in the pull request.

## 1. Purpose and audience

Each document is a reference that a reader can finish in one sitting (20 to 45 minutes, roughly 4,000 to 9,000 words) and later use for quick lookup. The introduction assumes a beginner; the body proceeds from foundational to advanced material. A topic too large for the limit is split into numbered parts, for example `dsa-1` and `dsa-2`, each registered in `topics.yml`.

## 2. Language

- Use academic English: a formal, impersonal register, precise terminology, and claims that can be verified.
- Use US spelling consistently.
- Do not use contractions, idioms, rhetorical questions or promotional wording.
- Define every technical term at first use. Follow each abstract definition with a short concrete example.
- Hedge only where uncertainty is real, and then say what is uncertain.
- Prefer short, direct sentences. Prefer tables and lists for comparisons and procedures.
- Documents carry no author attribution and make no statements about personal experience or about how the document was produced. Write in the impersonal voice ("A common mistake is...").

## 3. Focus

The handbook exists to help the reader learn. Nothing in a document may compete with that purpose.

- Every section serves a stated learning objective. Digressions are removed, or reduced to a single link in Resources.
- No advertising, sponsorship, affiliate or tracking links, product or service promotion, badges, emojis, humor that interrupts the explanation, or calls to follow or subscribe.
- At most one callout per section, and at most six resources per document.
- Inline external links appear only where they verify a claim or a version; all other references belong in Resources.
- Related topics are limited to the relations declared in the front matter (at most six). Link a related topic only when its document exists; otherwise name it as planned.
- Each document opens with learning objectives (a numbered list inside the Introduction) and closes with Action items that test them.

## 4. Document structure

Every document starts from `docs/_template.md` and contains the sections below, in this order. Section names are validated by `scripts/validate_frontmatter.py`. Topic-specific sections (for example a section on a hosting platform) may be inserted after Core concepts.

| Section | Required | Content |
| --- | --- | --- |
| Currency | always | Versions covered, last verified date, links to official release notes. |
| Introduction | always | What the topic is, why it exists, where it fits. Written for a beginner. |
| Concept map | always | A Mermaid diagram of the topic's main parts and their relations. |
| Core concepts | always | Ordered from foundational to advanced, with precise definitions. |
| When to use and when not to use | except `practice` profile | Trade-offs and alternatives. |
| Hello World+ or Worked example | per `kickstart` in `topics.yml` | A broad first contact with the topic (see section 11). |
| Quick reference | always | Commands, syntax, tables or checklists for fast lookup. |
| Best practices and pitfalls | always | Recommended practice and common mistakes, each with a reason. |
| Decision guide | optional | A table or flow for choosing between options. |
| Glossary | optional | Use for terminology-dense topics. |
| Related topics | always | Typed, relative links that mirror the `related` front matter. |
| Resources | always | Pinned, annotated resources (see section 9). |
| Action items | always | The closing actions (see section 12). |

## 5. Profiles

The `profile` field in `topics.yml` selects the emphasis of a document.

| Profile | Applies to | Emphasis |
| --- | --- | --- |
| tool | Git, Linux, Nginx, CI/CD | Commands, configuration, troubleshooting. |
| language | PHP, Python, SQL, Kotlin | Syntax summary, idioms, ecosystem, tooling. |
| framework | Laravel, React, Express | Architecture, conventions, lifecycle, project layout. |
| theory | DSA, System Design, RAG | Definitions, complexity or trade-off tables, worked examples. |
| practice | Best practices, ethics, communication | Frameworks, scenarios, checklists, with little or no code. |

## 6. Callouts

Use GitHub alert syntax, which Obsidian also renders. Use callouts sparingly: at most a few per section.

```markdown
> [!NOTE]
> **Key idea.** The single most important point of a section.

> [!TIP]
> A practical shortcut or recommendation.

> [!IMPORTANT]
> Information required for correct use.

> [!WARNING]
> A common mistake or a behavior that changed between versions (label it **Version note**).

> [!CAUTION]
> Risk of data loss, security exposure or irreversible action.
```

## 7. Code

- Fence every code block and declare its language.
- Keep examples minimal, complete and runnable. State the versions they were run against.
- Never include credentials, tokens or real personal data. Use obvious placeholders.
- Examples that live in `examples/` must run exactly as the document describes.

## 8. Currency and verification

- Record covered versions in the `versions` front matter and in the Currency section.
- Cover the current stable release and, where relevant, the current long-term support release.
- Verify every version number, command and configuration key against official documentation before setting `last_verified`.
- Mark behavior that differs between releases with a **Version note** callout.

## 9. Resources

- List official documentation first, then at most a few high-quality books, courses or references.
- Annotate every entry with its type, what it is best for, and its level.
- Prefer stable, freely accessible URLs. Avoid resources that are abandoned or accessible only behind a paywall unless nothing comparable exists.

```markdown
| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| Official documentation | Reference | Authoritative detail | All |
```

## 10. Copyright and originality

- Write all prose in original words. Paraphrase external sources and link to them.
- Quote only short passages, with attribution and a link.
- Create diagrams and examples originally. Do not copy code from sources whose licence is incompatible with MIT.

## 11. Hello World+

A Hello World+ is a small, deliberately broad project that touches each major concept of the topic once, without depth. It has a stated goal, prerequisites, numbered steps, the expected output, and a pointer to the document sections that treat each concept in depth. Its code lives in `examples/<slug>/` (copy `examples/_template/`). For `worked-example` topics (for example DSA and System Design), a single fully solved problem or design replaces the runnable project.

## 12. Action items

Close every document with concrete actions the reader can perform: a checklist, short exercises, or a mini-project, ordered from quickest to most demanding. Each item states its expected outcome so the reader can tell when it is complete.

## 13. Linking and the knowledge graph

- Declare relations in the `related` front matter using the vocabulary `depends-on`, `extends`, `part-of`, `used-with`, `alternative-to`.
- Mirror them in the Related topics section with relative Markdown links (not wikilinks), so that GitHub and Obsidian both resolve them.
- Run `python scripts/build_graph.py` after changing front matter or `topics.yml`. CI fails if the generated files are out of date.
