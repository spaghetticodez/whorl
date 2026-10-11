# WHORL 1.0 release contract

This is a readiness ledger for a future WHORL 1.0 release. It is not release notes and does not claim that 1.0 exists, passed acceptance, or is approved for publication. The tracked manifest remains 0.6.0 and configuration schema version remains 1.

## Current verdict

Do not release 1.0. The broad local portable, lifecycle, and isolated host-QML gates passed at `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636`. S1 and S2 were then corrected and independently re-reviewed as `PASS_CORRECTIONS` at exact code commit `73a9695c6237b5f88f15485283358b7aba04a561`; focused and extracted correction suites passed, but this does not constitute a final-candidate or product approval. The ledger reconciliation is not part of that reviewed commit, no final candidate has been regenerated from a clean reconciled source commit, and the supported host path, real UI/input/launch/display behavior, outsider beta, distribution route, support channel, signing identity, and publication are not accepted.

## Mandatory findings

| Priority | Finding | Current status | Required before 1.0 |
|---|---|---|---|
| P0 | Fast typing could activate the previous result | Implemented locally with synchronous ranking; cumulative and real-input acceptance pending | Exact-candidate portable and live rapid-input gates |
| P0 | Desktop IDs differing by punctuation or case could collapse | Implemented locally with exact identity and suffix-only `.desktop` folding | Cumulative, Qt, and catalog acceptance |
| P0 | Unicode names and queries could disappear | Implemented locally and characterized in Node/Qt | Exact-candidate live Unicode input; IME remains out of scope unless separately accepted |
| P0 | App/action collision identity disagreed with app identity | Implemented locally | Cumulative acceptance and visible warning check |
| P0 | Structurally invalid or unsupported-version config could replace preferences | Model fix and installed-equivalent watched config/history/save-race tests implemented locally | Cumulative exact-candidate host gate and review |
| P0 | Preferred scoped launch path and constrained fallback are not accepted live | Read-only host trace found the scoped facade; live functionality remains NOT RUN | Native, Flatpak, and approved Terminal=true acceptance through supported provider, or owner-approved narrower scope |
| P0 | Current real UI/input/launch acceptance is incomplete | NOT RUN for the candidate | Reviewed exact-SHA captures and scenario receipts |
| P1 | Copied installs lacked documented recovery tools | Implemented locally with separate runtime allowlist | Cumulative lifecycle and extracted-artifact tests |
| P1 | Source bundles lacked matching test fixtures | Implemented locally with separate source allowlist | Cumulative reproducibility and extracted-source tests |
| P1 | Release checks encoded private 0.6 assumptions | Implemented locally without changing historical releases | Exact-candidate identity gate |
| P1 | Reset backup naming could collide | Implemented locally with unique private backup | Cumulative lifecycle gate |
| P1 | Failed install could lose the prior payload | Bounded rollback/quarantine implemented locally | Cumulative fault-injection gate and recovery review |
| P1 | Public config documentation omitted pins and aliases | Documented in the local 1.0 preparation | Example/schema/model validation |
| P1 | Distribution, authentication, vulnerability reporting, and support are undecided | S1 signing finalization and S2 blank-issue intake are CLOSED at independently reviewed commit `73a9695`; owner decisions remain blocked | Approve the distribution route, proven private reporting channel, release authentication/key policy, and finite support scope |
| P1 | Compact/scaled/mixed-monitor/theme/font/icon compatibility is unestablished | NOT RUN | Written tested tuples and reviewed real-QML captures |

An unresolved advertised P0/P1 behavior blocks release. Priority is ordering, not permission to waive evidence.

## Scope contract

DECIDED:

