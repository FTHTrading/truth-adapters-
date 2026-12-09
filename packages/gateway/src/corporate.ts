export const GENESIS_ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "UnyKorn LLC",
  url: "https://genesis402.com",
  email: "support@unykorn.org",
  address: {
    "@type": "PostalAddress",
    streetAddress: "5655 Peachtree Parkway NW",
    addressLocality: "Norcross",
    addressRegion: "GA",
    addressCountry: "US",
  },
  sameAs: [
    "https://github.com/FTHTrading/genesis402-agent-kit",
    "https://twin.unykorn.org",
    "https://chain.unykorn.ai",
  ],
} as const;

export const GENESIS_CONTACT = { email: "support@unykorn.org" } as const;

export const GENESIS_REPOSITORY = "https://github.com/FTHTrading/genesis402-agent-kit";

export const GENESIS_AUDIT = {
  overview: "https://audit.genesis402.com/overview",
  services: "https://audit.genesis402.com/services",
  fleet: "https://audit.genesis402.com/fleet",
  gate: "https://audit.genesis402.com/gate",
  mcp: "https://audit.genesis402.com/mcp",
} as const;

export const GENESIS_EVIDENCE_POLICY =
  "Public receipt and identity links must be independently verified; discovery metadata is not settlement proof.";

