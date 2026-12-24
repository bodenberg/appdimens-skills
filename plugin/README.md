# AppDimens skills

Skills that teach Claude how to implement responsive layouts with the AppDimens libraries. Claude first reads the
layout intent of a screen (base screen, which elements scale, which stay fixed, how text grows), then writes it
with the right AppDimens library, unit and strategy for the project: Android (Compose, Views, XML), Kotlin
Multiplatform, SwiftUI / UIKit, Flutter, React Native, Web, .NET, Qt, GTK, LVGL, Roku, Python / Blender, games
(Unity, Unreal, Godot, C/C++), and any other language through the portable formulas.

Included skills: layout intent and the decision table, design-to-code (Figma, Penpot, Sketch, Pencil, Zeplin and
other design tools, screenshots, specs, design-token files), Claude Design and any other HTML / React prototype,
editing existing screens, creating new screens, custom scaling strategies, one skill per AppDimens library, and one
for languages and toolkits without a library.

What the plugin does: it contains only Markdown skills and the JSON schemas they describe. It has no hooks, scripts,
commands, agents or MCP servers. It does not run, download, fetch or install anything, sends no data anywhere and
reads no credentials. When you ask for a layout, Claude reads and edits the files of your project like any code
change, works out the AppDimens values by hand from the formulas in the skills, and never adds packages for you: if
your project doesn't have the AppDimens library yet, Claude tells you which one to add.

Source: https://github.com/bodenberg/appdimens-skills.

License: Apache-2.0.
