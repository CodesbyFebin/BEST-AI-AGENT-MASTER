import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell footerGrid">
        <div className="footerBrand">
          <Link href="/" className="brand"><span className="brandMark">✦</span><span className="brandWords">BestAI<span>Agent</span></span></Link>
          <p>Discover, compare and verify AI agents through primary-source evidence. India-built. No pay-to-rank.</p>
          <div className="footerPills"><span>Evidence first</span><span>Unknown stays unknown</span></div>
        </div>
        <div><h3>Platform</h3><Link href="/agents">AI agents</Link><Link href="/models">Models</Link><Link href="/frameworks">Frameworks</Link><Link href="/providers">Providers</Link><Link href="/categories">Categories</Link><Link href="/compare">Compare</Link><Link href="/india">Built in India</Link><Link href="/mcp">MCP</Link><Link href="/mcp/servers">MCP servers</Link><Link href="/tools">Tools</Link><Link href="/workspace">Workspace</Link></div>
        <div><h3>Resources</h3><Link href="/blog">Blog</Link><Link href="/glossary">Glossary</Link><Link href="/learning">Learning</Link><Link href="/integrations">Integrations</Link><Link href="/events">Events</Link><Link href="/research">Research</Link><Link href="/newsletter">Newsletter</Link></div>
        <div><h3>Guides</h3><Link href="/guides">All guides</Link><Link href="/ai-agents">AI agents pillar</Link><Link href="/agentic-workflows">Agentic workflows</Link><Link href="/multi-agent-systems">Multi-agent systems</Link><Link href="/ai-agent-orchestration">Orchestration</Link><Link href="/ai-agent-tool-calling">Tool calling</Link><Link href="/ai-agent-memory">Memory</Link></div>
        <div><h3>Authority</h3><Link href="/trust">Trust &amp; methodology</Link><Link href="/verify">How to verify</Link><Link href="/trust/evidence-methodology">Evidence methodology</Link><Link href="/trust/rating-methodology">Rating methodology</Link><Link href="/trust/corrections">Corrections</Link><Link href="/changelog">Changelog</Link></div>
        <div><h3>Company &amp; machine</h3><Link href="/about">About</Link><Link href="/contact">Contact</Link><Link href="/press">Press</Link><Link href="/privacy-policy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/sitemap.xml" prefetch={false}>Sitemap</Link><Link href="/api-docs">API docs</Link><Link href="/docs">Documentation</Link></div>
      </div>
      <div className="shell footnote"><span>© 2026 BestAIAgent.in</span><span>Canonical: www.bestaiagent.in</span><span>Made in India 🇮🇳</span></div>
    </footer>
  );
}
