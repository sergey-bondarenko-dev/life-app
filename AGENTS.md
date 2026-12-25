# Life App — engineering rules

- React + TypeScript strict, Vite, Tailwind and shadcn/ui. All UI is Russian, mobile-first and accessible.
- Local-first: IndexedDB via Dexie, no server, accounts or tracking. Preserve user data through versioned migrations, autosave and explicit backups.
- Keep domain rules and parsing pure and independent of React and Dexie. Feature modules own their use cases, persistence adapters, and UI. Avoid abstraction without a consumer.
- One durable exercise ID across programs. Never merge by fuzzy matching or discard unknown data silently. Aliases are explicit; unresolved names require confirmation. Keep historical values and labels even when a program is replaced.
- Distinguish planned targets from actual completed sets. Blank != zero. Weight basis (per hand, total, added or bodyweight) and rep/time units must remain explicit.
- Validate external JSON with Zod before applying; version formats and make import atomic. Never overwrite records implicitly.
- Use small, readable components, semantic HTML, labels, keyboard navigation and sufficiently large touch targets. Co-locate tests of behavior and add an end-to-end import → workout → export proof.
- Run lint, unit tests, build and E2E before claiming completion. No deployment without agreement.
- Prefer official React docs: https://react.dev/learn/thinking-in-react and https://react.dev/learn/you-might-not-need-an-effect. Follow official TanStack/Dexie/shadcn documentation; do not install unreviewed agent skills automatically.

- Visual design: follow docs/design-system.md and shared WPDS tokens from portfolio-dev. Use blue for actions, restrained surfaces, 4px corners and no decorative gradients. Keep future modules consistent.
