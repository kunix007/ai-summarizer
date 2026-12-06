"use client";

import { useState } from "react";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderCopy } from "./render-copy";
import type { NativeRouteProps } from "./registry";
import { MediaFigure, pageMedia } from "./PageMedia";

export function ContactPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const writeMedia = pageMedia(config, "/contact/", "what-to-write");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          path: window.location.pathname || "/contact/",
        }),
      });
      const body = (await response.json()) as { stored?: boolean; message?: string };
      setStatus(body.stored ? ui.messageStored : body.message || ui.messageFailed);
      if (body.stored) form.reset();
    } catch {
      setStatus(ui.messageFailed);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <SiteHeader config={config} currentPath="/contact/" />
      <main id="content">
        <div className="page contact-page">
          <h1>{content.h1}</h1>
          <div className="contact-split">
          <aside className="contact-aside">
            {content.heroText ? <p className="lead">{renderCopy(content.heroText)}</p> : null}
          </aside>
          <form className="contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate>
            <label>
              {ui.contactEmail}
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              {ui.contactMessage}
              <textarea name="message" required rows={6} />
            </label>
            <button type="submit" className="btn-primary" disabled={pending}>
              {pending ? ui.sending : ui.sendMessage}
            </button>
            <p data-shipsite-status role="status" aria-live="polite">
              {status}
            </p>
          </form>
          </div>
          {(content.sections ?? []).map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={section.id === "what-to-write" && writeMedia ? "has-media" : undefined}
            >
              <h2>{section.title}</h2>
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {section.id === "what-to-write" ? <MediaFigure media={writeMedia} variant="side" /> : null}
              {section.items?.length ? (
                <ul>
                  {section.items.map((item) => (
                    <li key={item.title}>
                      <strong>{item.title}</strong>
                      {item.body ? <> {renderCopy(item.body)}</> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
