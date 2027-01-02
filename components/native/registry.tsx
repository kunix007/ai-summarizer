import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { AboutPage } from "./AboutPage";
import { ContactPage } from "./ContactPage";
import { HowSummariesAreMadePage } from "./HowSummariesAreMadePage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./PrivacyPage";
import { RefundsPage } from "./RefundsPage";
import { TermsPage } from "./TermsPage";
import { VsSummarizerOrgPage } from "./VsSummarizerOrgPage";
import { AiSummarizerPricingPage } from "./AiSummarizerPricingPage";
import { TextSummarizerPage } from "./TextSummarizerPage";
import { ArticleSummarizerPage } from "./ArticleSummarizerPage";
import { HowToSummarizeAnArticlePage } from "./HowToSummarizeAnArticlePage";
import { AiVideoSummarizerPage } from "./AiVideoSummarizerPage";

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
  "/ai-summarizer-pricing/": AiSummarizerPricingPage,
  "/text-summarizer/": TextSummarizerPage,
  "/article-summarizer/": ArticleSummarizerPage,
  "/how-to-summarize-an-article/": HowToSummarizeAnArticlePage,
  "/ai-video-summarizer/": AiVideoSummarizerPage,
};

