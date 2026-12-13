---
name: SpaceScope
description: A graphite-and-signal-lime interface for understanding local storage.
colors:
  page: "#151914"
  page-deep: "#10130f"
  panel: "#1d221c"
  panel-raised: "#242a23"
  panel-soft: "#20261f"
  line: "#333b31"
  line-strong: "#465044"
  text: "#f0f3e8"
  muted: "#bec7b6"
  quiet: "#99a58f"
  lime: "#d0f078"
  lime-strong: "#c1e95c"
  lime-ink: "#1a2112"
  mint: "#83c9b0"
  blue: "#a4c5dc"
  amber: "#ecc66f"
  red: "#f08e81"
  danger: "#e47f73"
  category-0: "#d0f078"
  category-1: "#83c9b0"
  category-2: "#a4c5dc"
  category-3: "#e8c66c"
  category-4: "#ee9e77"
  category-5: "#c3a9dc"
  category-6: "#85b7a4"
  category-7: "#e699a0"
  category-8: "#a9b5a2"
  category-9: "#7d8977"
typography:
  display:
    fontFamily: "Manrope Variable, Segoe UI, sans-serif"
    fontSize: "clamp(46px, 6vw, 75px)"
    fontWeight: 760
    lineHeight: 1.02
    letterSpacing: "-0.055em"
  heading:
    fontFamily: "Manrope Variable, Segoe UI, sans-serif"
    fontSize: "clamp(31px, 4vw, 43px)"
    fontWeight: 740
    lineHeight: 1.16
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Manrope Variable, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "Manrope Variable, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 750
    lineHeight: 1.4
    letterSpacing: "0.1em"
  code:
    fontFamily: "Cascadia Code, SFMono-Regular, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "14px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  "2xl": "32px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.lime-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
  button-secondary:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#241310"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
  field-path:
    backgroundColor: "{colors.page-deep}"
    textColor: "{colors.text}"
    typography: "{typography.code}"
    rounded: "{rounded.sm}"
    padding: "0 13px"
    height: "46px"
  card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "19px 20px"
  chip-local:
    backgroundColor: "{colors.panel-soft}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "7px 10px"
  navigation-active:
    backgroundColor: "#293323"
    textColor: "{colors.lime}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "39px"
  category-block:
    backgroundColor: "#37442b"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "12px"
---

# Design System: SpaceScope

## Overview

**Creative North Star: "The Private Storage Observatory"**

SpaceScope should feel like a precise instrument for making a computer's storage legible: quiet graphite surfaces provide the working field, while signal lime marks the important path through a scan, a finding, or a next action. The visual voice is modern and product-focused, not a generic neon terminal; clarity and trust take precedence over spectacle.

The interface supports two related modes. The landing page persuades with a spacious headline and a clear local-privacy promise. Scan setup and results shift to a denser operating layout, where compact labels, aligned numbers, file-type artwork, and a persistent sidebar help people inspect data without losing context. Scanning is communicated with restrained orbital motion; the wait activity remains secondary to scan status.

**Key Characteristics:**
- Graphite, subtly green-tinted surfaces with thin, low-contrast borders.
- Signal lime reserved for primary actions, active navigation, progress, and positive emphasis.
- Manrope for interface hierarchy; monospace for paths and technical values.
- Data categories use a coordinated, muted accent palette rather than competing with the primary lime.
- Local processing and deliberate cleanup are visible product cues, not decorative claims.

## Colors

The palette is dark and botanical-neutral, with one high-visibility lime accent and quieter category colors for charts and file-type art.

### Primary
- **Signal Lime** (`#d0f078`): Primary actions, active navigation, scan progress, focus outlines, and selected states. Use with Lime Ink for legible button text.
- **Deep Signal Lime** (`#c1e95c`): Stronger lime variant for emphasized or pressed progress details; do not make it a second primary.

### Secondary
- **Soft Mint** (`#83c9b0`): A supporting data-series and scan-visualization color.
- **Air Blue** (`#a4c5dc`): A cool secondary data category; keep it within charts and explanatory illustration.
- **Warm Amber** (`#ecc66f`): Attention and quiz/quest accents, not a general action color.

