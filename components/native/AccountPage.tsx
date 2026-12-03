import Link from "next/link";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { SignInControl } from "../site/SignInControl";
import { AccountHistory } from "./AccountHistory";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";

export function AccountPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/account/" />
      <main id="content">
        <div className="page account-page">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          <p className="account-signin">
            <SignInControl className="btn btn-quiet" />
          </p>
          <AccountHistory />
          <p>
            <Link className="btn btn-primary account-start" href="/">
              Summarize pasted text
            </Link>
          </p>
          {(content.sections ?? []).map((section) => (
            <section key={section.id} id={section.id} className="account-block">
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.items?.map((item) => (
                <p key={item.title}>
                  <strong>{item.title}.</strong> {item.body ? renderCopy(item.body) : null}
                </p>
              ))}
              {section.steps?.map((step, index) => (
                <p key={step.title}>
                  <strong>{index + 1}. {step.title}.</strong> {step.body ? renderCopy(step.body) : null}
                </p>
              ))}
            </section>
          ))}
          {(content.faq ?? []).length ? (
            <section className="faq" aria-labelledby="account-faq">
              <h2 id="account-faq">Questions</h2>
              {content.faq?.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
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
