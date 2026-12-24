# HTML and React prototypes from any tool

The steps of SKILL.md are the same for every prototype made of code. What changes is where the viewport is recorded and which leftovers to ignore.

| Source | Base screen | Watch out |
|---|---|---|
| **Claude Design**, Claude artifacts | Device frame, canvas preset, the brief | Fake status bar and bezel; canvas zoom |
| **Google Stitch** | Device type gives the class, not the size: use the screen image or ask | One static HTML page per screen: repeated blocks are lists or components |
| **Figma Make** | The preview's device frame; the Figma frame it started from wins | React + Tailwind; keep the design's variables |
| **AI app builders** (v0, Lovable, Bolt, Replit…) | The brief; the smallest breakpoint; the preview size the user looked at. None is a fixed frame: state your assumption | Usually responsive from the start: the unprefixed classes are the base, `md:` / `lg:` are `adapt`. Component libraries (shadcn/ui, Radix…) map to the platform's components |
| **Framer, Webflow, Wix, site exports** | The breakpoint the user cares about. Webflow writes the desktop first and overrides downwards | Wrapper divs, generated class names, inline animation code |
| **Storybook** | The story's viewport parameter | A story is a component, not a screen: it gives padding and states, not the base screen |
| **An existing live site** | The viewport the user names; else the smallest breakpoint | Use the user's own site or one they may reuse. Read computed styles instead of minified CSS |
| **Hand-written HTML** | `max-width` of the root, `<meta name="viewport">`, comments | `px` mixed with `rem` and `em`: `em` is relative to the parent's font size |

## Tailwind

| | v3 | v4 |
|---|---|---|
| Theme | `tailwind.config.js` → `theme` | `@theme { … }` in the CSS |
| Spacing | fixed scale: `4` = 16px | `--spacing` (0.25rem) × the number: `p-4` = 16px, and any number works |
| Radius | `rounded-sm` 2px, `rounded` 4px, `rounded-md` 6px | `rounded-xs` 2px, `rounded-sm` 4px, `rounded-md` 6px |
| Radius, both | `rounded-lg` 8px, `rounded-xl` 12px, `rounded-2xl` 16px, `rounded-3xl` 24px | the same, plus `rounded-4xl` 32px |
| Text, both | `text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20, `text-2xl` 24, `text-3xl` 30, `text-4xl` 36 px | the same |
| Breakpoints, both | `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536 px | the same, written in rem |

Check the version before converting a radius: the same `rounded-sm` is 2px in v3 and 4px in v4. Arbitrary values (`p-[18px]`) are literal. `space-y-4` and `gap-4` are both a gap. `size-10` is width and height, 40px.

## Other CSS systems

| System | Unit |
|---|---|
| Material (MUI) | `theme.spacing(2)` = 16px (8px by default); `Typography` variants |
| Bootstrap 5 | spacers `1`–`5` = 4, 8, 16, 24, 48px |
| CSS-in-JS, CSS Modules | read the literal; a bare number is px |
| `clamp()`, `vw`, `cqw` | resolve on the base screen first (SKILL.md, section 3); `cqw` refers to the container, not the window |

## Web project or native project

- **Same web project, made responsive:** keep the markup and replace the sizes with `webdimens` tokens (`appdimens-web`). Tailwind can stay: put the tokens in the theme variables, and components don't change.
- **Another platform:** rebuild with native components; don't wrap the page in a web view unless the user asks.
