import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function TermsPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/terms/" />
      <main id="content">
        <div className="page legal-page terms-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          <ol className="terms-list">
            {(content.sections ?? []).map((section, index) => (
              <li key={section.id} id={section.id}>
                <h2>
                  <span className="terms-n">{index + 1}</span> {section.title}
                </h2>
                {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.items ? (
                <ul>
                  {section.items.map((item) => (
                    <li key={item.title}>
                      {item.title ? <strong>{item.title}. </strong> : null}
                      {item.body ? renderCopy(item.body) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
