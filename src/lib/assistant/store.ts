// src/lib/assistant/store.ts
// Conversation state for the current tab. Kept in sessionStorage so it survives
// a reload or a language switch, and forgotten when the tab closes. Messages
// store which text to show, not the text, so they follow the site language.
import {
  keepsPiece,
  pageKey,
  type AssistantNode,
  type ChoiceNode,
  type PageContext,
} from "@/lib/assistant/flow";

export type AssistantMessage = {
  id: number;
  from: "bot" | "user";
  node: AssistantNode;
  slug?: string;
};

export type AssistantState = {
  open: boolean;
  /** The visitor dismissed a teaser: never speak first again this visit. */
  muted: boolean;
  messages: AssistantMessage[];
  lastPage: string | null;
  teased: string[];
};

const STORAGE_KEY = "mp_assistant_v1";
const MAX_MESSAGES = 60;

const INITIAL: AssistantState = {
  open: false,
  muted: false,
  messages: [],
  lastPage: null,
  teased: [],
};

let state: AssistantState | null = null;
const listeners = new Set<() => void>();

function load(): AssistantState {
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    return saved ? { ...INITIAL, ...JSON.parse(saved) } : INITIAL;
  } catch {
    return INITIAL;
  }
}

function update(patch: Partial<AssistantState>) {
  state = { ...getSnapshot(), ...patch };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: the conversation still works in memory.
  }
  listeners.forEach((listener) => listener());
}

function append(...added: Omit<AssistantMessage, "id">[]) {
  const { messages } = getSnapshot();
  const nextId = (messages.at(-1)?.id ?? 0) + 1;
  return [
    ...messages,
    ...added.map((message, index) => ({ ...message, id: nextId + index })),
  ].slice(-MAX_MESSAGES);
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): AssistantState {
  state ??= load();
  return state;
}

/** Nothing is rendered on the server. */
export function getServerSnapshot(): AssistantState | null {
  return null;
}

/** Comments on the page being visited, once per arrival. */
export function visitPage(page: PageContext | null) {
  const current = getSnapshot();
  if (!current.open) return;

  if (!page) {
    if (current.messages.length === 0) {
      update({ messages: append({ from: "bot", node: "welcome" }) });
    }
    return;
  }

  if (current.lastPage === pageKey(page)) return;
  update({
    lastPage: pageKey(page),
    messages: append({ from: "bot", ...page }),
  });
}

export function openAssistant(page: PageContext | null) {
  update({ open: true });
  visitPage(page);
}

export function closeAssistant() {
  update({ open: false });
}

export function markTeased(key: string) {
  const { teased } = getSnapshot();
  if (!teased.includes(key)) update({ teased: [...teased, key] });
}

export function muteAssistant() {
  update({ muted: true });
}

export function choose(choice: ChoiceNode, slug?: string) {
  const context = slug && keepsPiece(choice) ? { slug } : {};
  update({
    messages: append(
      { from: "user", node: choice, ...context },
      { from: "bot", node: choice, ...context }
    ),
  });
}
