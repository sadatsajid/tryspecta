# Design System: Editorial Sophistication

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Digital Curator."** 

Unlike traditional e-commerce platforms that rely on dense grids and aggressive "buy" signals, this system treats the screen like the pages of a high-end fashion editorial. It is built on the principles of **Airy Minimalism** and **Intentional Asymmetry**. We move away from the "template" look by using exaggerated whitespace, overlapping photographic elements, and a typographic scale that favors dramatic displays alongside quiet, functional labels. The goal is to make the user feel like they are browsing a gallery, where every frame is a curated piece of art.

---

## 2. Colors & Tonal Depth
The palette is a sophisticated blend of warm neutrals (`background: #fcf9f6`), muted earth tones (`secondary: #7d5643`), and deep charcoals (`on_surface: #323330`). 

### The "No-Line" Rule
To maintain a premium, seamless feel, **1px solid borders are strictly prohibited for sectioning.** Boundaries must be defined solely through background color shifts. Use `surface_container_low` for secondary sections sitting on a `surface` background. This creates "soft lanes" for the eye to follow without the visual clutter of wireframes.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of fine vellum paper. 
- **Base Layer:** `surface` (#fcf9f6) for the overall canvas.
- **Mid Layer:** `surface_container` (#f0eeea) for larger content blocks or sidebars.
- **Top Layer:** `surface_container_lowest` (#ffffff) for high-priority cards or interactive elements.
Nesting these tiers provides a natural, soft depth that feels "built" rather than "drawn."

### The "Glass & Gradient" Rule
For floating elements like sticky navigation or hovering "Quick View" modals, use **Glassmorphism**. Apply `surface` with 80% opacity and a `backdrop-blur` of 20px. 
**Signature Polish:** For primary CTA backgrounds or hero section accents, utilize a subtle linear gradient transitioning from `primary` (#605f5f) to `primary_dim` (#545353) to add tactile soul and a satin-like finish.

---

## 3. Typography
We utilize **Manrope** across all levels, relying on weight and scale rather than font mixing to achieve authority.

- **Display (lg/md/sm):** These are our "Editorial Hooks." Use `display-lg` (3.5rem) with tight tracking (-0.02em) for hero headlines to create a bold, modern impact.
- **Headline (lg/md/sm):** Reserved for section titles. These should feel rhythmic and spacious.
- **Title (lg/md/sm):** Used for product names and card titles. Use `title-lg` (1.375rem) to ensure legibility while maintaining a "boutique" feel.
- **Body (lg/md/sm):** Standardized on `body-lg` (1rem) for readability. Ensure a generous line-height (1.6) to support the "Airy" aesthetic.
- **Labels:** Micro-copy uses `label-md` (0.75rem) in `secondary` or `on_surface_variant` to distinguish functional data from narrative content.

---

## 4. Elevation & Depth
In this system, elevation is an atmospheric quality, not a structural one.

- **The Layering Principle:** Avoid "Drop Shadows" for standard cards. Instead, stack `surface_container_highest` items atop `surface` backgrounds to create a "Natural Lift."
- **Ambient Shadows:** When a true float is required (e.g., a "Sign Up" dropdown), use a `0 24px 48px` blur with 6% opacity. The shadow color must be a tinted version of `on_surface` (#323330), never pure black, to mimic natural ambient light.
- **The "Ghost Border" Fallback:** If a border is required for accessibility, use the `outline_variant` (#b3b2ae) at **15% opacity**. High-contrast, opaque borders are forbidden.

---

## 5. Components

### Buttons
- **Primary:** `primary` background with `on_primary` text. Use `md` (0.375rem) roundedness. Add a trailing "Arrow" icon for directional flow.
- **Secondary:** Transparent background with a `Ghost Border` and `primary` text.
- **States:** On hover, primary buttons should shift to `primary_dim`.

### Chips & Filters
- **Selection Chips:** Use `surface_container_highest` for unselected and `primary` for selected. 
- **Style:** Forbid the use of heavy outlines. Separation is achieved through the `secondary_fixed` (#ffdbcb) soft background for active states.

### Input Fields
- **Text Inputs:** Use `surface_container_low` as the fill. 
- **Interaction:** The label should be `label-md`. On focus, the field transitions to a `Ghost Border` of `primary` at 40% opacity. No heavy focus rings.

### Cards & Lists
- **The Divider Rule:** **Prohibit the use of divider lines.** Use vertical white space (32px or 48px) from the spacing scale or subtle shifts from `surface` to `surface_container` to separate content.
- **Product Cards:** Image should be the hero. Text should be left-aligned with `title-sm` for the product name and `label-md` for the price.

### Hero Imagery
- **Organic Masking:** As seen in the reference, use soft-edged gradients or organic masks on product/lifestyle photography to blend the subject into the `background`. This breaks the "box" feel of standard web imagery.

---

## 6. Do's and Don'ts

### Do:
- **Do** prioritize asymmetrical layouts. Let an image bleed off one side of the screen while text remains centered.
- **Do** use `secondary_container` (#ffdbcb) for subtle highlights, like a "New Arrival" tag or a hover state.
- **Do** embrace extreme whitespace. If a section feels "empty," it’s likely working correctly.

### Don't:
- **Don't** use 100% black (#000000). Use `on_surface` (#323330) for all "black" text to maintain a soft, ink-on-paper look.
- **Don't** use sharp corners. Stick to the `DEFAULT` (0.25rem) or `md` (0.375rem) roundedness to keep the aesthetic approachable and premium.
- **Don't** crowd the navigation. Keep menu items sparse (4-5 max) to maintain the editorial focus.