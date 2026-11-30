---
name: Warm Minimalist Trade Record
colors:
  surface: '#fff8f3'
  surface-dim: '#e2d8ce'
  surface-bright: '#fff8f3'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fcf2e7'
  surface-container: '#f7ece1'
  surface-container-high: '#f1e7db'
  surface-container-highest: '#ebe1d6'
  on-surface: '#1f1b14'
  on-surface-variant: '#4e4541'
  inverse-surface: '#353028'
  inverse-on-surface: '#f9efe4'
  outline: '#807570'
  outline-variant: '#d2c4be'
  surface-tint: '#6b5b54'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#251914'
  on-primary-container: '#938078'
  inverse-primary: '#d8c2b9'
  secondary: '#705b40'
  on-secondary: '#ffffff'
  secondary-container: '#fbdebb'
  on-secondary-container: '#766145'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#271904'
  on-tertiary-container: '#988062'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#f5ded5'
  primary-fixed-dim: '#d8c2b9'
  on-primary-fixed: '#251914'
  on-primary-fixed-variant: '#53433d'
  secondary-fixed: '#fbdebb'
  secondary-fixed-dim: '#dec2a1'
  on-secondary-fixed: '#271904'
  on-secondary-fixed-variant: '#56432a'
  tertiary-fixed: '#fbdebb'
  tertiary-fixed-dim: '#dec2a1'
  on-tertiary-fixed: '#271904'
  on-tertiary-fixed-variant: '#57432a'
  background: '#fff8f3'
  on-background: '#1f1b14'
  surface-variant: '#ebe1d6'
  surface-canvas: '#FCF9F5'
  surface-card: '#F8F4EF'
  surface-highlight: '#F0E8DF'
  espresso-deep: '#1C110C'
  espresso-elevated: '#2A1B14'
  espresso-subtle: '#3B291F'
  espresso-border: '#4F392B'
  brown-mid: '#634A38'
  brown-muted: '#795D47'
  brown-sand: '#887153'
  brown-light: '#A18A6B'
  peach-muted: '#C28F62'
  peach-base: '#D5A77D'
  peach-soft: '#E5BE99'
  peach-light: '#F5DFC6'
  peach-tint: '#FBF3EA'
  cream-stroke: rgba(222, 210, 193, 0.4)
  cream-nav: rgba(248, 244, 239, 0.88)
  feedback-error: '#8C2E24'
  feedback-success: '#3F5E4D'
typography:
  headline-xl:
    fontFamily: Sora
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
  headline-xl-mobile:
    fontFamily: Sora
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-lg:
    fontFamily: Sora
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
  headline-md:
    fontFamily: Sora
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  title-sm:
    fontFamily: Sora
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
  label-md:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system delivers an ultra-restrained, mobile-first utility aesthetic designed for rapid, one-handed physical trade recording. Balancing tactile warmth with strict functional austerity, the interface evokes calm focus, precision, and reliable discretion. 

Drawing from modern warm minimalism and organic functionalism, the visual tone strips away all commercial SaaS ornament—eliminating marketing banners, celebratory illustrations, metric clutter, avatar icons, and redundant explanatory text. In their place, it establishes an artisanal editorial calm using deep espresso tones, soft stone creams, muted earth browns, and gentle peach highlights. Every surface feels physical, grounded, and legible under high-glare field conditions, offering seamless recording ergonomics without visual friction.

## Colors

The palette establishes hierarchy strictly through light-and-dark tonal separation within the warm family, rather than saturated status accents. 

- **Primary (`#1C110C`)**: High-contrast espresso used for focal interactive triggers, primary buttons, bottom navigation active indicators, and high-priority headers.
- **Secondary (`#705B40`)**: Muted deep umber for secondary headings, inactive control states, icons, and structural subtitles.
- **Tertiary (`#F2D5B3`)**: Warm peach tone applied for active date states, selected pills, active filter toggles, and contextual highlights.
- **Neutral (`#EAE0D5`)**: Soft bone-cream foundation for secondary container fills, quiet input backgrounds, and subdued border dividers.

Contrast discipline is paramount: dark text and icons never sit on dark surfaces without high-value light ink, and pale peach fills are never paired with light typography. Feedback colors (`feedback-error` and `feedback-success`) remain earthy and desaturated, reserved strictly for explicit input validation and terminal save actions.

## Typography

The typography pairs the open, warm geometry of **Sora** for titles and top-level numbers with the streamlined utilitarian legibility of **Manrope** for form inputs, tabular values, and navigational labels.

