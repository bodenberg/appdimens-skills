"""Hermes Agent plugin: registers the AppDimens skills in skills/ (read-only, no tools, no network)."""

import re
from pathlib import Path

PLUGIN = "appdimens-skills"
CORE = "appdimens-layout-intent"
SKILLS = Path(__file__).resolve().parent / "skills"


def _skills():
    for path in sorted(SKILLS.glob("*/SKILL.md")):
        found = re.search(r"^description: (.+)$", path.read_text(encoding="utf-8"), re.MULTILINE)
        yield path.parent.name, path, found.group(1).strip() if found else ""


def _hint(names):
    # Hermes leaves plugin skills out of its skill index, so the model has to be told they exist.
    others = ", ".join(n for n in names if n != CORE)
    return (
        f"AppDimens skills are installed. Only when the task creates or changes a UI layout, sizes, "
        f"design tokens or a design-to-code screen in a project that uses or wants AppDimens: load "
        f'skill_view("{PLUGIN}:{CORE}") first, then the one for the platform or task, '
        f'as skill_view("{PLUGIN}:<name>"): {others}. '
        f"Links in a skill, such as references/x.md, are files in {SKILLS}/<name>/; read them from there. "
        f"<package> in the skills is {SKILLS.parent}."
    )


def register(ctx):
    names = []
    for name, path, description in _skills():
        ctx.register_skill(name, path, description)
        names.append(name)
    hint = _hint(names)

    def on_first_turn(is_first_turn=False, **_):
        return {"context": hint} if is_first_turn else None

    ctx.register_hook("pre_llm_call", on_first_turn)
