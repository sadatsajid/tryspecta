# Design System Strategy: High-End Editorial Precision

## 1. Overview & Creative North Star
**Creative North Star: "The Curated Lens"**

This design system is not a template; it is a digital exhibition. Inspired by luxury editorial layouts and high-precision eyewear craftsmanship, it prioritizes clarity, structural integrity, and generous breathing room. To achieve a signature "upscale" feel, we move away from standard UI patterns in favor of intentional asymmetry and architectural blocking.

The system breaks the "generic grid" by utilizing stark, high-contrast monochrome tones and expansive whitespace. By treating the viewport as a canvas rather than a container, we allow products to breathe, reflecting the same precision found in premium optical engineering.

## 2. Colors & Tonal Architecture
The palette is a disciplined monochrome range designed to focus the user's eye entirely on the product photography and typography.

*   **Primary Identity:** `primary` (#000000) for high-impact text and core UI elements; `surface` (#f9f9f9) for the primary canvas.
*   **The "No-Line" Rule:** Standard 1px solid borders for sectioning are strictly prohibited. Boundaries between major content sections must be defined by shifts in background tokens—for example, moving from `surface` to `surface-container-low` (#f3f3f4). This creates a sophisticated, "blocked" look rather than a boxed one.
*   **Surface Hierarchy & Nesting:** Treat the UI as a series of stacked, fine-paper layers. 
    *   **Level 0 (Base):** `surface` (#f9f9f9)
    *   **Level 1 (Sections):** `surface-container` (#eeeeee)
    *   **Level 2 (Interactive/Floating):** `surface-container-lowest` (#ffffff)
*   **The "Glass & Gradient" Rule:** To prevent the monochrome palette from feeling "flat," use `surface_bright` with a 60% opacity and `backdrop-blur: 20px` for floating navigation bars or overlays. For primary CTAs, use a subtle linear gradient transitioning from `primary` (#000000) to `primary_container` (#3b3b3b) at a 45-degree angle to add tactile depth.

## 3. Typography: The Editorial Voice
Typography is the cornerstone of this system. The contrast between a sophisticated serif and a technical sans-serif mimics the balance of fashion and medical-grade precision.

*   **Display & Headlines (Newsreader):** Use for storytelling and high-level headings. The serif evokes a sense of heritage and luxury. 
    *   *Rule:* `display-lg` (3.5rem) should always have generous leading (1.1) and never be paired with heavy borders.
*   **Body & Interface (Manrope):** Use for technical details, navigation, and long-form text. The clean, geometric sans-serif ensures maximum legibility and a modern, "tech-forward" feel.
*   **Hierarchy as Identity:** Use `label-md` (all-caps, tracked out 10%) for secondary metadata to create an "archival" look similar to premium labeling.

## 4. Elevation & Depth
In this design system, depth is achieved through "Tonal Layering" rather than heavy drop shadows.

*   **The Layering Principle:** Avoid shadows on static cards. Instead, place a `surface-container-lowest` (#ffffff) card against a `surface-container` (#eeeeee) background. The subtle 2-bit color shift provides all the "lift" required for a premium aesthetic.
*   **Ambient Shadows:** For floating elements (like a "Style Advisor" modal), use an ultra-diffused shadow: `box-shadow: 0 20px 50px rgba(0, 0, 0, 0.04)`. The shadow must feel like natural ambient light, not a digital effect.
*   **The "Ghost Border" Fallback:** If a container requires a boundary (e.g., in a product grid), use a "Ghost Border": `outline-variant` (#c6c6c6) at 20% opacity. 100% opaque borders are too aggressive for this system’s minimalist ethos.
*   **Sharpness:** All corners are `0px` (Sharp). This reinforces the feeling of precision, glass-cutting, and architectural rigor.

## 5. Components

### Buttons
*   **Primary:** Solid `primary` (#000000) with `on_primary` (#e2e2e2) text. Sharp corners, 16px vertical padding, 32px horizontal.
*   **Secondary (Outlined):** `outline` (#777777) at 1px thickness. High-contrast hover state where the background shifts to `primary`.
*   **Tertiary (Text):** `primary` text with a 1px underline that disappears on hover to signal interactivity through subtraction.

### Input Fields & Search
*   **Styling:** Forgo the "box" look. Use a single bottom border using `outline` (#777777). 
*   **States:** On focus, the bottom border transitions to `primary` (#000000). Error states use `error` (#ba1a1a) text only, keeping the border black to maintain visual poise.

### Cards & Product Lists
*   **The Rule of No Dividers:** Forbid the use of horizontal divider lines. Use `spacing-8` (32px) or background tonal shifts (`surface-variant`) to separate items.
*   **Overlapping Elements:** To break the "template" feel, allow product imagery to slightly overlap container boundaries or bleed into the next section.

### Signature Component: The "Precision Scrubber"
A custom pagination/slider indicator (based on the `secondary_fixed` token). Use small, sharp rectangles rather than dots. The active state should be a stark `primary` (#000000) block, while inactive states remain `surface_variant` (#e2e2e2).

## 6. Do's and Don'ts

### Do:
*   **Do** use extreme whitespace. If you think there is enough room, add 20% more.
*   **Do** use "Negative Space" as a design element—let the background color be as important as the content.
*   **Do** ensure all imagery is high-contrast and follows the monochrome or desaturated aesthetic.
*   **Do** align text to a strict vertical axis to maintain the "Editorial" structure.

### Don't:
*   **Don't** use rounded corners (`0px` is the absolute standard).
*   **Don't** use 100% opaque, 1px borders to separate content sections.
*   **Don't** use traditional "blue" for links or "yellow" for warnings; stick to the `error` and `primary` tokens.
*   **Don't** crowd the "Shop" or "Discover" buttons; they need a minimum of 40px clearance from other elements.