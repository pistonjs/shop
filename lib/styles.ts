export const APP_STYLES = `
:root {
  --bg: #ffffff;
  --surface: #f7f7f6;
  --border: #dededd;
  --ink: #141413;
  --muted: #565653;
  --danger: #a61c1c;
  --danger-bg: #fdf2f2;
  --notice-bg: #f5f5f3;
  --accent: #141413;
  --accent-ink: #ffffff;
  --accent-link: #141413;
  --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

a {
  color: var(--accent-link);
  text-decoration: underline;
  text-underline-offset: 0.18em;
  text-decoration-thickness: 1px;
}

a:hover { text-decoration-thickness: 2px; }

:focus-visible {
  outline: 2px solid var(--accent-link);
  outline-offset: 2px;
}

img, svg { display: block; max-width: 100%; }

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--ink);
  color: #ffffff;
  padding: 0.5rem 0.75rem;
  z-index: 100;
}
.skip-link:focus { left: 0.5rem; top: 0.5rem; }

.container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.25rem;
}

.site-header {
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.site-header-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding: 1.125rem 0;
}

.brand-link {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--ink);
  text-decoration: none;
  letter-spacing: -0.01em;
}
.brand-link:hover { text-decoration: underline; }

.header-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.75rem 1.25rem;
  font-size: 0.9375rem;
}

.page-main { padding: 2.5rem 0 4rem; }

h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-weight: 600;
}

h2 {
  margin: 0 0 0.75rem;
  font-size: 1.25rem;
  line-height: 1.25;
  letter-spacing: -0.01em;
  font-weight: 600;
}

h3 {
  margin: 0 0 0.5rem;
  font-size: 1rem;
  font-weight: 600;
}

p { margin: 0 0 1rem; }

.muted { color: var(--muted); }
.mono { font-family: var(--font-mono); font-size: 0.9em; }

/* Platform store list */
.platform-intro {
  max-width: 38rem;
  margin-bottom: 2.5rem;
}

.platform-intro p {
  color: var(--muted);
  font-size: 1.0625rem;
}

.stores-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 3rem;
}

@media (min-width: 820px) {
  .stores-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.store-entry {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.store-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2px;
  aspect-ratio: 3 / 1.35;
  background: var(--border);
  border: 1px solid var(--border);
  overflow: hidden;
}

.store-entry-body {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.store-entry-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-top: 0.5rem;
}

/* Storefront header & filters */
.store-intro {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem 2rem;
  margin-bottom: 2rem;
}

.store-tagline {
  color: var(--muted);
  margin: 0;
  max-width: 36rem;
}

.category-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  padding: 0.75rem 0;
  margin-bottom: 2.25rem;
  font-size: 0.9375rem;
}

.category-link {
  color: var(--muted);
  text-decoration: none;
  padding-bottom: 0.15rem;
  border-bottom: 2px solid transparent;
}

.category-link:hover { color: var(--ink); }

.category-link[aria-current="page"] {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--accent-link);
}

/* Varied swatch catalog grid */
.product-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.25rem 1.5rem;
}

@media (min-width: 720px) {
  .product-grid {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 2.75rem 1.5rem;
  }
  .product-tile { grid-column: span 4; }
  .product-tile--wide { grid-column: span 7; }
  .product-tile--medium { grid-column: span 5; }
  .product-tile--half { grid-column: span 6; }
}

.product-tile {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.product-tile-link {
  display: block;
  text-decoration: none;
  color: inherit;
}

.swatch-frame {
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--surface);
}

.product-tile--wide .swatch-frame { aspect-ratio: 16 / 10; }
.product-tile--medium .swatch-frame { aspect-ratio: 11 / 10; }

.swatch-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.swatch-thumb {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border: 1px solid var(--border);
  overflow: hidden;
}

.swatch-thumb-sm {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border: 1px solid var(--border);
  overflow: hidden;
}

.swatch-preview {
  width: 100%;
  max-width: 360px;
  aspect-ratio: 1 / 1;
  border: 1px solid var(--border);
  overflow: hidden;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.75rem;
}

.product-title {
  font-weight: 500;
  color: var(--ink);
}

.product-tile-link:hover .product-title {
  color: var(--accent-link);
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.product-price {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.product-sub {
  font-size: 0.875rem;
  color: var(--muted);
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

/* Product detail: pattern covers half the screen */
.product-detail-bleed {
  display: grid;
  grid-template-columns: 1fr;
  border-bottom: 1px solid var(--border);
}

@media (min-width: 860px) {
  .product-detail-bleed {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    min-height: 70vh;
  }
}

.product-detail-swatch {
  min-height: 320px;
  background: var(--surface);
  overflow: hidden;
}

@media (min-width: 860px) {
  .product-detail-swatch {
    min-height: 100%;
    border-right: 1px solid var(--border);
  }
}

.product-detail-info {
  padding: 2rem 1.25rem 3rem;
  max-width: 36rem;
}

@media (min-width: 860px) {
  .product-detail-info {
    padding: 3rem 3rem 3.5rem;
    align-self: center;
  }
}

.product-detail-price {
  font-size: 1.375rem;
  font-variant-numeric: tabular-nums;
  margin-bottom: 1.25rem;
}

.product-detail-description {
  margin-bottom: 1.75rem;
  color: var(--ink);
}

.spec-list {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.35rem 1.5rem;
  margin: 1.75rem 0 0;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  font-size: 0.9375rem;
}

.spec-list dt { color: var(--muted); }
.spec-list dd { margin: 0; }

/* Buttons & forms */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font: inherit;
  font-weight: 500;
  line-height: 1.2;
  padding: 0.65rem 1.15rem;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--ink);
  cursor: pointer;
  text-decoration: none;
}

.btn:hover { background: var(--surface); }

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-ink);
}

.btn-primary:hover { opacity: 0.92; background: var(--accent); }

.btn-small {
  padding: 0.35rem 0.65rem;
  font-size: 0.875rem;
}

.btn-danger {
  color: var(--danger);
  border-color: #e4b4b4;
}

.btn-danger:hover { background: var(--danger-bg); }

.form-stack {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  max-width: 34rem;
}

.form-row-inline {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@media (min-width: 600px) {
  .form-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-size: 0.9375rem;
  font-weight: 500;
}

.field-hint {
  font-size: 0.85rem;
  color: var(--muted);
  margin: 0;
}

input[type="text"],
input[type="email"],
input[type="number"],
select,
textarea {
  font: inherit;
  color: var(--ink);
  background: var(--bg);
  border: 1px solid #b8b8b5;
  padding: 0.55rem 0.65rem;
  width: 100%;
  min-width: 0;
}

input[type="number"].qty-input { width: 5rem; }

input[aria-invalid="true"],
select[aria-invalid="true"],
textarea[aria-invalid="true"] {
  border-color: var(--danger);
}

.field-error {
  margin: 0;
  font-size: 0.875rem;
  color: var(--danger);
}

.notice {
  background: var(--notice-bg);
  border: 1px solid var(--border);
  padding: 0.85rem 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.9375rem;
}

.alert-error {
  background: var(--danger-bg);
  border: 1px solid #e4b4b4;
  color: var(--danger);
  padding: 0.85rem 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.9375rem;
}

.empty-state {
  border: 1px solid var(--border);
  padding: 2rem 1.5rem;
  max-width: 34rem;
}

/* Tables (cart, checkout summary, admin) */
.table-wrap {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}

th, td {
  text-align: left;
  padding: 0.65rem 0.75rem;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

th {
  font-weight: 600;
  background: var(--surface);
  white-space: nowrap;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cell-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.cart-summary {
  margin-top: 1.75rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
}

.checkout-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2.5rem;
}

@media (min-width: 820px) {
  .checkout-layout {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
    align-items: start;
  }
}

.summary-box {
  border: 1px solid var(--border);
  padding: 1.25rem;
}

/* Admin dense layout */
.admin-banner {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  font-size: 0.875rem;
  color: var(--muted);
  padding: 0.55rem 0;
}

.admin-header-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  margin-bottom: 1.5rem;
}

.admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  border-bottom: 1px solid var(--border);
  margin-bottom: 1.5rem;
  font-size: 0.9375rem;
}

.admin-tab {
  padding: 0.5rem 0;
  text-decoration: none;
  color: var(--muted);
  border-bottom: 2px solid transparent;
}

.admin-tab:hover { color: var(--ink); }

.admin-tab[aria-current="page"] {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--accent-link);
}

.admin-table th, .admin-table td {
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}

.admin-product-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

@media (min-width: 860px) {
  .admin-product-layout {
    grid-template-columns: minmax(0, 1fr) 360px;
    align-items: start;
  }
}

.status-badge {
  display: inline-block;
  padding: 0.15rem 0.45rem;
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 0.8125rem;
}

.actions-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.actions-inline form { margin: 0; }
`
