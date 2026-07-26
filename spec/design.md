# eGovPH Visual Design System

## Overview

eGovPH uses a **bright, citizen-friendly government-service interface** built on a white canvas (`{colors.canvas}` — #ffffff), strong royal blue (`{colors.brand-blue}` — #2463e8), deep Philippine blue (`{colors.brand-blue-deep}` — #052b9f), and a restrained national-yellow accent (`{colors.brand-yellow}` — #f4c400). The visual system avoids the dense, formal appearance often associated with government portals. Instead, services are presented as approachable circular icons, softly rounded cards, lightweight navigation, and large promotional banners.

The mobile dashboard is the strongest expression of the system. It behaves like a service hub rather than a conventional form-heavy government application: identity and greeting appear first, common services are organized into compact icon groups, agency announcements use wide image banners, and persistent bottom navigation keeps the most important destinations visible. A large circular Mobile ID / Digital ID action sits above the navigation bar as the dominant anchor.

The system combines two visual modes:

1. **Functional app UI** — white surfaces, pale-blue service tiles, blue outline icons, compact cards, dark neutral text, and very subtle elevation.
2. **Public campaign imagery** — deep royal-blue backgrounds, bold yellow arcs, Filipino citizens, government-service screenshots, and large device mockups.

The design feels official through its national color palette and government identity, but friendly through rounded geometry, simple illustrations, clear spacing, and conversational typography. The interface should never feel like a corporate SaaS dashboard, a financial app, or an overly futuristic government portal.

**Key Characteristics:**
- White-first mobile canvas with royal-blue interaction color.
- Deep-blue and yellow are strongest in promotional surfaces, not across every functional screen.
- Services appear as circular or softly rounded icon tiles with minimal labels.
- Icons use a blue-outline illustration style with small yellow and red details.
- Wide campaign and agency banners provide visual hierarchy between utility sections.
- Cards use soft 12–18px corners, light gray-blue borders, and minimal shadows.
- Bottom navigation uses five destinations with a raised circular center action.
- Typography is rounded, geometric, and approachable rather than bureaucratic.
- Philippine identity is communicated through color, imagery, and selective cultural graphics—not through constant flag decoration.
- The system is information-dense but visually quiet: white space and grouped modules prevent the dashboard from becoming overwhelming.

---

## Colors

### Brand & Accent

- **Brand Blue** (`{colors.brand-blue}` — #2463e8): The principal interactive color. Used for active navigation icons, primary buttons, links, selected tabs, icon strokes, focus indicators, and the raised center action.
- **Brand Blue Strong** (`{colors.brand-blue-strong}` — #174fd2): Used for pressed states, stronger icon outlines, compact badges, and text links requiring higher contrast.
- **Brand Blue Deep** (`{colors.brand-blue-deep}` — #052b9f): The primary campaign and marketing background. Used behind device mockups, promotional posters, splash screens, and major government-brand moments.
- **Brand Blue Dark** (`{colors.brand-blue-dark}` — #031f78): Used in darker marketing bands, footer surfaces, deep decorative shapes, and high-contrast text over yellow.
- **Brand Yellow** (`{colors.brand-yellow}` — #f4c400): The main national accent. Used in promotional arcs, small icon details, selected illustrations, announcement highlights, and campaign clothing or props.
- **Brand Yellow Soft** (`{colors.brand-yellow-soft}` — #fff4b8): Used for pale informational cards and supporting decorative backgrounds.
- **Brand Red** (`{colors.brand-red}` — #e4474f): Used sparingly in logo details, notification dots, “New” badges, urgent indicators, and patriotic illustration accents.
- **Sky Blue** (`{colors.sky-blue}` — #58bfea): Used in weather surfaces, maps, secondary illustrations, and environmental information.
- **Fresh Green** (`{colors.fresh-green}` — #5dbb73): Used in eGovAI, environment, success, and low-emphasis positive indicators.

### Surface

- **Canvas** (`{colors.canvas}` — #ffffff): Default application floor and card surface.
- **App Background** (`{colors.app-background}` — #f8faff): A near-white blue-gray used behind stacked cards and long service lists.
- **Surface Soft Blue** (`{colors.surface-soft-blue}` — #f1f5ff): Circular service-icon backgrounds, selected cards, filter controls, and lightweight information containers.
- **Surface Blue Tint** (`{colors.surface-blue-tint}` — #eaf1ff): Stronger selected or active surface.
- **Surface Soft Gray** (`{colors.surface-soft-gray}` — #f4f6f9): Search fields, disabled controls, separators, and secondary sections.
- **Surface Elevated** (`{colors.surface-elevated}` — #ffffff): Cards and floating navigation surfaces; elevation is created through shadow and border rather than a different fill.
- **Overlay Dark** (`{colors.overlay-dark}` — rgba(4, 19, 58, 0.64)): Image overlays and modal scrims.

### Hairlines & Borders

- **Hairline** (`{colors.hairline}` — #e5e9f1): Default card, field, and list-row border.
- **Hairline Blue** (`{colors.hairline-blue}` — #d8e4ff): Borders around selected controls and identity cards.
- **Hairline Strong** (`{colors.hairline-strong}` — #cbd2df): Higher-contrast dividers and inactive input outlines.
- **Divider** (`{colors.divider}` — #edf0f5): Light separators between rows and dashboard modules.

### Text

- **Ink** (`{colors.ink}` — #20242c): Main headings and high-priority content.
- **Ink Strong** (`{colors.ink-strong}` — #101319): Highest-contrast page titles and critical values.
- **Body** (`{colors.body}` — #515865): Default body copy and service labels.
- **Body Soft** (`{colors.body-soft}` — #727a88): Metadata, dates, helper copy, and inactive navigation labels.
- **Muted** (`{colors.muted}` — #9aa1ad): Disabled labels, placeholder text, and minor captions.
- **On Blue** (`{colors.on-blue}` — #ffffff): Text and icons placed over blue surfaces.
- **On Yellow** (`{colors.on-yellow}` — #082779): Text placed over yellow promotional surfaces.

### Semantic

- **Success** (`{colors.success}` — #2da66f): Verified identity, completed requests, successful transactions.
- **Success Soft** (`{colors.success-soft}` — #e9f8f0): Success card and badge background.
- **Warning** (`{colors.warning}` — #f2a900): Pending action, approaching deadlines, limited availability.
- **Warning Soft** (`{colors.warning-soft}` — #fff5da): Warning card background.
- **Danger** (`{colors.danger}` — #df454d): Failed requests, urgent reports, destructive actions, notification badges.
- **Danger Soft** (`{colors.danger-soft}` — #fdecee): Error card background.
- **Information** (`{colors.information}` — #2463e8): General guidance, active progress, and system notices.
- **Information Soft** (`{colors.information-soft}` — #edf3ff): Informational card background.

### Color Principles

The white canvas and royal-blue interaction color carry almost all functional screens. Deep blue and bright yellow create recognition on promotional artwork, but should not flood ordinary task screens. A service form, list, or profile page should remain mostly white.

Yellow is a **supporting identity accent**, not the default action color. Red is reserved for attention, urgency, and small identity details. Multicolor iconography is allowed, but each icon should still read primarily as blue.

Avoid using the red, blue, and yellow combination in equal proportions on every component. The national palette should feel curated rather than decorative.

---

## Typography

### Font Family

The observed interface uses a rounded geometric sans-serif with soft terminals and clear numerals. **Poppins** is the closest practical recreation for headings, labels, and friendly interface copy. Use **Inter** as the fallback for denser administrative and long-form content.

Recommended stack:

```css
font-family:
  "Poppins",
  "Inter",
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  Roboto,
  Arial,
  sans-serif;
```

Use Poppins for:
- greetings
- page and card titles
- navigation labels
- buttons
- service names
- campaign headings

Use Inter or the system font for:
- long government instructions
- forms
- policy copy
- tables
- IDs and long alphanumeric values

The visual voice is friendly and rounded, but not playful. The interface avoids condensed fonts, strong serifs, or highly technical monospace except where a code or identifier genuinely requires it.

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.display-xl}` | 52px | 700 | 1.08 | -0.8px | Marketing hero headings |
| `{typography.display-lg}` | 40px | 700 | 1.12 | -0.5px | Website campaign and major section headings |
| `{typography.display-md}` | 32px | 700 | 1.18 | -0.3px | App promotional headings and large values |
| `{typography.heading-xl}` | 26px | 700 | 1.25 | -0.2px | Mobile page titles |
| `{typography.heading-lg}` | 22px | 700 | 1.3 | 0 | Dashboard and modal headings |
| `{typography.heading-md}` | 18px | 600 | 1.35 | 0 | Card and section titles |
| `{typography.heading-sm}` | 16px | 600 | 1.4 | 0 | List groups and service-panel titles |
| `{typography.body-lg}` | 16px | 400 | 1.55 | 0 | Introductory copy and important instructions |
| `{typography.body-md}` | 14px | 400 | 1.5 | 0 | Default mobile body |
| `{typography.body-sm}` | 13px | 400 | 1.45 | 0 | Secondary details and metadata |
| `{typography.label}` | 12px | 500 | 1.35 | 0 | Service tiles and bottom navigation |
| `{typography.caption}` | 11px | 400 | 1.4 | 0.1px | Dates, hints, image captions |
| `{typography.button}` | 14px | 600 | 1.0 | 0 | Buttons |
| `{typography.badge}` | 10px | 600 | 1.0 | 0.1px | “New,” counts, compact status pills |

### Principles

- Use **sentence case**, not constant uppercase.
- Greetings may use a stronger 600–700 weight and brand-blue color.
- Service names stay compact and may wrap to two lines.
- Bottom-navigation labels remain small but readable; selected labels use blue and medium weight.
- Large numbers such as temperature, queue position, or document count may use `{typography.display-md}`.
- Button text is semibold but not heavily tracked.
- Long government names should wrap naturally rather than shrinking below readable size.
- Headings should feel welcoming, not like formal legal proclamations.

### Note on Font Accuracy

The exact production typeface was not confirmed from the publicly accessible screenshots. Poppins is the recommended recreation because it matches the rounded geometry and friendly proportions closely. Where Poppins becomes too wide for dense screens, use Inter without altering the rest of the visual system.

---

## Layout

### Spacing System

- **Base unit:** 4px.
- **Tokens:** `{spacing.xxs}` 4px · `{spacing.xs}` 8px · `{spacing.sm}` 12px · `{spacing.md}` 16px · `{spacing.lg}` 20px · `{spacing.xl}` 24px · `{spacing.xxl}` 32px · `{spacing.section}` 40px · `{spacing.hero}` 64px.
- **Mobile horizontal gutter:** 16px on compact screens; 20px on standard screens.
- **Card internal padding:** 14–16px for compact cards; 20px for large dashboard cards.
- **Module spacing:** 20–24px between home-dashboard sections.
- **Service-grid gap:** 12–16px horizontally and 16–20px vertically.
- **List-row padding:** 14–16px vertical, 16px horizontal.
- **Marketing section padding:** 64–96px desktop, 40–56px mobile.

### Mobile Grid

The app is designed around a single vertical stream with modular content blocks.

- **Viewport reference:** 360–430px wide.
- **Primary grid:** 4 service icons per row on standard phones.
- **Compact grid:** 3 service icons per row below approximately 350px.
- **Card width:** Full content width inside the 16–20px page gutter.
- **Banner ratio:** Approximately 2.0:1 to 2.4:1.
- **Information-card grid:** 2-up for small weather, signal, and eGovAI cards.
- **Bottom navigation:** Full width, fixed, safe-area aware.
- **Raised center action:** Visually overlaps the navigation bar by 10–16px.

### Website Grid

- **Maximum content width:** 1200–1280px.
- **Hero:** 12-column layout with text and people/device imagery sharing the frame.
- **Device mockup:** Usually occupies 5–6 columns.
- **Feature content:** 2-up or 3-up card grids.
- **Promotional photography:** May bleed to the viewport edge.
- **Government-service sections:** Use centered content with generous white margins.
- **Marketing footer:** Deep blue rather than black.

### Whitespace Philosophy

The interface uses white space to reduce the mental load of a large service catalog. Individual modules are visually separated without heavy panels. Most content sits directly on the white canvas; cards are reserved for banners, weather, identity, highlighted tools, and grouped information.

The dashboard should never resemble a tiled analytics dashboard where every item has a border. Service shortcuts remain visually lightweight: pale circular icon background, icon, label, and optional badge.

---

## Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| Flat | White surface, no shadow | Page canvas, ordinary lists, headings |
| Hairline | 1px `{colors.hairline}` | Search fields, list rows, simple cards |
| Soft card | White surface + `0 3px 12px rgba(22, 55, 122, 0.07)` | Information cards, profile cards |
| Raised card | White surface + `0 8px 24px rgba(20, 54, 126, 0.12)` | Floating sheets, highlighted tools |
| Floating action | Brand-blue circle + `0 8px 20px rgba(36, 99, 232, 0.28)` | Center Mobile ID / Digital ID action |
| Campaign depth | Device photography, people, overlapping blue/yellow shapes | Website hero and promotional banners |

The system uses soft elevation rather than dark drop shadows. Shadows have a cool-blue tint to harmonize with the brand.

### Decorative Depth

- **National Arc** (`{component.national-arc}`): Oversized yellow and blue curved bands used in campaign posters and marketing compositions. The curves may enter from an edge and should never sit behind dense body copy.
- **Geometric Blue Pattern** (`{component.blue-pattern}`): Low-contrast angular pattern over deep-blue backgrounds. It adds visual texture without competing with people or device screenshots.
- **Soft Dot Pattern** (`{component.dot-pattern}`): Pale blue dots or small abstract shapes used on white promotional backgrounds.
- **Device Float** (`{component.device-float}`): Phone mockups use realistic perspective and a soft cast shadow, creating stronger depth than the flat UI itself.
- **Hero Cutout** (`{component.hero-cutout}`): Filipino citizens are photographed or cut out against a clean background and positioned beside the app mockup.

Functional app screens do not use decorative background patterns behind forms or lists.

---

## Shapes

### Border Radius Scale

| Token | Value | Use |
|---|---|---|
| `{rounded.xs}` | 4px | Tiny badges and progress details |
| `{rounded.sm}` | 8px | Chips, compact controls, small thumbnails |
| `{rounded.md}` | 12px | Inputs, buttons, list containers |
| `{rounded.lg}` | 16px | Standard cards and banners |
| `{rounded.xl}` | 20px | Featured dashboard and identity cards |
| `{rounded.xxl}` | 28px | Bottom sheets and large mobile surfaces |
| `{rounded.full}` | 9999px / 50% | Service icons, avatar, floating center action |

The dominant geometry is a combination of softly rounded rectangles and circles. Unlike a consumer-finance app, eGovPH does not use extreme pill shapes for every control. Unlike an enterprise portal, it avoids sharp rectangular cards.

### Icon Geometry

Service icons use:
- circular pale-blue tile
- blue outer stroke
- simple pictogram
- small yellow secondary detail
- occasional red badge or alert
- 48–56px tile size
- 24–30px icon size

The icon drawing style should remain consistent even when services come from different agencies.

### Banner Geometry

- Wide 16px rounded rectangle.
- Image or illustration may bleed to all four edges.
- Text stays within a protected safe area.
- CTA may appear as a small text link with a circular arrow.
- Banner carousels use small dot indicators, not large arrows.

---

## Components

### App Header

**`app-header-home`** — A spacious white top region containing the eGovPH logo, a greeting such as “Mabuhay, Josie,” optional verification indicator, date or location metadata, and a notification icon. The header is not enclosed in a card. Logo and greeting use blue, while secondary information uses `{colors.body-soft}`.

**`app-header-standard`** — Used on internal screens. Height approximately 52–56px, white background, centered title, left back arrow, and optional right action. A thin divider appears only when content scrolls beneath it.

**`notification-button`** — 40–44px circular touch target with a blue outline bell icon. Unread state uses a small `{colors.brand-red}` dot at the top-right.

### Search

**`service-search`** — Full-width search field on the dashboard and service-list pages. Background `{colors.canvas}` or `{colors.surface-soft-gray}`, 1px `{colors.hairline}`, rounded `{rounded.md}`, height 44–48px. Placeholder text is short: “Search services.” Search icon is blue or muted gray and aligned to the right or left according to the selected layout.

**`search-with-filter`** — Search field paired with a compact filter icon button. The filter control uses a 40–44px square with `{rounded.md}` and a pale-blue background.

### Service Navigation

**`service-grid`** — A 4-column mobile grid of compact service shortcuts. No surrounding card. Each item includes a circular icon tile, a label below, and optional status badge.

**`service-tile`** — 72–82px wide visual unit. Icon background `{colors.surface-soft-blue}`, 52–56px diameter, label `{typography.label}`, maximum two lines. The full tile is the touch target.

**`service-tile-active`** — Same geometry as the default but with stronger `{colors.surface-blue-tint}`, blue label, and optional blue outline.

**`service-tile-new`** — Adds a small red rounded badge reading “New” above the icon tile. Badge must not cover the primary icon.

**`horizontal-service-strip`** — Horizontally scrollable service categories used on newer dashboards. Items retain circular icon geometry, with a partial next tile visible to indicate scrolling.

**`more-service-tile`** — Circular pale-blue tile carrying three small blue/yellow/red dots. It visually matches service tiles rather than using a generic hamburger icon.

### Banners

**`campaign-banner`** — Wide dashboard card with original government campaign artwork, agency identity, short headline, and one lightweight CTA. Rounded `{rounded.lg}`. The banner may use white, pale blue, or an image background. Text must remain readable without overlaying complex faces.

**`news-banner-carousel`** — Rotating set of agency and public-service announcements. Each slide uses the same aspect ratio and corner radius. Pagination dots appear below or inside the bottom edge. Automatic movement must not be too fast.

**`compact-promo-card`** — Smaller promotional module for a service such as Jobs, AI, weather, or local government. Uses a soft illustration and short heading. May sit inside a 2-column grid.

### Cards

**`information-card`** — General white card with `{rounded.lg}`, 1px hairline or very soft shadow, 16px padding. Used for weather summaries, signal tests, service notices, and account status.

**`weather-card`** — Blue or sky-blue gradient card with white temperature, weather icon, city, and short condition text. Rounded `{rounded.lg}`. The gradient is reserved for weather rather than becoming a global card treatment.

**`weather-detail-card`** — Darker blue internal panel used inside weather pages. Carries hourly values in a horizontal strip and maintains white text.

**`signal-tester-card`** — Pale blue or white card with a gauge illustration. Numeric status is visually dominant; supporting label remains compact.

**`egov-ai-card`** — Soft green or pale green card featuring the eGovAI character. The character is friendly and rounded, but the card remains simple and avoids chatbot-style neon effects.

**`identity-card`** — Digital ID / Mobile ID presentation card. Uses a precise border, light security pattern, government identity marks, portrait, QR code, and structured fields. Unlike ordinary cards, it may contain fine lines, security graphics, or subtle gradients.

**`profile-summary-card`** — White or pale-blue card containing avatar, full name, email or phone, verification badge, and profile actions. Radius `{rounded.lg}`.

**`service-list-card`** — White rounded container holding multiple list rows. Used for NGA, LGU, and agency services. Internal rows are separated by `{colors.divider}` rather than individual card borders.

### Lists

**`service-list-row`** — 56–68px high row with a circular agency icon at left, service or agency name, optional description, and blue chevron at right. The row itself stays white.

**`category-list-row`** — Similar to the service row but uses a text category and smaller icon. Good for local government categories such as business permits, tourism, and information websites.

**`document-list-row`** — File or identity row with leading document icon, title, status, and optional download or view action.

**`settings-row`** — Text-forward row with a leading icon, title, optional current value, and trailing chevron or switch.

### Tabs and Filters

**`segmented-tab-bar`** — Text tabs such as “By Category” and “By Agency.” Tabs sit on white with a thin blue underline for the active item. No filled pill background.

**`category-chip`** — Optional compact filter chip with pale-blue background and 8px radius. Selected state uses brand-blue fill and white text.

**`filter-sheet`** — Bottom sheet with white background, `{rounded.xxl}` top corners, clear title, stacked controls, and full-width primary action.

### Buttons

**`button-primary`** — Brand-blue background, white text, 48px height, `{rounded.md}`, horizontal padding 20–24px, `{typography.button}`. Use for the single strongest action on a screen.

**`button-secondary`** — White background, blue text, 1px `{colors.hairline-blue}`, 48px height, `{rounded.md}`.

**`button-soft`** — Pale-blue background, brand-blue text, no visible border. Used for lower-emphasis actions.

**`button-text`** — Blue text, no container. Used for “View all,” “Manage,” and banner CTAs.

**`button-icon`** — 40–48px circular or 12px-rounded control with a single blue or neutral icon.

**`button-danger`** — Red text or red fill depending on severity. Red fill is reserved for final destructive confirmation.

**`floating-id-action`** — The signature raised center control in bottom navigation. 56–64px brand-blue circle, white ID-card icon, `{rounded.full}`, and strong but soft blue shadow. It overlaps the navigation surface and includes a text label below or within the navigation item.

### Bottom Navigation

**`bottom-navigation`** — White fixed navigation surface with five destinations, 72–84px height plus device safe area. Uses minimal or no top border and a subtle upward shadow.

**`bottom-nav-item`** — Icon above label, approximately 24px icon and 11–12px label. Inactive state uses dark gray; active state uses brand blue.

**`bottom-nav-center-item`** — Contains `{component.floating-id-action}`. It is visually dominant but aligned with the navigation’s semantic order.

The exact labels may vary by release, but the visual logic remains:
- four ordinary destinations
- one raised identity-related center action
- compact icon-over-label composition

### Inputs & Forms

**`text-input`** — White or soft-gray background, 1px hairline, 48–52px height, rounded `{rounded.md}`, 14px text. Label appears above. Focus state uses a 2px blue border or blue focus ring.

**`phone-input`** — Standard text field with country-code prefix. Prefix area uses a subtle divider rather than a separate dark block.

**`select-input`** — Same geometry as text input with a down chevron on the right.

**`date-input`** — Same geometry with calendar icon. Date format stays human-readable.

**`otp-input-group`** — Individual 44–48px boxes with 10–12px radius, centered digits, blue focus border, and 8px gap.

**`consent-checkbox`** — Rounded 18–20px checkbox. Selected state uses brand blue with a white checkmark.

**`form-help-card`** — Pale-blue information card with small blue icon, short explanation, and optional text link.

### Modals and Sheets

**`bottom-sheet`** — White panel entering from the bottom with 24–28px top corners, drag indicator, 20px horizontal padding, and safe-area bottom spacing.

**`confirmation-modal`** — Centered white card with 20px radius, title, short explanation, and two stacked or side-by-side actions.

**`alert-banner`** — Full-width rounded notification inside the content flow. Background color follows semantic state. Icon, title, and message are left aligned.

### Marketing Website Components

**`marketing-top-nav`** — White navigation bar with eGovPH identity at left and a compact set of page links or download actions at right. It remains visually lightweight and may become a hamburger menu on smaller screens.

**`marketing-hero`** — White or deep-blue hero combining a large citizen photograph, phone mockup, short public-service headline, and blue/yellow decorative arcs. The person and device are the visual subjects.

**`device-showcase`** — Large mobile-device mockup displaying the actual eGovPH dashboard. May be angled slightly and accompanied by a soft realistic shadow.

**`national-arc`** — Thick blue or yellow curved band entering from the edge of a composition. Used as a framing device, not as a text container.

**`blue-pattern-band`** — Deep-blue section with a low-opacity geometric pattern. Used behind white headlines, device images, or service statistics.

**`download-badge-group`** — Apple App Store and Google Play badges displayed side by side. Badges retain their official proportions and are never redrawn.

**`feature-explainer-card`** — White card with pale-blue icon, title, and brief description. Used to explain identity, services, security, or convenience on the public website.

**`campaign-person-cutout`** — Photo of a Filipino citizen or public-service worker cut out against white or blue. Clothing may use yellow or blue to reinforce the palette.

### Signature Components

**`national-color-arc`** — Large blue and yellow curved ribbons used on splash artwork, store screenshots, and marketing posters. Red is usually absent from the large shape and appears only as a small supporting accent.

**`raised-mobile-id`** — The central bottom-navigation action. Its circular form, blue fill, white ID icon, and raised position are among the interface’s most recognizable elements.

**`service-icon-circle`** — Pale-blue circular container with a blue outline illustration and a small yellow detail. This is the signature service-discovery pattern.

**`egovai-character`** — Friendly government-assistant character used as a floating launcher or card illustration. It appears inside a circular or soft card and should not dominate serious identity or transaction screens.

### Footer

**`marketing-footer`** — Deep-blue footer with white primary links, lighter blue or white-muted secondary text, agency marks, privacy links, and contact information. Yellow may appear as a narrow accent or decorative corner, but the footer remains predominantly blue.

---

## Do's and Don'ts

### Do

- Use a white canvas for functional screens.
- Use `{colors.brand-blue}` for active states, primary actions, and icon emphasis.
- Reserve deep blue and yellow for campaigns, splash screens, and strong identity moments.
- Present high-frequency services as circular icon tiles.
- Use blue-outline icons with small yellow details for visual consistency.
- Keep dashboard cards softly rounded and lightly elevated.
- Use wide illustrated banners to separate utility sections.
- Keep one clear dominant action per screen.
- Give Mobile ID / Digital ID a visually prominent circular action.
- Use sentence-case labels and friendly, direct language.
- Keep list rows simple: icon, title, optional description, chevron.
- Use original photography of Filipino citizens and public-service contexts.
- Maintain generous spacing around identity and verification content.
- Let real app screenshots and device mockups carry marketing depth.
- Use pale blue as the default selected or supporting surface.
- Keep bottom navigation permanently readable and safe-area aware.

### Don't

- Don't turn ordinary app pages into deep-blue screens.
- Don't use yellow as the main CTA fill.
- Don't place red, yellow, and blue equally on every card.
- Don't surround every service tile with a bordered rectangle.
- Don't use heavy shadows or strong glassmorphism.
- Don't mix filled, outline, 3D, and photographic icon styles in one service grid.
- Don't use sharp corners on core mobile cards.
- Don't make the interface look like a banking application.
- Don't use dense enterprise-style sidebars in the mobile experience.
- Don't place decorative arcs behind small body text.
- Don't use overly futuristic AI imagery.
- Don't animate promotional banners aggressively.
- Don't allow agency banners to use inconsistent heights or corner radii.
- Don't hide primary services inside multiple nested menus.
- Don't reduce labels below 11px to force them into one line.
- Don't use patriotic decoration as a substitute for clear hierarchy.
- Don't copy political campaign imagery into neutral service screens.
- Don't place a large floating assistant over bottom-navigation controls.

---

## Responsive Behavior

### Breakpoints

| Name | Width | Key Changes |
|---|---|---|
| Compact Mobile | < 350px | Service grid becomes 3-up; gutters reduce to 16px; card padding reduces slightly |
| Mobile | 350–767px | 4-up service grid; fixed bottom navigation; full-width banners and cards |
| Tablet | 768–1023px | 5–6 service icons per row; dashboard may use two columns; bottom nav may become a rail |
| Desktop | 1024–1439px | Public website uses 12-column grid; app simulations remain device-width; 3-up feature cards |
| Wide | ≥ 1440px | Maximum content width 1280px; larger hero spacing; device and people imagery gain breathing room |

### Touch Targets

- `{component.service-tile}` uses a full target of at least 68 × 72px.
- `{component.button-primary}` is at least 48px high.
- `{component.button-icon}` is at least 44 × 44px.
- `{component.bottom-nav-item}` spans the full available navigation segment.
- `{component.floating-id-action}` is 56–64px in diameter.
- List rows remain at least 56px high.
- Tabs use enough horizontal and vertical padding to create a minimum 44px interaction area.

### Collapsing Strategy

- Service grids reduce column count rather than shrinking icons.
- Two-up information cards become one-up when content would wrap poorly.
- Banner artwork crops responsively but retains protected text and face areas.
- Website hero changes from side-by-side to stacked: text first, device/person image second.
- Public website navigation collapses to a white full-height sheet or drawer.
- Bottom navigation remains fixed on mobile; on tablet it may become a left navigation rail.
- Long agency lists remain single-column until desktop.
- Tables should transform into labeled cards on mobile rather than horizontal overflow whenever possible.

### Image Behavior

- Device mockups retain their full frame and never crop the screen itself.
- Person cutouts may crop below the waist on mobile.
- Campaign banners use `object-fit: cover` with protected subject focal points.
- Agency logos use `object-fit: contain` and consistent maximum boxes.
- Service icons are vector-first and remain crisp at all densities.
- Digital ID images preserve their aspect ratio and are never stretched.
- Promotional patterns scale and crop without changing the dominant blue/yellow balance.

---

## Iteration Guide

1. Focus on one component at a time and reference its token key, such as `{component.service-tile}` or `{component.campaign-banner}`.
2. New functional screens default to `{colors.canvas}` with blue interaction accents.
3. New service shortcuts default to `{component.service-icon-circle}` rather than rectangular cards.
4. Use `{token.refs}` for all colors, spacing, typography, radius, and elevation values.
5. Variants such as `-active`, `-selected`, `-warning`, and `-disabled` should be documented separately.
6. Preserve the hierarchy: greeting → search → services → campaign banner → information cards → bottom navigation.
7. Introduce yellow only after the blue-and-white structure works without it.
8. New icons should be tested beside existing icons at 24px and inside a 52–56px circle.
9. New dashboard modules should use an existing card or list pattern before inventing a new container.
10. Use real long agency names and Filipino text during layout testing.
11. Avoid using marketing patterns inside transaction and identity flows.
12. When emphasis is unclear, increase spacing and hierarchy before increasing saturation or shadow.
13. Maintain the raised Mobile ID action only when identity is genuinely a primary destination.
14. Keep campaign compositions citizen-centered: person + device + public-service message.
15. Check every screen in both a 360px and 430px viewport before approving the layout.

---

## Known Gaps

- The exact production font family and weight mapping were not exposed in the analyzed public screenshots. Poppins is a close visual recreation, not a confirmed official typeface.
- The hexadecimal values in this document are practical visual approximations derived from the provided promotional image and official public app imagery. They should be replaced by official brand tokens when DICT provides a formal identity specification.
- Several official screenshots represent different eGovPH releases. Navigation labels, dashboard module order, and service categories may vary while retaining the same visual language.
- The public website could not be inspected as a complete DOM/CSS design system from the available rendered source. Website component dimensions are inferred from official eGovPH promotional artwork and the public-facing visual direction.
- Exact animation durations, easing curves, banner auto-rotation timing, and transition behavior were not available.
- Detailed dark-mode rules were not observed. The system should be treated as light-first until an official dark theme is confirmed.
- Complete field validation variants, disabled states, loading patterns, and transaction-result pages were not visible in the analyzed screenshots.
- Exact icon artwork belongs to the eGovPH visual system. A recreation should use original icons that follow the same geometric rules rather than tracing official assets.
- Digital ID security graphics and government marks must not be recreated for unofficial identity documents.
- The balance of campaign imagery involving public officials may change across releases. The reusable system should remain politically neutral and rely primarily on citizens, services, and agency content.
