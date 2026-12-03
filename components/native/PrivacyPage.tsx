import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function PrivacyPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/privacy/" />
      <main id="content">
        <div className="page legal-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          <div className="legal-grid">
            {(content.sections ?? []).map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.body ? <p>{renderCopy(section.body)}</p> : null}
                {section.items?.map((item) => (
                  <p key={item.title}>
                    <strong>{item.title}.</strong> {item.body ? renderCopy(item.body) : null}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
