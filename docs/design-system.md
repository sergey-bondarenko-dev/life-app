# Life design system

Source: portfolio-dev/src/styles/design-system.scss. Shared WPDS colors, typography, 4px spacing scale and 2/4/8px radii are retained in src/styles/design-tokens.css, including the original dark palette. src/styles/design-system.css maps these tokens to shadcn and Tailwind semantics. Additional semantic success/error surface tokens are explicit.

Visual rules: restrained white/gray surfaces, primary #3858e9, system font, 1px borders, 4px corner radius for controls and panels, no decorative gradients, oversized rounded cards or unnecessary shadows. Success color only for completed/success states, blue for actions and current navigation. On mobile keep touch targets >=44px. Reuse shared tokens across music, books, training; The music player has one deliberate exception: scoped, contrast-checked mood palettes; the app shell and all other modules retain the shared tokens. The light theme is active; a dark theme switch has not yet been implemented.
