import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function ProsePage({ content, config, pathname }: NativeRouteProps & { pathname: string }) {
  return (
    <>
      <SiteHeader config={config} currentPath={pathname} />
      <main id="content" className="page prose-page">
        <div className="reading">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id}>
              {section.title ? <h2>{section.title}</h2> : null}
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.items ? (
                <ul>
                  {section.items.map((item, index) => (
                    <li key={index}>
                      {item.title ? <strong>{renderCopy(item.title)}. </strong> : null}
                      {renderCopy(item.body)}
                    </li>
                  ))}
                </ul>
              ) : null}
              {section.steps ? (
                <ol>
                  {section.steps.map((step, index) => (
                    <li key={index}>
                      {step.title ? <strong>{renderCopy(step.title)}. </strong> : null}
                      {renderCopy(step.body)}
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>
          ))}
          {content.faq && content.faq.length ? (
            <section>
              {content.faq.map((item) => (
                <details key={item.question}>
                  <summary>{renderCopy(item.question)}</summary>
                  <p>{renderCopy(item.answer)}</p>
                </details>
              ))}
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
