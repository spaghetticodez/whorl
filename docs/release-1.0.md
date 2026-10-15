# WHORL 1.0 release contract

This is a readiness ledger for a future WHORL 1.0 release. It is not release notes and does not claim that 1.0 exists, passed acceptance, or is approved for publication. The tracked manifest remains 0.6.0 and configuration schema version remains 1.

## Current verdict

Do not release 1.0. The current implementation commit is `904d1f5319da6d8bd307e37ddb15673c9074533c`. Earlier portable, lifecycle, isolated-QML, signing/privacy correction and exact-source archive receipts remain scoped evidence, not blanket product approval. A deterministic unsigned archive was verified at this implementation commit, and its bounded selector correction passed focused independent review. The subsequent real native test selected the typed fallback, not the scoped provider; terminal and other outstanding live gates remain unaccepted.

On 2026-10-15, a real-Qt offline experiment reproduced the Omarchy manifest-transport defect that can omit the app library and revoke the scoped shell. The minimal host correction passed RED/GREEN and was integrated into the matching `v4.0.4` source checkout, rebuilt as local package `omarchy 4.0.4-1.1`, installed through the package manager, and verified with zero altered package files. The package payload differs from the cached original in only `shell/shell.qml`; root snapshot 63 and the original signed cached package provide rollback. The corrected host package remains installed.

The single live acceptance attempt stopped before typing or launching because the focus-safety check could not attest exclusive launcher keyboard ownership. WHORL's prior runtime, config/state and full recursive permissions were restored, task fixtures were removed, and no launcher layer remained. This is a capability-blocked test, not a proved launcher input failure or successful launch acceptance. The supported-provider, real visual/input/display/cache/performance and beta gates remain open.

The local integration pass completed 81 Node tests with zero failures/skips, plus geometry, disposable-HOME lifecycle/XDG cases, syntax, examples and QML lint. The clean 51-file source payload and 26-file runtime passed the real Omarchy validator; the development checkout itself retains a private evidence symlink and is not relabelled validation-clean. The approved target is private and unsigned via trusted collaborator access. Two non-maintainer beta testers are not yet available, so pre-release status remains mandatory. The 81-test receipt predates this documentation checkpoint; its reviewed working-tree bundle is not an exact-HEAD or 1.0 release artifact. An explicitly authorized source-progress commit and push, with version unchanged and no tag or release, does not waive any acceptance gate.

## Mandatory findings

| Priority | Finding | Current status | Required before 1.0 |
|---|---|---|---|
| P0 | Fast typing could activate the previous result | Implemented locally with synchronous ranking; cumulative and real-input acceptance pending | Exact-candidate portable and live rapid-input gates |
| P0 | Desktop IDs differing by punctuation or case could collapse | Implemented locally with exact identity and suffix-only `.desktop` folding | Cumulative, Qt, and catalog acceptance |
| P0 | Unicode names and queries could disappear | Implemented locally and characterized in Node/Qt | Exact-candidate live Unicode input; IME remains out of scope unless separately accepted |
| P0 | App/action collision identity disagreed with app identity | Implemented locally | Cumulative acceptance and visible warning check |
| P0 | Structurally invalid or unsupported-version config could replace preferences | Model fix and installed-equivalent watched config/history/save-race tests implemented locally | Cumulative exact-candidate host gate and review |
| P0 | Preferred scoped launch path and constrained fallback are not accepted live | Host defect reproduced and local package correction installed; the post-fix live phase stopped at the focus gate before app dispatch | Native, Flatpak and Terminal=true acceptance through the supported provider on the corrected host, or explicitly approve a narrower scope |
| P0 | Current real UI/input/launch acceptance is incomplete | Earlier candidate had partial live keyboard/native evidence; exact final-candidate visual/input acceptance remains open | Reviewed exact-SHA captures and scenario receipts |
| P1 | Copied installs lacked documented recovery tools | Implemented locally with separate runtime allowlist | Cumulative lifecycle and extracted-artifact tests |
| P1 | Source bundles lacked matching test fixtures | Implemented locally with separate source allowlist | Cumulative reproducibility and extracted-source tests |
| P1 | Release checks encoded private 0.6 assumptions | Implemented locally without changing historical releases | Exact-candidate identity gate |
| P1 | Reset backup naming could collide | Implemented locally with unique private backup | Cumulative lifecycle gate |
| P1 | Failed install could lose the prior payload | Bounded rollback/quarantine implemented locally | Cumulative fault-injection gate and recovery review |
| P1 | Public config documentation omitted pins and aliases | Documented in the local 1.0 preparation | Example/schema/model validation |
| P1 | Public distribution, authentication and support were undecided | Private unsigned collaborator distribution is now approved; historical S1/S2 corrections remain closed | Keep checksum/authentication limitations explicit; complete live and beta acceptance and freeze the private release candidate |
| P1 | Compact/scaled/mixed-monitor/theme/font/icon compatibility is unestablished | NOT RUN | Written tested tuples and reviewed real-QML captures |

