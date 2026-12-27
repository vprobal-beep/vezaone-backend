# VezaOne design system

Use the homepage as the visual baseline and components.html to inspect reusable markup. Load tokens.css, styles.css, and typography.css in that order.

- **Color** — Use the semantic text and link colors from typography.css and the surfaces, borders, and accents from tokens.css. Use yellow for primary actions and selected accents.
- **Type** — Use Google Sans Flex. Reuse the existing heading, body, label, button, and metadata styles. Reserve the larger display styles for page-level hierarchy.
- **Spacing** — Use the spacing tokens for common gaps and the responsive section gap for major content sections.
- **Corners and shadows** — Reuse the control, field, card, and panel radius tokens. Use the search shadow for fields and the card shadow on product hover.
- **Components** — Reuse the native HTML and CSS patterns for navigation, search, cards, badges, category tiles, section headings, and footer links. Use links for destinations and buttons for actions. Keep visible keyboard focus.

When adding a page, identify the existing components first. Add shared tokens or variants when a recurring pattern needs them. Keep page-specific styling scoped to that page.
