# Help and reports

Use [New issue](https://github.com/spaghetticodez/whorl/issues/new/choose) and choose **Bug report**, **Feature request** or **Help or question**. One problem per issue; search existing reports first. Issues are the single inbox—no separate discussion board.

## Before reporting a bug

- Check the latest release and [known compatibility limits](docs/compatibility.md).
- Read the relevant [troubleshooting section](docs/troubleshooting.md).
- Give the WHORL version, short reproduction steps, expected result and what actually happened. A source commit is only needed for a development checkout.
- Include the setup details you know; unknown is fine. For visual bugs, add resolution/scale and the selected appearance/motion mode. For launch bugs, say which app type was affected and whether a window appeared.

For installed package versions, this command prints versions only:

```sh
pacman -Q omarchy quickshell qt6-base qt6-declarative hyprland
```

Do not post full configs/catalogs, unrestricted logs, personal paths, private URLs, tokens or unredacted desktop captures. Use a small relevant excerpt. Nothing is collected or uploaded automatically.

## Suggestions

Describe what the change would improve and a small example. WHORL stays a launcher: **no AI, accounts or extra background services**. Requests are not delivery promises.

## Security

Suspected unpatched vulnerabilities must not go into ordinary issues. Follow [SECURITY.md](SECURITY.md) for private reporting.

## Maintainer triage

Forms assign a type (`bug`, `enhancement`, `question`) and `needs-triage`.

| Label | Meaning |
|---|---|
| `needs-triage` | Awaiting review |
| `needs-info` | Waiting for specific details; say what is missing |
| `confirmed` | Reproduced or accepted for work, not a delivery date |
| `regression` | Worked in an earlier version |

Remove `needs-triage` when assigning `needs-info` or `confirmed`; `regression` is an additional marker. Link duplicates to the original report. When resolving a bug, link the fix and say which release contains it, or clearly state if the fix is only on `main`. No stale-issue bot, automatic assignment or response-time guarantee.

Label definitions live in [`.github/labels.json`](https://github.com/spaghetticodez/whorl/blob/main/.github/labels.json) as a maintainer reference; GitHub does not apply that file automatically.

When making the repository public, enable **Settings → Security → Code security → Private vulnerability reporting** before inviting public reports. GitHub offers that route for public repositories; it is not enabled for this private repository. Until available, use an existing private channel with the owner, never an ordinary issue.
