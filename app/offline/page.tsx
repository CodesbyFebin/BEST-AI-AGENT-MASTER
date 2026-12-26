import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "You are offline",
  description: "Offline fallback page for BestAIAgent.in.",
  robots: { index: false, follow: false }
};

export default function OfflinePage() {
  return (
    <div className="shell detail">
      <section className="detailHero">
        <p className="eyebrow">Offline</p>
        <h1>You are offline</h1>
        <p className="lead">
          This page was cached by the service worker so the site still opens without a connection. Pages you already
          visited are available; anything else needs the network.
        </p>
        <div className="ctaRow">
          <Link className="button buttonPrimary" href="/">Try the homepage</Link>
          <Link className="button" href="/discovery">Open discovery</Link>
        </div>
      </section>
      <section className="prose">
        <h2>How the cache works</h2>
        <p>
          The service worker caches visited pages and the content-hashed static assets. The cache name is versioned
          and is replaced on the next build, so a stale page cannot outlive a deploy. The offline page itself is
          precached during install.
        </p>
      </section>
    </div>
  );
}
