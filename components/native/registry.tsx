import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage.tsx";
import { AboutPage } from "./AboutPage.tsx";
import { ContactPage } from "./ContactPage.tsx";
import { HowSummariesAreMadePage } from "./HowSummariesAreMadePage.tsx";
import { PricingPage } from "./PricingPage.tsx";
import { PrivacyPage } from "./PrivacyPage.tsx";
import { RefundsPage } from "./RefundsPage.tsx";
import { TermsPage } from "./TermsPage.tsx";
import { VsSummarizerOrgPage } from "./VsSummarizerOrgPage.tsx";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/how-summaries-are-made/": HowSummariesAreMadePage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refunds/": RefundsPage,
  "/terms/": TermsPage,
  "/vs-summarizer-org/": VsSummarizerOrgPage,
};

