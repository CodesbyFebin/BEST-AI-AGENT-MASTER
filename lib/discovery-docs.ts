import { absolute } from "@/lib/site";

export const discoveryDocs = [
  {
    slug: "evaluate-ai-agents",
    title: "How to Evaluate AI Agents for Indian Teams",
    description: "Build a shortlist for Indian teams using publisher sources, workflow tests, language coverage and reviewable costs. Download the evaluation guide.",
    answer: "Evaluate an AI agent against one real workflow, a small set of approved examples and a clear definition of success. Check identity, pricing and permissions through publisher sources. Test the language mix your team actually uses, then record the results, limitations and date so another person can reproduce the decision.",
    sections: [
      ["What evidence should go in a shortlist?", "Record the publisher URL, version, price terms, deployment mode and review date. Treat an unavailable field as unknown. State whether each claim comes from a publisher or a test you ran."],
      ["How do you test Indian-language workflows?", "Include the scripts and language mixes real users request, such as English and Hinglish. Have fluent reviewers score intent, names and numbers. Use the same examples across candidates and document permission failures separately."],
      ["How do you compare costs?", "Keep currency, billing unit, taxes and calculation date explicit. Compare cost per successfully completed task alongside review time and escalation rates."]
    ],
    links: [["India and Indic AI", "/india"], ["Compare AI agents", "/compare"], ["Editorial methodology", "/methodology"]]
  },
  {
    slug: "prepare-a-prompt",
    title: "How to Build and Review a Workflow Prompt",
    description: "Use the BestAIAgent.in workspace to prepare a reusable prompt, review its data boundaries and keep a copy in your browser before using an AI tool.",
    answer: "Pick a template for one task, write a concrete request and state how you will judge the result. The workspace assembles an editable prompt and lets you save it in your browser. Copy only the information your team is permitted to share with the model provider you choose.",
    sections: [
      ["How do you assemble the prompt?", "Open the workspace. Pick a role, enter your task and build the prompt. Edit the generated instructions so the model can identify the required inputs, output format and review criteria."],
      ["Where does the prompt go?", "Saving stores the prompt in the current browser. Copying makes it available on your device clipboard. You decide which AI tool to use and what to paste into it."]
    ],
    links: [["Open prompt workspace", "/workspace"], ["Privacy policy", "/privacy-policy"]]
  },
  {
    slug: "use-public-feeds",
    title: "How to Read BestAIAgent.in Public Feeds",
    description: "Use the public JSON catalog, static search index and Markdown guides to read evidence-gated listings. See example URLs, response fields and errors.",
    answer: "Use the catalog for published entity records and the search index for lightweight discovery. Read the linked page and its evidence before citing a claim. Markdown gives you the public documentation corpus, and the manifest for each data feed explains its purpose, query behavior and expected response.",
    sections: [
      ["Which endpoints should you start with?", "Fetch the read manifest, then choose the catalog or search index. The catalog is the main source for published data. The site search index is a smaller list of approved entities and reviewed guides."],
      ["How do you recover from a failed request?", "Check the URL against the read manifest. Use the canonical HTTPS host and retry a temporary network failure with backoff. A missing record can indicate that the public evidence gate has not cleared it."],
      ["How should you handle code search?", "The public code index lists a small set of explicitly published examples. On the Node.js deployment, pass q to the code search endpoint. On GitHub Pages, filter the returned static JSON records in your client."]
    ],
    links: [["Project catalog", "/catalog.json"], ["Public reads", "/catalog/reads.json"], ["Error guide", "/catalog/errors.json"], ["Code index", "/code/index.json"]]
  }
] as const;

export const rawDocPath = (slug: string) => `/llms.mdx/docs/${slug}/content.md`;
export const findDoc = (slug: string) => discoveryDocs.find(doc => doc.slug === slug);

export function docMarkdown(doc: typeof discoveryDocs[number]) {
  return [
    `# ${doc.title}`, doc.answer,
    ...doc.sections.map(([heading, body]) => `## ${heading}\n\n${body}`),
    "## Related resources",
    doc.links.map(([label, href]) => `- [${label}](${absolute(href)})`).join("\n"),
    `Canonical: ${absolute(`/docs/${doc.slug}`)}`
  ].join("\n\n") + "\n";
}

export const markdownIndex = discoveryDocs.map(doc =>
  `- [${doc.title}](${absolute(rawDocPath(doc.slug))}): ${doc.description}`
).join("\n");
