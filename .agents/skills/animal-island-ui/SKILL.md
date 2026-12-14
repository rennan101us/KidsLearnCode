---
name: animal-island-ui
description: >
  Standardized guidelines, design tokens, and component specifications for Animal Island UI
  (synced with guokaigdg/animal-island-ui — https://guokaigdg.github.io/animal-island-ui/#/skill)
  featuring warm parchment backgrounds, earth-brown typography, mint-teal accents, large pill shapes,
  3D game button depth, swallowtail ribbons, soft motion, and cozy island aesthetics.
  Use whenever styling or redesigning UI components in Play Mode, modals, HUDs, mobile controls, or dialogs.
---

# Animal Island UI Skill & Design System

Synced with canonical upstream: `https://github.com/guokaigdg/animal-island-ui` (`https://guokaigdg.github.io/animal-island-ui/#/skill`).

## 1. The Style in One Paragraph

Warm parchment backgrounds (`--animal-bg`), earth-brown text (never pure black `#000`/`#111`, never cold gray `#fafafa`/`#f5f5f5`), mint-teal primary accent (`#19c8b9`), large-radius pill shapes (buttons and inputs are `50px` pills; nothing interactive below `12px` radius), 3D "game button" stacked shadow (`0 4px 0 0 [dark-tone]` compressing to `translateY(3px); 0 1px 0 0` on `:active`), rounded `Nunito` / `Outfit` / `Noto Sans SC` typography (body weight `500–700`, headings `700–900`, never serif `Cinzel`), soft `cubic-bezier(0.4, 0, 0.2, 1)` motion (`0.15s–0.35s`), yellow (`#ffcc00`) or mint focus rings (never cold blue), and zero emojis.

## 2. Design Tokens & CSS Variables

Always prefer `var(--animal-*)` tokens over raw hex values so custom UI stays on-palette:

```css
:root {
  /* Fonts (Rounded & Cozy — NEVER Cinzel or pure serif) */
  --animal-font: 'Nunito', 'Outfit', 'Noto Sans SC', sans-serif;
  --animal-font-title: 'Nunito', 'Outfit', 'Noto Sans SC', sans-serif;
  --animal-font-mono: 'JetBrains Mono', monospace;

  /* Primary Mint-Teal Colors */
  --animal-primary: #19c8b9;
  --animal-primary-hover: #3dd4c6;
  --animal-primary-active: #11a89b;
  --animal-primary-bg: #e6f9f6;
  --animal-primary-dark: #0f8e83;

  /* Accent & Status Colors */
  --animal-accent-gold: #f59e0b;
  --animal-accent-yellow: #ffcc00;
  --animal-accent-orange: #ea580c;
  --animal-accent-wood: #7a583e;
  --animal-accent-leaf: #34d399;

  /* Text (Earth-Brown & Warm Neutral — Never Pure Black) */
  --animal-text: #794f27;
  --animal-text-body: #725d42;
  --animal-text-secondary: #9f927d;
  --animal-text-muted: #8a7b66;
  --animal-text-disabled: #c4b89e;
  --animal-text-white: #ffffff;

  /* Backgrounds (Warm Parchment & Cream) */
  --animal-bg: #f8f8f0;
  --animal-bg-card: #fdfbf7;
  --animal-bg-content: #f7f3df;
  --animal-bg-overlay: rgba(30, 20, 10, 0.65);

  /* Borders */
  --animal-border: #c4b89e;
  --animal-border-hover: #a89878;
  --animal-border-wood: #7a583e;
  --animal-border-mint: #3dd4c6;

  /* Radius */
  --animal-radius-sm: 12px;
  --animal-radius-md: 18px;
  --animal-radius-lg: 24px;
  --animal-radius-pill: 50px;
  --animal-radius-circle: 50%;

  /* 3D Shadows & Elevations */
  --animal-shadow-btn-primary: 0 4px 0 0 #0f8e83, 0 6px 12px rgba(17, 168, 155, 0.35);
  --animal-shadow-btn-wood: 0 4px 0 0 #5c3c26, 0 6px 12px rgba(92, 60, 38, 0.35);
  --animal-shadow-card: 0 12px 32px rgba(80, 55, 30, 0.15), 0 2px 6px rgba(80, 55, 30, 0.08);

  /* Motion & Easing */
  --animal-ease: cubic-bezier(0.4, 0, 0.2, 1);
  --animal-duration: 0.2s;
}
```

Upstream exact token sheets:
- CSS variables: `https://raw.githubusercontent.com/guokaigdg/animal-island-ui/main/docs/design-system/css-variables.md`
- Design tokens: `https://github.com/guokaigdg/animal-island-ui/blob/main/docs/design-system/design-tokens.md`
- Component CSS specs: `https://github.com/guokaigdg/animal-island-ui/tree/main/docs/design-system/components`

## 3. Hard Rules (Violations Are Bugs)

1. **No Pure Black or Cold Gray**: Never use `#000`/`#111` text or `#fafafa`/`#f5f5f5` backgrounds. Use earth-brown (`#794f27` / `#725d42`) on warm parchment (`#f8f8f0` / `#fdfbf7` / `#f7f3df`).
2. **No Cold Blue Focus Rings**: Focus states use warm yellow (`#ffcc00`) for inputs or mint primary (`#19c8b9`) for buttons.
3. **Generous Radii**: Never give an interactive element corners sharper than `12px`; buttons, inputs, tabs, and badges are `50px` pills (or `50%` circles for icon/mobile game pads).
4. **Tactile 3D Button Depth**: Primary interactive buttons and mobile tactile controls use a solid bottom ledge (`box-shadow: 0 4px 0 0 [dark-tone]`) that compresses on press (`:active { transform: translateY(3px); box-shadow: 0 1px 0 0 [dark-tone]; }`).
5. **Typography**: Use `Nunito` / `Outfit` / `Noto Sans SC` with weight `>= 400` (`700–900` for headings/titles); `JetBrains Mono` only for code blocks and coordinates. **Never use `Cinzel` or serif fonts.**
6. **Motion**: Use `cubic-bezier(0.4, 0, 0.2, 1)` with `0.15s–0.35s` feedback transitions.
7. **Zero Emojis & Clean Vector Icons**:
   - In KidsLearnCode (vanilla HTML/CSS/JS): strictly **0 emojis** and **0 Unicode icon hacks** (`✓ ✕ →`); use clean inline `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` elements.
   - In React projects using the `animal-island-ui` npm package: use `naive-icons` components and never invent undocumented props.
8. **No Background Blur on Modals**: Keep modal backdrops crisp and fast (`rgba(20, 15, 10, 0.68)` without `backdrop-filter: blur`).
9. **Use `var(--animal-*)` Tokens**: Style custom wrappers, HUDs, and mobile controls with design tokens for consistent theming.

## 4. KidsLearnCode Component & Mobile HUD Guide

- **Top Navigation & Hero HUD**: Floating pill card with level/XP progress, Bells/Gold counter, and quick action buttons.
- **Backpack, Crafting & Modals**: Rounded `18px–24px` parchment cards (`#fdfbf7`) with wood/mint borders (`#7a583e` / `#0f8e83`), fixed headers, and accessible pill close buttons always above HUD layers.
- **Mobile Game Controls (Touch HUD)**: Tactile circular/pill 3D buttons in `#fdfbf7` / `#e6f9f6` / `#19c8b9` with `#0f8e83` or `#7a583e` 3D depth ledges, clear inline SVG chevrons/icons, and responsive press-down feedback (`transform: translateY(3px)`).
- **NPC Floating Dialogue Balloons**: Curved parchment speech bubbles with triangular tail anchored above NPCs.
- **Code Kit Challenge Studio**: 3-column mint/parchment card with puzzle blocks and real-time Lua code viewer.
- **Custom Cursors**: Animal Crossing gloved hand pointer (`--animal-cursor-pointer`), arrow pointer (`--animal-cursor-default`), and grab hands (`--animal-cursor-grab` / `--animal-cursor-grabbing`).
