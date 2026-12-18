import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: [
        "*", "Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ChatGPT-User",
        "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"
      ],
      allow: "/",
      disallow: ["/admin/", "/private/", "/api/private/"]
    }],
    sitemap: `${SITE.url}/sitemap.xml`
  };
}
