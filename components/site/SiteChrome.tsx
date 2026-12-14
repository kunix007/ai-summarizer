"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
function pathOf(pathname: string | null, fallback: string) {
  const raw = pathname && pathname.length > 0 ? pathname : fallback;
  return raw.endsWith("/") ? raw : `${raw}/`;
}

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
  pathname?: string;
}) {
  const live = usePathname();
  const here = pathOf(live, currentPath ?? "/");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="page bar">
        <a className="brand" href="/" onClick={close}>
          {config.brandLogo ? (
            <img className="brand-mark" src={config.brandLogo} alt="" width={28} height={28} />
          ) : null}
          <span>{config.brandName}</span>
        </a>
        <nav className="header-nav" aria-label="Pages">
          {config.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={here === item.href ? "page" : undefined}
              onClick={close}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <a
          className="btn signin-btn"
          href={`/api/auth/google/start?next=${encodeURIComponent(here)}`}
          data-shipsite-google-login
        >
          Sign in with Google
        </a>
        <details className="phone-menu" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
          <summary aria-label="Open menu">Menu</summary>
          <nav aria-label="Pages">
            {config.nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={here === item.href ? "page" : undefined}
                onClick={close}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="site-footer">
      <div className="page footer-grid">
        {(config.footerGroups ?? []).map((group) => (
          <div key={group.title}>
            <p className="footer-heading">{group.title}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {config.footerNote ? <p className="page footer-note">{config.footerNote}</p> : null}
    </footer>
  );
}
