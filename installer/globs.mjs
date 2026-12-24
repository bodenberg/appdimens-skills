// Files that auto-attach each platform skill in rule-based editors (Cursor, Copilot, Windsurf).
// One list for the installer and scripts/build-adapters.mjs. Comma-separated, no braces: every
// one of those formats accepts it.
export const GLOBS = {
  'appdimens-android': '**/*.kt',
  'appdimens-android-xml': '**/res/**/*.xml',
  'appdimens-kmp': '**/commonMain/**/*.kt',
  'appdimens-apple': '**/*.swift',
  'appdimens-flutter': '**/*.dart',
  'appdimens-react-native': '', // .tsx/.jsx also match web apps: rely on the description
  'appdimens-web': '**/*.css,**/*.scss,**/*.html,**/*.vue,**/*.svelte,**/*.astro',
  'appdimens-dotnet': '**/*.xaml,**/*.axaml', // .cs also matches Unity games
  'appdimens-qt': '**/*.qml',
  'appdimens-roku': '**/*.brs,**/*.bs',
  'appdimens-python': '**/*.py',
  'appdimens-games': '**/*.gd,**/*.uproject,**/*.uplugin',
};

/** UI files the always-relevant gate rule applies to (Copilot needs a pattern). */
export const UI_FILES = ['kt', 'kts', 'java', 'xml', 'swift', 'dart', 'ts', 'tsx', 'js', 'jsx', 'css', 'scss', 'html', 'vue', 'svelte', 'astro', 'xaml', 'axaml', 'razor', 'cshtml', 'cs', 'qml', 'brs', 'bs', 'gd', 'py', 'rs', 'go'].map((e) => `**/*.${e}`).join(',');
