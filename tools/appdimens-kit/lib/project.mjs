// Finds the AppDimens project a file belongs to and what it targets.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { loadConfig } from './config.mjs';

const cache = new Map();

function read(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

function listDir(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

// Marker files and the text that proves AppDimens is in use.
const markers = [
  { file: 'package.json', test: (t) => /"(webdimens|appdimens-react-native)"/.test(t) },
  { file: 'pubspec.yaml', test: (t) => /\bappdimens_/.test(t) },
  { file: 'build.gradle.kts', test: (t) => /appdimens/i.test(t) },
  { file: 'build.gradle', test: (t) => /appdimens/i.test(t) },
  { file: 'settings.gradle.kts', test: (t) => /appdimens/i.test(t) },
  { file: 'gradle/libs.versions.toml', test: (t) => /appdimens/i.test(t) },
  { file: 'Package.swift', test: (t) => /appdimens-ios/i.test(t) },
  { file: 'Package.resolved', test: (t) => /appdimens-ios/i.test(t) },
];

function dirUsesAppDimens(dir) {
  for (const m of markers) {
    const p = join(dir, m.file);
    if (existsSync(p) && m.test(read(p))) return true;
  }
  for (const name of listDir(dir)) {
    if (name.endsWith('.csproj') && /AppDimens/.test(read(join(dir, name)))) return true;
    if (name.endsWith('.xcodeproj') && /appdimens-ios/i.test(read(join(dir, name, 'project.pbxproj')))) return true;
  }
  return false;
}

/** Walks up from `start` to the git root (or filesystem root). */
export function findProject(start) {
  let dir = resolve(start);
  try {
    if (!statSync(dir).isDirectory()) dir = dirname(dir);
  } catch {
    dir = dirname(dir);
  }
  if (cache.has(dir)) return cache.get(dir);

  // config is the validated contract, or null; configErrors lists why a found config was rejected.
  let result = { enabled: false, root: null, config: null, configPath: null, configErrors: [] };
  let current = dir;
  while (true) {
    const configPath = join(current, 'appdimens.config.json');
    if (existsSync(configPath)) {
      result = { enabled: true, root: current, configPath, ...loadConfig(configPath) };
      result.configErrors = result.errors;
      delete result.errors;
      break;
    }
    if (dirUsesAppDimens(current)) {
      result = { enabled: true, root: current, config: null, configPath: null, configErrors: [] };
      // keep walking for a config at the repo root, but remember we're enabled
      const above = findConfigUpwards(dirname(current));
      if (above) result = above;
      break;
    }
    if (existsSync(join(current, '.git'))) break;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  if (result.enabled) result.isReactNative = isReactNativeRoot(dir, result.root);
  cache.set(dir, result);
  return result;
}

/** Nearest package.json (up to the project root) declares react-native or expo. */
function isReactNativeRoot(dir, root) {
  let current = dir;
  while (true) {
    const p = join(current, 'package.json');
    if (existsSync(p)) return /"(react-native|expo)"\s*:/.test(read(p));
    if (current === root || existsSync(join(current, '.git'))) return false;
    const parent = dirname(current);
    if (parent === current) return false;
    current = parent;
  }
}

function findConfigUpwards(dir) {
  let current = dir;
  while (true) {
    const configPath = join(current, 'appdimens.config.json');
    if (existsSync(configPath)) {
      const { config, errors } = loadConfig(configPath);
      return { enabled: true, root: current, config, configPath, configErrors: errors };
    }
    if (existsSync(join(current, '.git'))) return null;
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

/** Nearest ancestor file named one of `names`, stopping at the project root. */
export function nearestFile(start, names, stopAt) {
  let current = dirname(resolve(start));
  const stop = stopAt ? resolve(stopAt) : null;
  while (true) {
    for (const n of names) {
      const p = join(current, n);
      if (existsSync(p)) return p;
    }
    if (stop && current === stop) return null;
    if (existsSync(join(current, '.git'))) return null;
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

/** Platform targets detected from build files in `dir` (used by `cli.mjs detect`). */
export function detectTargets(dir) {
  const root = resolve(dir);
  const found = [];
  const walk = (d, depth) => {
    if (depth > 4) return;
    for (const name of listDir(d)) {
      if (['node_modules', '.git', 'build', 'dist', 'Pods', '.dart_tool', '.gradle', 'bin', 'obj'].includes(name)) continue;
      const p = join(d, name);
      let isDir = false;
      try {
        isDir = statSync(p).isDirectory();
      } catch {
        continue;
      }
      if (isDir) {
        if (name.endsWith('.xcodeproj')) found.push({ platform: 'apple', library: 'appdimens-ios', evidence: p });
        else if (name === 'ProjectSettings' && existsSync(join(p, 'ProjectVersion.txt'))) found.push({ platform: 'games', library: 'appdimens-games (Unity package)', evidence: p });
        else if (name === 'layout' && d.endsWith('res')) found.push({ platform: 'android-xml', library: 'appdimens-sdps + appdimens-ssps', evidence: p });
        else walk(p, depth + 1);
        continue;
      }
      const text = () => read(p);
      if (name === 'build.gradle.kts' || name === 'build.gradle') {
        const t = text();
        if (/kotlin\("multiplatform"\)|org\.jetbrains\.kotlin\.multiplatform|kotlin-multiplatform/.test(t))
          found.push({ platform: 'kmp', library: 'appdimens-kmp', evidence: p });
        else if (/appdimens-games/.test(t)) found.push({ platform: 'games', library: 'appdimens-games', evidence: p });
        else if (/org\.jetbrains\.compose/.test(t)) found.push({ platform: 'kmp', library: 'appdimens-kmp', evidence: p });
        else if (/org\.openjfx/.test(t)) found.push({ platform: 'other', library: OTHER, evidence: p });
        else if (/com\.android\.(application|library)/.test(t))
          found.push({
            platform: /compose\s*=\s*true|androidx\.compose|kotlin\.plugin\.compose/.test(t) ? 'android-compose' : 'android-views',
            library: 'appdimens-dynamic',
            evidence: p,
          });
      } else if (name.endsWith('.uproject')) found.push({ platform: 'games', library: 'appdimens-games (Unreal plugin)', evidence: p });
      else if (name === 'project.godot') found.push({ platform: 'games', library: 'appdimens-games (Godot addon)', evidence: p });
      else if (name === 'blender_manifest.toml' || (name === '__init__.py' && /\bbl_info\s*=/.test(text()))) found.push({ platform: 'python', library: 'appdimens-py (Blender add-on)', evidence: p });
      else if (name === 'pyproject.toml' || name === 'requirements.txt' || name === 'setup.py') {
        if (/\b(tkinter|PySide[26]|PyQt[56]|kivy|pygame|pyglet|arcade|wxPython|dearpygui|panda3d|ursina|appdimens)\b/i.test(text())) found.push({ platform: 'python', library: 'appdimens-py', evidence: p });
      } else if (name === 'manifest' && /^\s*(major_version|ui_resolutions)\s*=/m.test(text()))
        found.push({ platform: 'roku', library: 'appdimens-roku', evidence: p });
      else if (name === 'lv_conf.h' || (name === 'idf_component.yml' && /lvgl\/lvgl/.test(text())) || (name === 'platformio.ini' && /lvgl/.test(text())))
        found.push({ platform: 'lvgl', library: 'appdimens-lvgl', evidence: p });
      else if (name === 'meson.build' || name === 'CMakeLists.txt' || name.endsWith('.pro')) {
        const t = text();
        if (/find_package\s*\(\s*Qt[56]|QT\s*\+?=\s*.*(core|gui|quick|widgets)|qt_add_executable|qt_standard_project_setup/i.test(t)) found.push({ platform: 'qt', library: 'appdimens-qt', evidence: p });
        else if (/dependency\s*\(\s*'(gtk4|gtk\+-3\.0|libadwaita-1)'|pkg_check_modules\s*\([^)]*\b(gtk4|gtk\+-3\.0)\b/.test(t)) found.push({ platform: 'gtk', library: 'appdimens-gtk', evidence: p });
        else if (/\blvgl\b/.test(t) && name === 'CMakeLists.txt') found.push({ platform: 'lvgl', library: 'appdimens-lvgl', evidence: p });
      } else if (name === 'Cargo.toml') {
        const t = text();
        if (/^\s*(gtk4?|libadwaita|relm4)\s*=/m.test(t)) found.push({ platform: 'gtk', library: 'appdimens-gtk', evidence: p });
        else if (/^\s*(tauri|leptos|yew|dioxus)\s*=/m.test(t)) found.push({ platform: 'web', library: 'webdimens (web view / Wasm UI)', evidence: p });
        else if (/^\s*(egui|eframe|iced|slint|druid|floem|gpui|bevy|winit)\s*=/m.test(t)) found.push({ platform: 'other', library: 'appdimens-rust (crate appdimens)', evidence: p });
      } else if (name === 'go.mod') {
        const t = text();
        if (/github\.com\/wailsapp\/wails/.test(t)) found.push({ platform: 'web', library: 'webdimens (web view UI)', evidence: p });
        else if (/gotk[34]/.test(t)) found.push({ platform: 'gtk', library: 'appdimens-gtk', evidence: p });
        else if (/fyne\.io\/fyne|gioui\.org|ebiten/.test(t)) found.push({ platform: 'other', library: 'appdimens-go', evidence: p });
      } else if (name === 'oh-package.json5') found.push({ platform: 'other', library: 'appdimens-harmonyos (ohpm package appdimens)', evidence: p });
      else if ((name === 'pom.xml' && /org\.openjfx/.test(text())) || /\.(dproj|lpi)$/.test(name)) found.push({ platform: 'other', library: OTHER, evidence: p });
      else if (name === 'Package.swift') found.push({ platform: 'apple', library: 'appdimens-ios', evidence: p });
      else if (name === 'pubspec.yaml' && /^\s*flutter\s*:/m.test(text())) found.push({ platform: 'flutter', library: 'appdimens_flutter', evidence: p });
      else if (name === 'package.json') {
        const t = text();
        if (/"(react-native|expo)"\s*:/.test(t)) found.push({ platform: 'react-native', library: 'appdimens-react-native', evidence: p });
        else if (WEB_PACKAGES.test(t)) found.push({ platform: 'web', library: 'webdimens', evidence: p, shell: /"(@capacitor\/core|cordova|cordova-android)"\s*:/.test(t) });
      } else if (name.endsWith('.csproj')) {
        const t = text();
        if (/Sdk="Microsoft\.NET\.Sdk\.(BlazorWebAssembly|Web|Razor)"/i.test(t) && findMarkup(dirname(p))) found.push({ platform: 'web', library: 'webdimens (Blazor / ASP.NET markup)', evidence: p });
        else if (/<Project\s+Sdk="Uno\.Sdk|Include="(Avalonia|Uno\.WinUI)"/i.test(t)) found.push({ platform: 'dotnet-desktop', library: 'AppDimens.Net (HostDimensScope: Avalonia, Uno)', evidence: p });
        else if (/<UseMaui>\s*true/i.test(t)) found.push({ platform: 'dotnet-maui', library: 'Bodenberg.AppDimens.Maui.Sdps | AppDimens.Net.Maui', evidence: p });
        else if (/<Use(WPF|WindowsForms)>\s*true|WindowsAppSDK/i.test(t))
          found.push({ platform: 'dotnet-desktop', library: 'Bodenberg.AppDimens.Sdps.Wpf/.WinForms/.WinUI | AppDimens.Net.*', evidence: p });
        else if (/net\d+\.\d+-android/.test(t)) found.push({ platform: 'dotnet-android', library: 'Bodenberg.AppDimens.Sdps | .Dynamic', evidence: p });
      }
    }
  };
  walk(root, 0);
  // Flutter, React Native and Capacitor / Cordova generate native host projects; their UI is not
  // written there. Keep a host only when its own build file already uses AppDimens.
  const roots = found.filter((t) => t.platform === 'flutter' || t.platform === 'react-native' || t.shell).map((t) => dirname(t.evidence));
  const isHost = (t) => roots.some((r) => {
    const rel = relative(r, t.evidence).split(sep);
    return ['android', 'ios', 'macos', 'windows', 'linux', 'platforms'].includes(rel[0]) || (['web', 'src-tauri'].includes(rel[0]) && t.platform === 'web');
  }) && !/appdimens/i.test(t.platform === 'apple' && t.evidence.endsWith('.xcodeproj') ? read(join(t.evidence, 'project.pbxproj')) : statSync(t.evidence).isFile() ? read(t.evidence) : '');
  const targets = found.filter((t) => !isHost(t)).map(({ shell, ...t }) => t);
  if (!targets.length) {
    const page = findMarkup(root);
    if (page) targets.push({ platform: 'web', library: 'webdimens (plain HTML / templates; confirm it is not only a design export)', evidence: page });
  }
  return targets;
}

const OTHER = 'no AppDimens library: see the appdimens-any-platform skill';
const WEB_PACKAGES = /"(react|preact|vue|svelte|solid-js|lit|@angular\/core|@builder\.io\/qwik|@qwik\.dev\/core|next|nuxt|vite|astro|gatsby|@remix-run\/react|@11ty\/eleventy|alpinejs|htmx\.org|tailwindcss|electron|@tauri-apps\/api|@capacitor\/core|cordova|@ionic\/core|webdimens)"\s*:/;
const MARKUP = /\.(html?|erb|haml|slim|twig|cshtml|razor|jinja2?|j2|hbs|ejs|pug|liquid|heex|templ)$|\.blade\.php$/i;
const SKIP = new Set(['node_modules', '.git', 'build', 'dist', 'out', 'target', 'vendor', 'coverage', 'docs', 'test', 'tests', 'Pods', '.dart_tool', '.gradle', 'bin', 'obj', '.appdimens']);

/** First page or server template, for projects with no build file that names a UI stack. */
function findMarkup(dir, depth = 0) {
  if (depth > 5) return null;
  const dirs = [];
  for (const e of entries(dir)) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) dirs.push(e.name);
    } else if (MARKUP.test(e.name)) return join(dir, e.name);
  }
  for (const d of dirs) {
    const hit = findMarkup(join(dir, d), depth + 1);
    if (hit) return hit;
  }
  return null;
}

function entries(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

const DESIGN_SOURCES = [
  [/\.fig$/i, 'figma', 'Figma file (binary: open it in Figma, or read it through its connector)'],
  [/^figma\.config\.json$|\.figma\.(ts|tsx|js|kt|swift)$/i, 'figma', 'Figma Code Connect: component ↔ code mapping'],
  [/\.sketch$/i, 'sketch', 'Sketch document'],
  [/\.penpot$/i, 'penpot', 'Penpot file'],
  [/\.pen$/i, 'pencil', 'Pencil design (JSON: frames and variables are readable)'],
  [/\.xd$/i, 'adobe-xd', 'Adobe XD document (needs an export)'],
  [/^\$themes\.json$|\.tokens(\.json)?$|^(design-?)?tokens\.json$/i, 'tokens', 'design tokens: convert with "tokens"'],
  [/^DESIGN\.md$/, 'spec', 'design system notes'],
  [/^tailwind\.config\.(js|cjs|mjs|ts)$/i, 'tokens', 'Tailwind theme'],
];

/** Design files and token files in the project (used by `cli.mjs detect`). */
export function detectDesignSources(dir) {
  const found = [];
  const walk = (d, depth) => {
    for (const e of entries(d)) {
      const p = join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === '.storybook') found.push({ source: 'other', note: 'Storybook: component states and viewports', path: p });
        else if (depth < 5 && !SKIP.has(e.name)) walk(p, depth + 1);
      } else {
        const hit = DESIGN_SOURCES.find(([re]) => re.test(e.name));
        if (hit) found.push({ source: hit[1], note: hit[2], path: p });
      }
    }
  };
  walk(resolve(dir), 0);
  return found;
}

export function clearProjectCache() {
  cache.clear();
}
