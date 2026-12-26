import Link from "next/link";
import { ULTIMATE_MODULES } from "@/lib/ultimate/registry";

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell footerGrid">
        <div className="footerBrand">
          <Link prefetch={false} href="/" className="brand"><span className="brandMark">✦</span><span className="brandWords">BestAI<span>Agent</span></span></Link>
          <p>Discover, compare and verify AI agents through primary-source evidence. India-built. No pay-to-rank.</p>
          <div className="footerPills"><span>Evidence first</span><span>Unknown stays unknown</span></div>
        </div>
        <div><h2>Platform</h2><Link prefetch={false} href="/agents">AI agents</Link><Link prefetch={false} href="/models">Models</Link><Link prefetch={false} href="/frameworks">Frameworks</Link><Link prefetch={false} href="/providers">Providers</Link><Link prefetch={false} href="/categories">Categories</Link><Link prefetch={false} href="/compare">Compare</Link><Link prefetch={false} href="/india">Built in India</Link><Link prefetch={false} href="/mcp">MCP</Link><Link prefetch={false} href="/mcp/servers">MCP servers</Link><Link prefetch={false} href="/tools">Tools</Link><Link prefetch={false} href="/workspace">Workspace</Link></div>
        <div><h2>Resources</h2><Link prefetch={false} href="/blog">Blog</Link><Link prefetch={false} href="/glossary">Glossary</Link><Link prefetch={false} href="/learning">Learning</Link><Link prefetch={false} href="/integrations">Integrations</Link><Link prefetch={false} href="/events">Events</Link><Link prefetch={false} href="/research">Research</Link><Link prefetch={false} href="/newsletter">Newsletter</Link></div>
        <div><h2>Guides</h2><Link prefetch={false} href="/guides">All guides</Link><Link prefetch={false} href="/ai-agents">AI agents pillar</Link><Link prefetch={false} href="/agentic-workflows">Agentic workflows</Link><Link prefetch={false} href="/multi-agent-systems">Multi-agent systems</Link><Link prefetch={false} href="/ai-agent-orchestration">Orchestration</Link><Link prefetch={false} href="/ai-agent-tool-calling">Tool calling</Link><Link prefetch={false} href="/ai-agent-memory">Memory</Link></div>
        <div><h2>Authority</h2><Link prefetch={false} href="/trust">Trust &amp; methodology</Link><Link prefetch={false} href="/verify">How to verify</Link><Link prefetch={false} href="/trust/evidence-methodology">Evidence methodology</Link><Link prefetch={false} href="/trust/rating-methodology">Rating methodology</Link><Link prefetch={false} href="/trust/corrections">Corrections</Link><Link prefetch={false} href="/changelog">Changelog</Link></div>
        <div><h2>Ultimate 3.0</h2>{ULTIMATE_MODULES.map((module) => <Link key={module.id} prefetch={false} href={module.route}>{module.name}</Link>)}</div>
        <div><h2>Company &amp; machine</h2><Link prefetch={false} href="/about">About</Link><Link prefetch={false} href="/contact">Contact</Link><Link prefetch={false} href="/press">Press</Link><Link prefetch={false} href="/privacy-policy">Privacy</Link><Link prefetch={false} href="/terms">Terms</Link><Link href="/sitemap.xml" prefetch={false}>Sitemap</Link><Link prefetch={false} href="/api-docs">API docs</Link><Link prefetch={false} href="/docs">Documentation</Link></div>
      </div>
      <div className="shell footnote"><span>© 2026 BestAIAgent.in</span><span>Canonical: bestaiagent.in</span><span>Made in India 🇮🇳</span></div>
    </footer>
  );
}