### Tertiary
- **Soft Coral** (`#f08e81`): Error and warning communication.
- **Destructive Coral** (`#e47f73`): Destructive-action buttons, paired with dark ink and clear confirmation.

### Neutral
- **Graphite** (`#151914`): Main page canvas.
- **Deep Graphite** (`#10130f`): Recessed fields and scrollbar track.
- **Panel** (`#1d221c`): Default cards and results surfaces.
- **Raised Panel** (`#242a23`): Interactive, secondary, and raised surfaces.
- **Soft Panel** (`#20261f`): Quiet emphasis and grouped content.
- **Text** (`#f0f3e8`): Primary copy and important values.
- **Muted** (`#bec7b6`): Supporting copy.
- **Quiet** (`#99a58f`): Secondary labels, metadata, and low-priority copy.
- **Line** (`#333b31`) and **Strong Line** (`#465044`): Subtle dividers and stronger interactive outlines.

### Named Rules
**The Signal Rule.** Lime identifies the current action or state; it is not a background wash. Keep large areas of the interface graphite.

**The Data Color Rule.** The ten `category-*` tokens are for file-type and chart representation. Preserve their order and distinctions; do not reuse them as arbitrary UI status colors.

## Typography

**Display Font:** Manrope Variable (with Segoe UI, sans-serif fallback)  
**Body Font:** Manrope Variable (with Segoe UI, sans-serif fallback)  
**Label/Mono Font:** Manrope Variable for labels; Cascadia Code (with SFMono-Regular, Consolas, monospace fallback) for paths and technical values.

**Character:** Manrope keeps the landing page confident without making the dashboard feel editorial or oversized. Tabular figures and a restrained monospace face make sizes, paths, and scan metrics easier to compare.

### Hierarchy
- **Display** (weight 760, `clamp(46px, 6vw, 75px)`, line-height 1.02): Landing headline; reduce fluidly on smaller screens.
- **Heading** (weight 740, `clamp(31px, 4vw, 43px)`, line-height 1.16): Scan setup and major page introductions.
- **Section title** (weight 740, 13px, tight tracking): Dashboard sections and compact data panels.
- **Body** (weight 400, 14px, line-height 1.6): Default interface copy. Supporting dashboard text may be smaller where density requires it.
- **Label** (weight 750, 8–11px, letter-spaced, often uppercase): Statuses, section labels, and scan metadata. Keep it short and pair it with clear primary text.
- **Technical value** (Cascadia Code, 12px): Paths and technical identifiers; use tabular numerals for comparable sizes and quantities.

### Named Rules
**The Scale Rule.** Reserve the largest type for the landing-page promise and key storage totals. Dashboard labels stay compact, but must remain readable and never carry essential meaning by color or tiny uppercase text alone.

## Layout

The landing page uses a centered, bounded content column with a two-column hero on wide screens; the illustration supports rather than competes with the main call to action. At tablet widths the hero becomes a single column. Feature content and privacy assurance follow the hero in a clear vertical sequence.

The dashboard uses a fixed-width 250px desktop sidebar and a flexible content region. The main dashboard content is centered at a maximum width of 1240px, with 32px horizontal inset on wide screens; tighten the inset to 23px at narrower desktop widths and 15px on mobile. Below 780px, the sidebar becomes an off-canvas drawer with a scrim and explicit trigger. Reflow multi-column summaries to one column rather than compressing their data.

Use the existing compact spacing rhythm (roughly 4, 8, 12, 16, 24, and 32px). Align labels, values, controls, and file rows consistently. Let charts, treemaps, and large-file tables use available width; allow their contents to scroll or reflow rather than introducing horizontal page overflow.

## Elevation & Depth

Depth comes primarily from small shifts in graphite tone and thin green-gray borders. Cards are mostly flat; the shared shadow (`0 18px 45px -26px rgba(0, 0, 0, .8)`) is reserved for focal surfaces such as the storage illustration and scan setup. Use a stronger shadow sparingly for a floating note or overlay. Active and hover states should be communicated first through surface, border, and text-color changes.

### Shadow Vocabulary
- **Focal surface** (`0 18px 45px -26px rgba(0, 0, 0, .8)`): Landing illustration and scan setup panel.
- **Floating note** (`0 12px 25px -14px #000`): A compact annotation layered over an illustration.

