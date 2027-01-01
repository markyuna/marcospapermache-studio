// src/components/assistant/styles.ts
// `!` on the text colour: the unlayered `a { color: inherit }` of globals.css
// would otherwise win and leave dark text on the dark button.
export const LINK_CLASS =
  "inline-flex min-h-9 items-center rounded-full bg-espresso px-3.5 py-1 text-[13px] font-medium text-paper-glow! transition-colors hover:bg-[#8b5a2b]";
