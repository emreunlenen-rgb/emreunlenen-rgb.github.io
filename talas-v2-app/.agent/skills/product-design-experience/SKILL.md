---
name: product-design-experience
description: Audit, simplify, redesign and validate complete product experiences while preserving functionality, accessibility and safety. Use for UI/UX changes and before release.
---

# Product Design & Experience Skill

A reusable, project-agnostic methodology for auditing, simplifying, redesigning, and verifying complete web and application experiences without losing unique functionality, safety, or accessibility.

**Core principle:** *Minimum interface, maximum user capability.*

---

## Mandatory Execution Order

Every engagement MUST follow three strict phases in order:

1. **Read-Only Baseline Audit** — Inspect source code, routes, build/test setup, and live/local UI across desktop, tablet, and mobile viewports. Capture baseline control counts, screenshots, console/network errors, and a full feature inventory BEFORE editing code.
2. **Scoped Redesign & Implementation** — Simplify architecture, consolidate duplicate controls, apply semantic design tokens, implement progressive disclosure, onboarding, and WCAG 2.2 AA accessibility while preserving 100% of unique product capabilities and user data.
3. **Evidence-Based Validation & Release Gate** — Measure before/after control density and task reachability on identical viewports, run functional, UI/UX, accessibility, responsive, and regression tests, and pass the **Security, Test & Final Checks Gate (GO / NO-GO)** before any release recommendation.

Never claim an agent, tool, or test ran if it did not. Mark anything unverified as `NOT_RUN`.

---

## Core Capabilities & Standards

### 1. Product Simplification & Feature Consolidation
- Inventory every screen, route, control, shortcut, state, and persistence key.
- Classify every control using five explicit actions:
  - `KEEP` — Essential primary control, stays directly visible.
  - `MERGE` — Redundant or closely related controls combined into one cohesive surface.
  - `CONTEXTUALIZE` — Secondary or mode-specific tool shown only when relevant (e.g., on selection or inside a clean contextual popover).
  - `REMOVE_DUPLICATE` — Duplicate entry point removed; MUST document the preserved alternative access path.
  - `FIX` — Broken, inaccessible, or misleading control repaired.
- **Hard constraint:** Never remove unique functionality. Never hide safety warnings or accessibility controls to inflate simplification metrics.

### 2. Information Architecture & User Journeys
- Target **3 primary navigation areas** (or the smallest natural grouping validated by the real feature inventory) plus compact utility access (Help, Profile/Progress).
- **One primary purpose and one dominant CTA per screen.** Secondary actions carry clearly lower visual weight.
- Keep core tasks reachable within **<= 3 interactions** (excluding mandatory safety confirmations).
- Guarantee consistent loading, empty, error, success, and unsaved-work protection states across all flows.

### 3. Cognitive Load, Visual Hierarchy & Progressive Disclosure
- Reduce visible control density by ~40–50% on cluttered toolbars/dashboards by grouping secondary tools contextually rather than burying frequent actions in deep menus.
- Measure simplification objectively (visible control count, panel count, interaction count at identical viewport and state) — never fabricate visual clutter percentages.
- Prefer a single unified application with contextual disclosure over maintaining duplicate "beginner vs. pro" codebases.

### 4. Visual Design System & Design Tokens
- Centralize color, surface, ink, semantic status, spacing, radius, elevation, typography, and focus tokens in CSS custom properties (`:root`).
- Use tabular numerals (`font-variant-numeric: tabular-nums`) for technical measurements, counters, and metrics.
- Minimize decorative borders and heavy shadows; rely on whitespace, alignment, and clear typographic hierarchy.
- Pair ambiguous icons with visible labels or accessible names + tooltips. Verify full locale/diacritic rendering.

### 5. Self-Paced Interactive Onboarding
- Target **45–60 seconds**, user-paced, with **zero auto-timeouts**.
- Enable a meaningful interaction within the first 30 seconds.
- Always provide accessible **Next**, **Back**, **Skip**, and **Close** controls (`Escape` + focus return for dialogs).
- Persist completion/skip state in versioned storage with graceful fallback when storage is unavailable. Never mutate real user data during onboarding.
- Make onboarding re-openable from Help. Ensure mandatory safety guidance remains reachable in the actual workflow even if onboarding is skipped.

### 6. UX Writing
- Use concise, action-oriented, plain user language. Eliminate internal engineering/test jargon from user-facing surfaces.
- Keep microcopy scannable: short headlines, explicit error recovery instructions, and honest status messages (never mask offline/fallback states as live services).

### 7. Responsive Design & Accessibility (WCAG 2.2 AA)
- **Contrast:** >= 4.5:1 normal text, >= 3:1 large text and meaningful UI boundaries/graphics. Never rely on color alone.
- **Touch targets:** Prefer `44×44` CSS px for primary controls; enforce WCAG 2.2 AA `24×24` minimum.
- **Semantics & Keyboard:** Skip link, landmarks (`header`, `nav`, `main`, `footer`), valid heading hierarchy, native controls, visible non-obscured `:focus-visible` outlines, logical Tab order, zero keyboard traps.
- **Reflow & Zoom:** Verify `320px`, `390px`, `768px`, `1024px`, `1440px` (portrait & landscape) and `200%` text scaling with zero unintended horizontal overflow.
- **Complex Interactive Canvases (3D/2D):** Provide keyboard and single-pointer alternatives for drag/pinch/orbit plus structured text status and accessible part/item controls — never rely solely on an `aria-label` on `<canvas>`.
- **Motion, Contrast & Shortcuts:** Honor `prefers-reduced-motion: reduce` and `forced-colors: active`. Scope single-character shortcuts away from inputs and allow disabling them.

### 8. Functional Preservation, Usability & Regression Testing
- Test normal flows, boundary/error states, keyboard-only operation, mobile touch, persistence across reload, storage-blocked mode, and fallback states (offline / WebGL unavailable / missing assets).
- Compare before/after screenshots, control counts, and console/network error counts under identical conditions.

---

## Orchestrator Integration & Release Gate (GO / NO-GO)

When integrated into a multi-stage orchestrator:
1. Run **Baseline Audit** and record `BASELINE_AUDIT.md`.
2. Record all classification and token rationales in `DESIGN_DECISIONS.md`.
3. Execute implementation incrementally on a feature branch (never auto-deploy to production without explicit approval).
4. Record all test scenarios and evidence (`PASS / FAIL / NOT_RUN`) in `TEST_MATRIX.md`.
5. Run the **Security, Test & Final Checks Gate** and emit `RELEASE_REPORT.md` with an explicit verdict:
   - **P0:** Security, data loss, broken core workflow, or inaccessible primary task.
   - **P1:** Significant usability, responsive, or performance issue.
   - **P2:** Visual polish.
   - **Gate Rule:** Any open P0 or unverified critical flow = **`NO_GO`**.
