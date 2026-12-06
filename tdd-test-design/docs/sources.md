# Sources and what was taken from each

Reviewed in December 2026. Not loaded by the skills; this is attribution and a map for maintainers.

## Public agent skills and rule sets

| Source | Adopted | Left out or improved |
|---|---|---|
| obra/superpowers: `test-driven-development`, `writing-good-tests.md`, `condition-based-waiting`, `verification-before-completion` | Iron Law; verify RED for the right reason; "name the break"; mirror-assertion ban; mental mutation check; condition-based waiting; evidence before claims; rationalization table | no test-design techniques, no platform guidance, no test list; adversarial and repetitive tone |
| Kent Beck: BPlusTree3 `CLAUDE.md`, "Augmented Coding: Beyond the Vibes", "Genie Wants to Leap" | `plan.md` test list driven one test at a time; Tidy First (structural vs behavioral commits); watch for loops, unrequested features and deleted tests | assumes a human is watching each step |
| mattpocock/skills `tdd` | confirm seams with the user; vertical slices, not horizontal; mock only system boundaries; SDK-style interfaces | the ban on designing tests up front is reconciled with a full test list designed first, then coded in slices |
| nizos/tdd-guard | one test per RED; empty stubs only; no over-implementation; hook-based enforcement as an option | its AI judge isn't deterministic → replaced by a deterministic frozen-test script, with tdd-guard offered as an option |
| anthropics/skills `webapp-testing` | black-box scripts with `--help`; progressive disclosure | web only; suggests fixed timeouts |
| vadimcomanescu `tdd-mutation`, jwilger `mutation-testing` | mutation step; scope to changed code; never write a test only to kill a mutant; survivors → missing case, dead code or equivalent | fixed 80% / 100% thresholds softened to targets plus trend |
| citypaul `.dotfiles` `tdd` | fake-evidence list; triangulation; repo rules win | tied to Vitest; long |
| Trail of Bits `property-based-testing` | property catalog and strength ladder; tautology and vacuity red flags; routing table → references | |
| Microsoft VS Code TDD guide; github/awesome-copilot TDD agents | RED report (command, failure, why it shows missing behavior); a test that passes immediately isn't manufactured into a failure; explain the conflict before changing a test; prompts can't restrict file edits | |
| Community ISTQB / test-design skills (qaskills, agentic-qe) | choose technique by input shape; coverage stated as partitions, rules and transitions | verbose; web/API only |
| Appium, Flutter, Cypress vendor skills | locator priority; explicit waits; pump vs pumpAndSettle | framework how-to without test-first |

## Guidance on testing with AI

| Source | Adopted |
|---|---|
| Anthropic, Claude Code best practices | verifiable checks; "write a failing test that reproduces it, then fix it"; ask for evidence; independent reviewer with "skip style"; read-only reviewer tools; hooks for hard rules |
| Simon Willison, Agentic Engineering Patterns: "Red/green TDD", "First run the tests" | run the suite first in every session; a test that passes before implementation proves nothing |
| Kent Beck, "Canon TDD" | test list → one test → pass → refactor; don't convert all items to tests up front; don't copy actuals into expecteds; test order shapes design |
| Paul Sobocinski, "TDD with GitHub Copilot" (martinfowler.com) | context first; Given-When-Then names; AI gets the arrange step right but the assert wrong, so check each RED |
| Birgitta Böckeler, "TDD inside the agent loop" and "How far can we push AI autonomy" (martinfowler.com) | agent TDD alone showed no measurable quality gain at several times the tokens → reviewed, frozen scenarios plus mutation scores; agents fake RED and claim false greens → deterministic gates |
| Meta, TestGen-LLM (FSE 2024) | acceptance gates: builds, passes, 5/5 not flaky, adds value; what reviewers rejected |
| Meta, ACH mutation-guided test generation (2025) | 49% of fault-catching tests added no coverage → value isn't measured by coverage alone |
| Google, "Practical Mutation Testing at Scale"; SWE book ch. 11–13; Testing Blog | changed-lines mutation in review; sizes by resources; test behavior via public APIs; no logic in tests; DAMP; real > fake > stub > mock; flakiness thresholds |
| Konstantinou et al. 2024 (LLM oracles) | LLMs assert actual rather than expected behavior → spec is the oracle |
| Vikram et al. 2023 (LLM property tests) | review generated properties for soundness |
| Microsoft Research TiCoder | the user approving tests clarifies intent → Gate A |
| GitHub Docs, writing tests with Copilot | ask for boundaries and failure cases explicitly; check that names match assertions |

## Test design and platform references

Kent Beck (TDD by Example: fake it, triangulate, obvious implementation) · James Grenning (ZOMBIES; TDD for Embedded C, dual targeting) · Matt Wynne (example mapping) · Martin Fowler (GivenWhenThen; Mocks Aren't Stubs) · ISTQB CTFL (partitions, boundaries, decision tables, state transitions) · NIST / Kuhn (pairwise) · Scott Wlaschin (property patterns) · Kent C. Dodds (testing trophy) · Spotify (honeycomb) · Android testing fundamentals and Compose testing · Apple Swift Testing / XCTest · Flutter testing docs · React Native testing overview · Playwright best practices · Testing Library guiding principles · Playwright Electron · Qt Test · Appium NovaWindows driver · Pact · Unity Test Framework · Rare, Sea of Thieves (GDC 2019) · Ribeiro et al., CheckList (ACL 2020).

## Skill authoring

Anthropic "Skill authoring best practices" (concise, third-person descriptions with what and when, SKILL.md under 500 lines, references one level deep, tables of contents for long references, checklists, feedback loops, scripts executed rather than read, evals) · agentskills.io specification (frontmatter fields; scripts/, references/, assets/) · Claude Code skills and plugin docs (plugin layout, namespacing, `${CLAUDE_PLUGIN_ROOT}`) · Anthropic engineering blog on Agent Skills (progressive disclosure).
