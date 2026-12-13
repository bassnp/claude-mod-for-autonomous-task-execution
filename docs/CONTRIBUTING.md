# Contributing to ATE

Thank you for helping. ATE is experimental, and small, well-tested changes are the easiest to take.

## Before you start

- **A bug:** open an issue with what you ran, your Claude Code version and system, what you expected and what happened. A security problem goes to [SECURITY.md](SECURITY.md) instead, never to a public issue.
- **A new feature:** open an issue first, so we can agree on it before you build it.
- **Never paste a secret** into an issue, a pull request or a test.

## Making a change

1. Read [DEVELOPING.md](DEVELOPING.md): the layout, the two suites and the plugin checks.
2. Write a test that fails first, then the code that makes it pass.
3. Update the case in [SPEC.md](SPEC.md) that the change touches, with the new test's name on its *Covered by* line. A limit you accept goes into [KNOWN_LIMITS.md](KNOWN_LIMITS.md).
4. Keep the change to what it is for. No new dependency: Node's built-ins only.
5. Run the kit suite, the host suite and the plugin checks. All of them pass.
6. Open a pull request that says what changed, why, and which tests show it.

## Style

- Match the code around your change: its names, its comment density and its idiom.
- Docs are written in plain words and short sentences, for a reader who has not seen the code.
- A front-page line a user is asked to type stays under 80 characters, since pasting a longer line into a Claude chat on Windows can fail.

## License

By contributing you agree that your work is released under the repo's [MIT license](../LICENSE).