An unresolved advertised P0/P1 behavior blocks release. Priority is ordering, not permission to waive evidence.

## Scope contract

DECIDED:

- Distribution target: the existing private repository, unsigned artifacts and trusted collaborator access. No visibility change, public publication, signing key or signature is authorized or required by this selected private scope.
- Two non-maintainer README-only beta testers are not yet available; retain pre-release status until the current beta gate passes.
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

BLOCKED: remaining acceptance and scope boundaries:

- Two non-maintainer README-only beta testers and the agreed soak are still unavailable. This gate has not been waived.
- Real supported-provider, visual/input/cache/performance and applicable display/lifecycle acceptance remain incomplete. The latest automated live phase was capability-blocked at its focus-safety gate; it was not automatically retried.
- An authorized final source freeze, 1.0 version/date reconciliation, exact-commit artifact and final review remain future work after acceptance.

Public distribution, history sanitization for public visibility, public vulnerability/support commitments and a signed-release key/fingerprint policy are not requirements of the selected private unsigned target. They remain unapproved future scope changes, not silently authorized actions. IME and true-compositor-primary semantics remain unadvertised as already specified above. Pushing or publishing still requires separate authorization.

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
| Frozen local archive | `b8ce99c981abf85d386e896e5f3c9c0a3719bc7b` | local checkout and extracted source | matching allowlist, exact committed bytes, repeated-build equality and focused archive regressions | `.hermes/evidence/v100/final-artifact.md` | developer finalization; orchestrator verification | VERIFIED LOCAL ARTIFACT; later selector correction supersedes it |
| Selector correction and corrected archive | `904d1f5319da6d8bd307e37ddb15673c9074533c` | actual production activation function in Node; exact source archive | bounded selector regression 5/5; corrected archive matches committed source | `.hermes/evidence/v100/live/post-live-independent-review.md` | independent security | PASS_CORRECTION / ARCHIVE ONLY; full-launcher cache recovery still capability-blocked |
| Native provider retest | `904d1f5319da6d8bd307e37ddb15673c9074533c` | real installed diagnostic candidate; Omarchy 4.0.4 | new native fixture process/client with fallback selector; terminal retest blocked before execution | `.hermes/evidence/v100/live/provider-retest/acceptance.md` | ops; provider-review limitations retained | PARTIAL; not scoped-provider or Terminal=true acceptance |
| Scoped capability diagnosis | diagnostic copy based on `904d1f5319da6d8bd307e37ddb15673c9074533c` | native journal PID/time evidence and installed-source trace | direct and derived capability null; scoped shell reference lost before collection/restoration | `.hermes/evidence/v100/live/direct-library-check/stage-a-readonly-analysis.md` | agent source/timeline analysis; not independent acceptance | DIAGNOSED BOUNDARY; no product approval |
| Host transport regression and correction | installed host snapshot and normalization candidate, not a WHORL commit | actual Qt 6.11.2 Instantiator and host production functions/components | original-source regression fails; candidate receives library and survives unchanged prune; negative revocation/validation controls retained; matching source integrated as local package 4.0.4-1.1 | `.hermes/evidence/v100/host-manifest-fix-20261015/README.md`; `.hermes/evidence/v100/release-preparation-20261015/host-integration.md` | explicit self-review; not independent review | HOST PACKAGE INTEGRATED; installed integrity verified; post-fix live attempt blocked at focus gate before input |
| Current local integration | based on code commit `904d1f5319da6d8bd307e37ddb15673c9074533c`, before the following documentation checkpoint | Node plus isolated Quickshell/QML, disposable HOME and clean allowlisted payloads | 81 tests pass; geometry/lifecycle/XDG/syntax/examples/lint pass; source/runtime payload validation pass | `.hermes/evidence/v100/release-preparation-20261015/results.json`; `.hermes/evidence/v100/release-preparation-20261015/summary.json` | direct agent execution and source/artifact verification; not independent review | LOCAL ONLY; no new live application or 1.0 acceptance |

