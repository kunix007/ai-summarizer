const primary = {
  skipToContent: "Skip to content",
  navLabel: "Pages",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  signIn: "Sign in",
  account: "Account",
  brandHome: "AI Summarizer home",
  pasteLabel: "Paste text",
  pastePlaceholder: "Paste an English article, paper, or meeting note.",
  pasteFirst: "Paste the passage",
  wordCount: "{count} words · free stop {limit}",
  overLimit: "{count} words runs past the free stop of {limit} words. The opening {limit} words can still be summarized on this device.",
  overLimitOffer: "Plus lifts this stop — pastes up to 8,000 words, Studio 15,000.",
  tooShort: "Enter at least 10 words.",
  length: "Choose length",
  lengthLabel: "Length",
  lengthShort: "Short",
  lengthMedium: "Medium",
  lengthLong: "Long",
  short: "Short",
  medium: "Medium",
  long: "Long",
  shape: "Choose shape",
  shapeLabel: "Shape",
  paragraph: "Paragraph",
  points: "Key points",
  keyPoints: "Key points",
  toolLabel: "Summarizer",
  freeHint: "Free extract stays on this device; a paid plan adds a cleaner cloud summary.",
  mayMiss: "These sentences come from your paste. A point can drop out of the selection.",
  backToTool: "Summarize another passage",
  menu: "Menu",
  madeWith: "Made with ShipSite",
  needText: "Paste text first",
  summarize: "Summarize pasted text",
  scoring: "Scoring sentences",
  scoringStage: "Scoring which sentences stay",
  summarizing: "Summarizing",
  done: "Short version",
  copy: "Copy it",
  copied: "Copied",
  copyFailed: "Copy failed. Select the summary and copy it yourself.",
  cleaner: "Free keeps a local extract up to the 1,200-word stop, on this device. Plus, $7/month, writes cloud summaries in seconds — up to 8,000 words a paste.",
  cleanerHint: "A paid plan sends this paste to the server for one generated summary.",
  cleanerWorking: "Writing a cleaner version",
  cleanerNeedsPlan: "A paid plan writes one cleaner version of this paste.",
  seePlans: "See plans",
  signInToGenerate: "Sign in to generate",
  disclaimer: "Sentences come from your text. A short version can miss a point.",
  resultLabel: "Summary",
  sourceMap: "Kept sentences in your text",
  emptyPaste: "Paste some English first.",
  tooLong: "This paste is over {limit} words. Shorten it to summarize for free.",
  nothingToKeep: "No sentences to keep. Add a full sentence ending in a period.",
  cloudEmpty: "Nothing came back. Try again, or keep the extractive summary.",
  cloudError: "The cleaner version did not finish. Your extractive summary is still here.",
  cloudRate: "That is this month's summaries. Your count returns next month.",
  cloudSignIn: "Sign in, then try the cleaner version again.",
  planLine: "Free runs here, on this device, up to 1,200 words.",
  fileLabel: "Or choose a .txt file",
  chooseFile: "Choose file",
  fileRead: "Reading the file",
  fileBad: "That file is not plain text. Paste the words instead.",
  clear: "Clear",
  progressLabel: "Summary progress",
  keptCount: "{kept} of {total} sentences kept",
  monthlyLeft: "{plan}: {left} cloud summaries left this month",
  share: "Copy link",
  shared: "Link copied",
  example: "Try the sample",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  sendMessage: "Send message",
  sending: "Sending",
  messageStored: "Message stored. We will reply to that email.",
  messageFailed: "The message was not stored. Try again.",
  exampleCredit: "Sample: The Gift of the Magi, O. Henry, public domain.",
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  perMonth: "/mo",
  billedYearly: "billed ${amount} yearly",
  savePercent: "save {percent}%",
  mostPopular: "Most popular",
  currentPlan: "Current plan",
  startCheckout: "Start {plan}",
  freeCta: "Summarize free",
  accountEmpty: "No saved summaries yet. A paid cloud summary appears here.",
  accountSignIn: "Sign in to see summaries saved to your account.",
  deleteSummary: "Delete",
  deleted: "Deleted",
  loadFailed: "Could not load your summaries.",
  portal: "Manage billing",
  footerNote: "Free extractive summaries stay on your device.",
  menuLabel: "Menu",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