### Named Rules
**The Layering Rule.** Establish ordinary hierarchy with tone and borders; reserve shadows for surfaces that genuinely float above their surroundings.

## Shapes

Use softly squared geometry: 8px for compact controls and navigation, 9–12px for buttons and interactive panels, and 12–15px for larger cards. The 14px shared radius is the general surface reference, not a mandate to give every element identical corners. Status chips may be fully pill-shaped. Borders are thin and understated; avoid hard, high-contrast outlines except for keyboard focus and clear validation states.

## Components

### Buttons
- **Shape:** Softly squared, 10px radius; compact buttons are 9px.
- **Primary:** Signal Lime with Lime Ink; 42px minimum height and 16px horizontal padding. Large calls to action are 52px high with 21px horizontal padding.
- **Hover / Focus:** Lift by 1px and shift the surface slightly brighter. Use a 2px signal-lime focus outline with 3px offset; preserve a visible focus state.
- **Secondary / Ghost / Tertiary:** Raised graphite with a subtle border for secondary actions; transparent with a line border for muted actions; use text-only actions for low-priority navigation.
- **Destructive:** Coral fill with dark text, used only after explicit review and confirmation.

### Chips
- **Style:** Compact pill or small rounded rectangle on a muted panel, with subdued text and a thin border when the distinction matters.
- **State:** Pair local/privacy and scan states with a dot or icon and a text label. Color reinforces the label; it does not replace it.

### Cards / Containers
- **Corner Style:** 12px common; 14–15px for larger setup or illustration surfaces.
- **Background:** Panel for standard content; raised or soft panel for focused, grouped, or interactive areas.
- **Shadow Strategy:** Flat by default; see Elevation & Depth for the few focal surfaces.
- **Border:** One low-contrast green-gray border; strengthen it for selected and hover states.
- **Internal Padding:** Around 18–20px for dashboard cards and 24–25px for the scan setup surface. Dense rows use their own tighter rhythm.

### Inputs / Fields
- **Style:** Deep graphite background, 1px strong-line border, 9px radius, 46px height. Disk paths use the monospace face.
- **Focus:** Signal-lime border with a subtle 3px translucent halo and the global visible focus outline.
- **Error / Disabled:** Use a coral-tinted error surface with readable copy. Disabled controls remain legible and clearly non-interactive.

### Navigation
- **Style:** Dashboard sidebar is a 250px desktop rail with compact labels and 39px menu targets.
- **Default / Hover / Active:** Muted text by default; hover adds a raised graphite surface; active adds a dark green panel, subtle border, and signal-lime icon and text.
- **Mobile:** Use the existing off-canvas drawer, scrim, and close-on-selection behavior. Keep the trigger visible and the active item identifiable.

### Storage Visualization
File-type blocks and category artwork are part of the product's visual language: make each category recognizable, use the matching `category-*` accent consistently, and label important values directly. Treemap area represents storage volume; never make decorative artwork the only explanation of a data point.

### Scan Progress
Use a calm orbital visualization with a few file-like markers and a clear live status. Communicate that scan duration depends on storage size, keep progress and current path readable, and respect reduced-motion preferences. The optional Storage Scout activity is secondary, uses practice data, and must not imply it changes the scan.

## Do's and Don'ts

### Do:
- **Do** keep the graphite-and-signal-lime palette and preserve the semantic roles of its tokens.
- **Do** present the local-only promise where users make a scan decision and review findings.
- **Do** use direct labels, tabular figures, and the ten category colors to make storage data scannable.
- **Do** keep the dashboard dense but structured with consistent alignment, quiet separators, and responsive reflow.
- **Do** show keyboard focus, readable disabled/error states, and reduced-motion behavior.
- **Do** explain cleanup safety and destructive actions in plain language.

### Don't:
- **Don't** use lime as a large decorative background or introduce a second competing primary accent.
- **Don't** repurpose category colors as generic status colors or rely on color alone to communicate meaning.
- **Don't** use bright white borders, heavy shadows on every card, or excessive nested containers.
- **Don't** make scan animation more prominent than scan status or block the waiting experience with the mini-game.
- **Don't** imply that file data leaves the local machine or that cleanup is risk-free.
- **Don't** make critical labels or controls too small to read on mobile.