- Platform claims are limited to exact tested tuples. The intended starting tuple is Omarchy 4.0.4, Quickshell 0.3.1, and the tested Hyprland Lua stack; this is not yet a 1.0 PASS.
- Features stay within application search/ranking/Archimedean spiral, pin/hide/copy, two-step Escape, typed URL/theme actions, JSON configuration, and focused/numeric output selection.
- The complete catalog is searchable; at most 40 ranked nodes are rendered. `pinned` also accepts at most 40 unique exact IDs. Hidden IDs and aliases do not broaden the render cap.
- Unicode app names and queries are supported by the model. Full localization, grapheme-aware deletion, dead keys, and IME composition are not advertised without separate testing.
- Configuration schema stays version 1. The deprecated `behaviour.clearFilterOnEscapeFirst` field is accepted but has no effect; Escape always clears a query before closing.
- No default keybinding is installed. `SUPER+SPACE` remains the Omarchy menu; the helper's optional chord is `SUPER+CTRL+ALT+SPACE`.
- Application launch remains the scoped `appLibrary` or typed `DesktopEntry.execute()` fallback. Raw desktop `Exec`/command data is never read or dispatched. The fallback is constrained because Quickshell 0.3.1 ignores terminal execution and field codes.
- Actions remain only `url` and `omarchy-theme`, converted to fixed program/argv. There is no custom-command or shell action.
- `behaviour.monitor: "primary"` means the first enumerated output (`screens[0]`) in config version 1; it is not a proven compositor primary. `focused` is the default.
- No analytics, update daemon, stored secret, background network activity, root write, sandbox claim, or credential integration.
- Direct source execution is not a supported installation mode. Use a reviewed Omarchy-managed checkout or the install helper's allowlisted copied runtime so private file/directory modes are established.

BLOCKED: owner decision:

- Distribution: reviewed existing history versus a sanitized public repository/snapshot; the current repository remains private.
- Signing: dedicated OpenPGP key, independently communicated full fingerprint, and approval to sign/tag. Checksums alone are not publisher authentication.
- Public vulnerability reporting channel and finite support policy. Do not invent an address or promise a response target.
- Whether any IME composition support is in 1.0 scope. Current documentation makes no IME claim.
- Whether to change the misleading `primary` token in a future config version. For version 1 it is documented as first enumerated output.

Dependent public-release, signed-release, public-support, IME, and true-primary gates remain blocked until those decisions and their evidence exist.

## Evidence ledger

| Gate | Exact commit | Environment | Command/scenario | Evidence path | Reviewer | Result |
|---|---|---|---|---|---|---|
| Portable | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | Node 26.7.0; local source and extracted scratch archive | 67-test cumulative gate; SVG geometry; validators; source-bundle membership, reproducibility, checksum, and extracted-source tests | `.hermes/evidence/v100/local-integration.md` | developer integration; security reproduced sensitive subsets | PASS — LOCAL ONLY |
| Host QML | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | Quickshell 0.3.1; Qt/qmllint 6.11.2; isolated temp HOME/offscreen | ConfigStore, ProcessStart, and model runtime 5/5; qmllint exit 0; plugin validation exit 0 | `.hermes/evidence/v100/local-integration.md`; `.hermes/evidence/v100/host-tests.txt` | developer integration; earlier ops characterization | PASS — ISOLATED ONLY; full cache-warmup corruption path NOT RUN |
| Lifecycle | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | mocked Omarchy commands and temp HOME | copied/managed install, failure injection, rollback, reset, uninstall, purge, and XDG tests | `.hermes/evidence/v100/local-integration.md`; `.hermes/evidence/v100/security-local.md` | developer integration; independent security reproduction | PASS — FIXTURES ONLY; live managed lifecycle NOT RUN |
| UI/input | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | model/Node coverage only | stale-target regressions pass; real keyboard, pointer, wheel, focus, feedback, animation, and captures | `.hermes/evidence/v100/local-integration.md` | pending independent visual reviewer | NOT RUN LIVE |
| Launch/actions | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | read-only Omarchy 4.0.4 host trace plus model tests | scoped facade statically traced; native, Flatpak, Terminal=true, URL, and theme acceptance | `.hermes/evidence/v100/ops-local.md` | ops characterization only | PARTIAL — LIVE FUNCTIONALITY NOT RUN |
| Displays/themes | `5ae32bcb7e45b1f94d8e48ad7cd2a03dac227636` | fixture-owned absolute SVG only | compact/scaled/mixed-output/theme/font/icon captures | `.hermes/evidence/v100/ops-local.md` | pending independent visual reviewer | NOT RUN LIVE |
| External beta | pending frozen candidate | pending two non-maintainer testers | README-only install/use/update/recovery/uninstall and soak | pending `.hermes/evidence/v100/beta/` | pending | NOT RUN |
| Release/security corrections | `73a9695c6237b5f88f15485283358b7aba04a561` | exact commit export; disposable synthetic Git/gpg/mv fixtures only | focused signing/privacy/source-bundle 10/10; independent collision/finalization probes 3/3; two byte-identical exports; extracted focused suite 10/10 | `.hermes/evidence/v100/security-corrections.md`; `.hermes/evidence/v100/security-rereview.md` | independent security | PASS_CORRECTIONS — S1 MEDIUM CLOSED; S2 LOW CLOSED; not final-candidate or 1.0 approval |