Historical local receipts under `.hermes/evidence/v100/` are inputs to review, not release payload and not automatic PASS entries. Each row must name the exact frozen commit and an independent reviewer before it can become PASS.

## Plan task ledger

| Task | Status | Boundary |
|---|---|---|
| 1 Release contract/ledger | SOURCE CHECKPOINT UPDATED | Reconciles archived candidates, selector review, live fallback diagnosis and the installed host correction; final 1.0 freeze remains downstream of acceptance |
| 2 Unicode-safe search | IMPLEMENTED and locally verified | Live Unicode input acceptance pending |
| 3 Exact desktop identity | IMPLEMENTED and locally verified | Live provider catalog acceptance pending |
| 4 App/action collision identity | IMPLEMENTED and locally verified | Live visible warning acceptance pending |
| 5 Last-good structural/version handling | IMPLEMENTED and locally verified | Full launcher cache-corruption warmup remains pending |
| 6 Synchronous input | IMPLEMENTED locally | Real rapid input acceptance pending |
| 7 Copied runtime tools | IMPLEMENTED and fixture-verified | Live copied/managed lifecycle pending |
| 8 Unique reset backup | IMPLEMENTED and fixture-verified | Live lifecycle pending |
| 9 Complete source bundle/CI | IMPLEMENTED and locally verified | Exact-source archives and extracted regressions previously passed; current allowlisted working-tree payload is verified but needs a final authorized clean freeze |
| 10 Qt/runtime persistence | IMPLEMENTED and isolated-host verified except complete cache-corruption warmup | Full-launcher live cache check did not reach its acceptance assertion after the focus gate stopped the session |
| 11 Provider/monitor compatibility | HOST CORRECTION INTEGRATED; ACCEPTANCE OPEN | Local package 4.0.4-1.1 integrity passes; post-fix real app classes and display behavior remain unaccepted |
| 12 Real UI/input/visual quality | PARTIAL / CAPABILITY-BLOCKED | Earlier partial receipts retained; latest authorized phase stopped before typing because exclusive keyboard ownership was not attested |
| 13 Latency/idle cost | PARTIAL characterization | Model timings are not input readiness; exact-candidate live budget NOT RUN |
| 14 Recovery/upgrade/uninstall | IMPLEMENTED and fixture-verified | Live managed lifecycle pending |
| 15 Distribution/signing/support | PRIVATE UNSIGNED TARGET APPROVED; S1/S2 CLOSED | Trusted collaborator access and the existing private reporting route apply; no public support promise, key access, signature or visibility change is authorized |
| 16 Onboarding/config/contribution docs | IMPLEMENTED locally; S2 CLOSED | Blank issues are disabled and portable policy coverage passed; screenshot, approved public links, route-specific copy, and final review remain pending |
| 17 Release identity/RC gate | IMPLEMENTED locally | Manifest intentionally remains 0.6.0; no RC publication |
| 18 Outsider beta/freeze | DEFERRED — approval and testers required | Two testers and proposed seven-day soak are not achievements |
| 19 Exact-head release/publication | DEFERRED — approval required | No 1.0 bump, sign, tag, push, visibility change, or publication |

## Exit rule

Ready to push 1.0 means the exact frozen and approved release commit and its verified artifact satisfy every applicable advertised claim, a non-maintainer can install/update/recover/uninstall using only the reviewed private-collaborator instructions, beta acceptance is complete, and no blocking defect or acceptance gap remains. It does not authorize a push, tag, signature or release.

Publication is a separate operator-approved step followed by exact remote commit/asset readback. Local green tests, an installed host correction, or a completed investigation ledger alone do not satisfy readiness. The current candidate remains pre-release while the live and two-tester gates are open.
