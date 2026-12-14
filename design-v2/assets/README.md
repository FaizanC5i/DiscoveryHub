# assets/

Original, code-generated visual assets for the Signal Glass direction.

| File | What it is | Where it is used |
|---|---|---|
| `signal.svg` | The Signal: the four-point discovery light with the brand→signal gradient. | AI/generating, stage progress, success marks |
| `floating-objects.svg` | The floating glass-object kit: layered panes, document plane, data chip and a Signal focal light. Theme-aware via an embedded `prefers-color-scheme` style. | Sign-in / welcome hero, onboarding, empty states |

The live application uses the React components (`components/ui/SignalMark.tsx`,
`components/ui/FloatingObjects.tsx`), which resolve the design tokens directly. These SVG files
are standalone exports for documents, slides and design hand-off; they carry embedded
fallbacks because a standalone file has no access to the app's CSS variables.

The brief also asked for a 3D asset kit (glTF/GLB, Draco/Meshopt, KTX2). That pipeline was
**not** implemented: the repository has no 3D dependency or renderer, and this environment has
no Blender or headless renderer. The layered SVG/CSS kit is the allowed fallback. See
`../found-issues.md`.
