# actuatorlist Brand

The actuatorlist visual identity is instrument-grade: it should read like a HUD,
a terminal, or a circuit-board schematic, not a consumer marketing page. The site
is a data tool for robot builders, so the design stays precise, modular, and
"always on." When a choice makes the page feel warmer, softer, or more
"designery," it is wrong.

Atmosphere keywords: monochromatic, systemic, modular, computed, blueprint.

## The mark

A rotary actuator seen end-on, drawn in thin cyan strokes on black: a circular
housing, a stator-slot ring, four mounting bolt holes on the diagonals, a hub,
and a keyed square output shaft with a rotation arc. No fill, no gradients, no
shadows. The object itself is the logo.

- Keep the geometry concentric and centered; the rotation arc reads top-right.
- The keyed shaft is the only solid cyan fill; everything else is stroked.
- It appears in the site header. Do not repeat it beside headings.
- Implemented as `frontend/src/components/BrandMark.tsx`; the tab favicon is the
  same actuator on a black tile at `frontend/public/favicon.svg`.

## Color

Black-dominant. Cyan is the single load-bearing accent and stays restrained;
if cyan starts to take over a view, pull it back.

| Role | Name | Hex | Rough share |
|------|------|-----|-------------|
| Dominant background | Baseline Black | `#000000` | ~40% |
| Secondary text, surfaces, borders | Graphene Grey | `#9ba4a6` | ~30% |
| Accent, active elements, links, focus | Core Cyan | `#c3fffd` | ~20% |
| Light text, highlights | Wavelength White | `#f9f9f9` | ~10% |

Surface and line tokens (as used in `frontend/src/index.css`):

- Panels: `#0a0a0a`, `#121212`
- Lines: `#1c1f1f`, `#343a3a`
- Ink: `#4c5557` (an unlit data mark)
- Pressed control: `#1b2020`
- Plate: `#e6eaea` (behind product photos, which multiply into it)
- Accent tint: `#7de6e2` (dimmer cyan for large fills)

Status colors, used only for state, never as an accent:

- Circuit Green `#00c781`: verified / positive (verified rows, spot-checked note)
- Infra Red `#ff3b4d`: alert / unverified (the "verify against datasheet" note)

## Typography

- **Inter** (neo-grotesque sans) for UI and headings. No serifs, no rounded or
  humanist display faces.
- **JetBrains Mono** for numbers, telemetry-style labels, axis ticks, and IDs.
  Use tabular figures wherever digits line up in a column.
- White on black for primary text; Graphene Grey for secondary.
- One headline voice: Inter 500, tracked to -0.045em on page titles and -0.03em
  on section titles. Hierarchy comes from size, not from extra weight.
- Small labels are sentence-case Inter. No uppercase micro labels.

## Layout

- One page column, 1240px, shared by header, content and footer.
- Separate with space first, then a single hairline. Do not box a chart, a
  section or a stat.
- Square corners on containers and the mark. Inputs and buttons may use a 2px
  radius at most.
- No gradients, glows, soft shadows, or glassmorphism. Flat fills and crisp thin
  strokes only.
- One `.cta-primary` per view: a square cyan block. Every filter, tab and toggle
  is the same quiet control (`frontend/src/controls.css`): words at rest, a flat
  plate when pressed.

## Data visualization

**Only the shaft is lit.** The mark has one solid cyan part in a drawing made of
strokes, and charts work the same way: the field is ink, and the one thing the
chart is about is Core Cyan.

- Ranked bars light the leader; scatters light the Pareto frontier; the treemap
  lights the largest raise and steps the rest down a teal ramp.
- Hover, focus or a pick moves the light. Choosing a maker lights that maker's
  points and dims the frontier.
- **Hue is for categories the reader must tell apart**, such as stacked countries
  or overlaid trend lines. Those series take the mid-tone data palette
  (`frontend/src/pages/patents/palette.ts`), in its fixed order, with a legend.
  Never color by maker or drive type as decoration.
- Rank with horizontal bars so names read straight. A log scale marks a position
  with a dot, because a bar length would misstate the ratio.
- Grids are solid hairlines, horizontal only where possible, with round ticks.
- Green marks verified data; amber/red marks unverified.

Keep one scale per chart, label the values a chart actually reaches, and take
chart text color from the theme tokens so it reads on black.

## Voice

- Numbers first, precise, and honest about provenance. Every actuator shows where
  its data came from and whether it has been spot-checked.
- Never use em dashes (also enforced by the repo's writing check).
