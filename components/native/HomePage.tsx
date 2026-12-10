import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { CloudSummary } from "./CloudSummary";
import { SummarizerTool } from "./SummarizerTool";
import { renderCopy } from "./render-copy";
import { MediaFigure, pageMedia } from "./PageMedia";
import type { NativeRouteProps } from "./registry";

export function HomePage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const band = pageMedia(config, "/", null, "hero-subject");
  const exampleMedia = pageMedia(config, "/", "example");
  const whatMedia = pageMedia(config, "/", "what-it-does");
  const limitsMedia = pageMedia(config, "/", "limits");
  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <main id="content">
        <div className="page hero-block">
          <h1>{content.h1}</h1>
          {content.heroText ? (
            <p className="lead">Paste English and copy a shorter version before you finish reading.</p>
          ) : null}
          <SummarizerTool ui={ui} />
          {(content.sections ?? [])
            .filter((section) => section.id === "close")
            .map((section) => (
              <p className="page-close" key={section.id}>
                {section.body ? renderCopy(section.body) : "Paste English above and copy a shorter version."}
              </p>
            ))}
          <CloudSummary />
          <MediaFigure media={band} variant="band" />
        </div>

      </main>
      <SiteFooter config={config} />
    </>
  );
}
