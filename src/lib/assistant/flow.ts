// src/lib/assistant/flow.ts
// The scripted conversation: which message greets each page, and which answers
// are offered after each message. Texts live under "Assistant" in src/messages.

/** Messages shown when the visitor arrives on a page. */
export type PageNode =
  | "welcome"
  | "gallery"
  | "piece"
  | "customPage"
  | "create"
  | "createReady"
  | "quiz"
  | "about"
  | "exhibitions"
  | "order"
  | "contactPage";

/** Messages the visitor asks for with a button. */
export type ChoiceNode =
  | "making"
  | "technique"
  | "availability"
  | "similar"
  | "recreate"
  | "lamps"
  | "walls"
  | "gift"
  | "custom"
  | "contact"
  | "looking";

export type AssistantNode = PageNode | ChoiceNode;

export type PageContext = { node: PageNode; slug?: string };

const PAGES: Record<string, PageNode> = {
  "/": "welcome",
  "/sculptures": "gallery",
  "/creations-sur-mesure": "customPage",
  "/create": "create",
  "/quiz": "quiz",
  "/about": "about",
  "/artiste-papier-mache": "about",
  "/expositions": "exhibitions",
  "/commande": "order",
  "/contact": "contactPage",
};

/**
 * `pathname` without its locale; `search` tells whether the generator was opened
 * with a prompt already in its form. Legal and account pages return null.
 */
export function getPageContext(pathname: string, search = ""): PageContext | null {
  const piece = pathname.match(/^\/sculptures\/([^/]+)\/?$/);
  if (piece) return { node: "piece", slug: piece[1] };

  if (pathname === "/create" && new URLSearchParams(search).has("prompt")) {
    return { node: "createReady" };
  }

  const node = PAGES[pathname];
  return node ? { node } : null;
}

export function pageKey(page: PageContext) {
  return page.slug ? `${page.node}:${page.slug}` : page.node;
}

/** Pages where the closed assistant may speak first. Never over a form. */
const TEASERS = ["welcome", "gallery", "piece", "customPage", "about"] as const;
export type TeaserNode = (typeof TEASERS)[number];

export function getTeaser(node: PageNode): TeaserNode | null {
  return TEASERS.find((teaser) => teaser === node) ?? null;
}

const CHOICES: Record<AssistantNode, ChoiceNode[]> = {
  welcome: ["technique", "lamps", "walls", "gift", "custom"],
  looking: ["lamps", "walls", "gift", "custom", "contact"],
  gallery: ["lamps", "walls", "gift", "technique"],
  piece: ["making", "recreate", "availability", "similar", "custom"],
  making: ["technique", "recreate", "availability", "similar", "contact"],
  availability: ["making", "recreate", "similar", "custom", "contact"],
  similar: ["recreate", "custom", "looking", "contact"],
  recreate: ["making", "custom", "similar"],
  technique: ["custom", "looking", "contact"],
  lamps: ["walls", "custom", "technique"],
  walls: ["lamps", "custom", "technique"],
  gift: ["custom", "looking", "contact"],
  custom: ["technique", "looking", "contact"],
  customPage: ["technique", "contact", "looking"],
  create: ["custom", "technique", "looking"],
  createReady: ["custom", "technique", "contact"],
  quiz: ["looking", "technique"],
  about: ["technique", "custom", "looking"],
  exhibitions: ["looking", "technique", "contact"],
  order: ["technique", "contact"],
  contactPage: ["technique", "looking"],
  contact: ["technique", "looking"],
};

/** Choices that only make sense while talking about one sculpture. */
const PIECE_ONLY: ChoiceNode[] = ["making", "availability", "similar", "recreate"];

export function getChoices(node: AssistantNode, slug?: string): ChoiceNode[] {
  if (slug && node === "technique") {
    return ["recreate", "availability", "similar", "custom"];
  }
  return CHOICES[node].filter((choice) => slug || !PIECE_ONLY.includes(choice));
}

/** Whether the answer keeps talking about the sculpture on screen. */
export function keepsPiece(choice: ChoiceNode) {
  return PIECE_ONLY.includes(choice) || choice === "technique" || choice === "custom";
}