Historical local receipts under `.hermes/evidence/v100/` are inputs to review, not release payload and not automatic PASS entries. Each row must name the exact frozen commit and an independent reviewer before it can become PASS.

## Plan task ledger

| Task | Status | Boundary |
|---|---|---|
| 1 Release contract/ledger | UPDATED locally | Ledger reconciles broad receipts at `5ae32bc` and correction re-review at `73a9695`; this docs change remains outside the reviewed code commit and needs authorized explicit-path integration |
| 2 Unicode-safe search | IMPLEMENTED and locally verified | Live Unicode input acceptance pending |
| 3 Exact desktop identity | IMPLEMENTED and locally verified | Live provider catalog acceptance pending |
| 4 App/action collision identity | IMPLEMENTED and locally verified | Live visible warning acceptance pending |
| 5 Last-good structural/version handling | IMPLEMENTED and locally verified | Full launcher cache-corruption warmup remains pending |
| 6 Synchronous input | IMPLEMENTED locally | Real rapid input acceptance pending |
| 7 Copied runtime tools | IMPLEMENTED and fixture-verified | Live copied/managed lifecycle pending |
| 8 Unique reset backup | IMPLEMENTED and fixture-verified | Live lifecycle pending |
| 9 Complete source bundle/CI | IMPLEMENTED and correction-focused verified | Exact-commit exports and extracted focused regressions passed at `73a9695`; full cumulative gate and final candidate rebuild remain pending |
| 10 Qt/runtime persistence | IMPLEMENTED and isolated-host verified except complete cache-corruption warmup | Live source-direct mode remains unsupported |
| 11 Provider/monitor compatibility | PARTIAL investigation | Live provider functionality, app classes, outputs, and true-primary semantics not accepted |
| 12 Real UI/input/visual quality | DEFERRED — approval required | Live desktop takeover/captures NOT RUN |
| 13 Latency/idle cost | PARTIAL characterization | Model timings are not input readiness; exact-candidate live budget NOT RUN |
| 14 Recovery/upgrade/uninstall | IMPLEMENTED and fixture-verified | Live managed lifecycle pending |
| 15 Distribution/signing/support | PARTIAL — S1/S2 CLOSED | Signing finalization and blank-issue closure passed independent correction review at `73a9695`; route/key/fingerprint/private channel/support decisions remain blocked |
| 16 Onboarding/config/contribution docs | IMPLEMENTED locally; S2 CLOSED | Blank issues are disabled and portable policy coverage passed; screenshot, approved public links, route-specific copy, and final review remain pending |
| 17 Release identity/RC gate | IMPLEMENTED locally | Manifest intentionally remains 0.6.0; no RC publication |
| 18 Outsider beta/freeze | DEFERRED — approval and testers required | Two testers and proposed seven-day soak are not achievements |
| 19 Exact-head release/publication | DEFERRED — approval required | No 1.0 bump, sign, tag, push, visibility change, or publication |

## Exit rule

1.0 is complete only when the exact approved release commit and exact published bytes satisfy every published claim, a non-maintainer can install/update/recover/uninstall using only reviewed public instructions, all blocking defects are closed, and publication has separate operator approval. Local green tests or a completed plan ledger do not satisfy that rule.