Headers remain deliberately understated; screen headings are single words (`Dashboard`, `Calendar`, `New Trade`, `Records`) rendered without superfluous sub-captions or tracking flourishes. Data values within tables and lists prioritize vertical scanning; figures and party counterpart names retain clear visual weight via medium and semi-bold weights of Manrope to facilitate rapid reading on mobile viewports.

## Layout & Spacing

This design system uses a strict mobile-first single-column layout model with dynamic horizontal framing for tablet and desktop viewports (max container width capped at 540px centered for ergonomic trade entry).

### Spacing Rhythm & Grid
- **Screen Margins**: 16px (`1rem`) on handheld devices, expanding to 24px (`1.5rem`) on tablets.
- **Section Stack**: 12px (`0.75rem`) to 16px (`1rem`) gap between grouped recording inputs to eliminate vertical dead space while preventing accidental mis-taps.
- **Touch Targets**: All interactive elements (selectors, date cells, navigation triggers, compact plus icons) enforce a minimum 44px tap target height with 8px internal padding.
- **Bottom Navigation Clearance**: All scrollable canvases enforce an 88px bottom padding buffer to prevent the floating translucent navigation pill from occluding field inputs or confirmation actions.

## Elevation & Depth

Visual hierarchy is communicated through soft tonal surface shifts and fine warm borders rather than heavy, drop-shadowed layers.

- **Canvas Base**: `#FCF9F5` establishes the foundational warm plane.
- **Surface Elevation**: Cards, grouped field modules, and bottom sheets use `#F8F4EF` or `#F0E8DF`, defined by a hairline stroke of `1px solid rgba(222, 210, 193, 0.4)`.
- **Translucent Navigation Tier**: The bottom navigation bar floats above the content using `rgba(248, 244, 239, 0.88)` with a `backdrop-filter: blur(12px)` and a subtle `0 4px 20px rgba(28, 17, 12, 0.06)` ambient shadow.
- **Active / Focused Surfaces**: Inputs and selection drawers lift subtly using a crisp 1px border shift to `espresso-deep` (`#1C110C`) or `peach-base` (`#D5A77D`), eschewing saturated glow rings.

## Shapes

The shape vocabulary employs a generous, pill-forward language that softens the transactional nature of data entry:

- **Cards & Grouped Panels**: Large rounded corners (`rounded-2xl`, 16px) define content modules and bottom sheet drawers.
- **Action Buttons & Inputs**: Standardized on fully rounded pills or smoothed continuous curves (`rounded-xl` to `rounded-full`).
- **Bottom Navigation Bar**: Enclosed in a floating pill silhouette (`rounded-full`) anchored with safe-area spacing from screen edges.
- **Date Indicators & Unit Chips**: Pill and circular geometry (`rounded-full`) ensure touch boundaries are intuitively recognized without sharp corners.

## Components

### Buttons
- **Primary (+ New Trade / Save)**: Full-width or auto-width pill in `#1C110C` with `#FCF9F5` typography, 48px height, no decorative arrows or gradients.
- **Secondary / Ghost**: Hairline border (`rgba(222, 210, 193, 0.6)`) over `#F8F4EF` with `#1C110C` typography.
- **Compact Icon Actions**: 36px circle triggers (e.g., inline add party/product `+`) using subtle peach or cream surfaces with fine strokes.

### Inputs & Compact Selectors
- **Fields (Product, Seller, Buyer, Rate, Total Bill)**: Single-line 48px height containers, `#F8F4EF` fill, 1px border in `cream-stroke`. Labels placed distinctly as quiet, medium-weight 12px tags above inputs.
- **Unit Selector Chips**: Compact horizontal pills beside quantity inputs allowing instant selection of historical units (e.g., `kg`, `qtl`, `bags`).

### Cards & List Rows
- **Trade Rows**: Clean, borderless horizontal rows or subtly bordered panels (`#F8F4EF`). Left: Product name (Sora, bold) above Seller → Buyer flow (Manrope, regular). Right: Total bill figure (Sora, bold) above date. No decorative badges, avatar symbols, or tag pills.
- **Pinboard Tiles**: 2-column symmetric cards in varied tonal peach/cream fills (`#F5DFC6`, `#EAE0D5`) displaying solely product label and bold currency value.

### Bottom Navigation Bar
- A floating pill anchored 12px above the bottom viewport edge containing 5 destinations: Home, Calendar, Central Plus, Party Ledger, More.
- Rendered in translucent cream with hairline border and Lucide outline icons.
- Central plus icon is encased in a distinct `#1C110C` filled circle with an inverted cream icon.

### Sheets & Pickers
- Half-screen bottom sheets for Product, Party, and Notes entry, sliding over a dimmed `#1C110C` (30% opacity) scrim with continuous 24px top radii and a quiet drag handle.