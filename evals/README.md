# Evals

Four layers of checks keep the skills honest.

## 1. Deterministic: `npm test`

`tools/appdimens-kit/test/` runs the lint rules against one fixture project per platform, plus the scale-factor math (checked against the numbers published in the AppDimens docs) the Claude Code hook contract, and (through `npm run check`) the directory policy of `plugin/`. CI and contributors run it on every change.

## 2. Agent behaviour: `intent-cases.json` + `score.mjs`

Each case has a mode (`read`, `claude-design`, `edit`, `create`), a project config, an input, the decisions a correct agent must make (`expect`, prose) and a machine-checkable `assert` block:

- `must_match`: regexes that must appear in the agent's output (tokens such as `11\.5\.asdp`, APIs such as `minimumInteractiveComponentSize`);
- `must_not_match`: regexes that reveal a wrong decision (the as-is value `16\.asdp`, `Positioned`, a Px token in markup);
- `must_ask`: whether the agent should stop with a question before converting (the base-screen rule).

Run a case with any agent in a scratch project, then score it:

```bash
mkdir -p /tmp/case && echo '<case config>' > /tmp/case/appdimens.config.json
# cases with "files" (e.g. a customStrategies JSON): write each entry next to the config too
npx appdimens-skills install --dir /tmp/case --agents codex,claude-code --skills all --yes
claude -p "<case input>" --output-format text > out.txt        # or: codex exec "<case input>" > out.txt
node evals/score.mjs <case-id> out.txt [--asked yes|no]       # exit 0 only on a perfect score
```

Wrong tokens (`must_not_match`) only count inside fenced code: explaining the old value is fine. A question counts as *asking* when no code came with it (or when the case expects one).

Last run: 0.4.0, 2026-12-24, Claude Sonnet, each of the 26 cases has a full score, over three rounds: the cases that failed for a missing fact in a skill, or in the case itself, were fixed and run again. It was not one single run of the final text.

Keep a results table per agent and skill version; a drop on a case after editing a skill means the edit made the model worse at that decision. Add a case whenever an agent gets something wrong in real use.

## 3. Real toolkits: `../device-tests/`

Screens from these cases, drawn on emulators, simulators and desktop windows and measured. See [device-tests/README.md](../device-tests/README.md).

## 4. Visual: `visual/`

Screens built by blind agents from a Figma frame, a Claude Design prototype and an existing responsive page, compared by screenshot against their references on the base screen. See [visual/README.md](visual/README.md).
