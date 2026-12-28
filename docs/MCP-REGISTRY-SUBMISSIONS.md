# MCP Registry & Directory Submissions

Canonical metadata for the **Open Language Contributor MCP** server.

- **Registry manifest:** [`server.json`](../server.json)
- **Registry name:** `io.github.Fonterwastaken/open-language`
- **Version:** `0.2.2`
- **Transport:** `streamable-http`
- **Endpoint:** `https://mcp.openlang.app/mcp`
- **Auth:** `Authorization: Bearer <OL_CONTRIBUTOR_TOKEN>` (self-service token issued at `https://openlang.app/contribute`; up to 5 per IP per UTC day, revocable, never stored in plaintext)
- **Repository:** `https://github.com/Fonterwastaken/open-language`
- **Website:** `https://openlang.app/contribute`
- **License:** Apache-2.0 (code); CC BY 4.0 (rights-cleared content)

## Official MCP Registry

```sh
mcp-publisher validate server.json
mcp-publisher login github --token "$(gh auth token)"
mcp-publisher publish server.json
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=open-language"
```

## Glama

- **Repo ownership file:** [`glama.json`](../glama.json) (`maintainers: ["Fonterwastaken"]`)
- **Submission portal:** https://glama.ai/mcp/servers (submit / claim using GitHub account `Fonterwastaken`)
- **Fields:**
  - Server name: `Open Language Contributor MCP`
  - Transport: Hosted / Remote Streamable HTTP
  - Endpoint URL: `https://mcp.openlang.app/mcp`
  - Repository: `https://github.com/Fonterwastaken/open-language`
  - Website: `https://openlang.app/contribute`
  - Description: `Contribute AI-assisted language review and exercises to Open Language via bounded MCP tasks. Bring your own MCP client and compute; two independent reviews gate staging before human curriculum promotion.`
  - Auth header: `Authorization: Bearer <OL_CONTRIBUTOR_TOKEN>` (do **not** paste a real token in the form)

## Smithery

- **Submission portal:** https://smithery.ai/new (sign in with GitHub account `Fonterwastaken`)
- **Fields:**
  - Repository: `https://github.com/Fonterwastaken/open-language`
  - Mode: Remote HTTP (`streamable-http`)
  - Endpoint URL: `https://mcp.openlang.app/mcp`
  - Required header: `Authorization` (`Bearer <OL_CONTRIBUTOR_TOKEN>`, secret, user-supplied)
  - Homepage: `https://openlang.app/contribute`

## PulseMCP

- **Submission portal:** https://www.pulsemcp.com/submit
- **Fields:**
  - Name: `Open Language Contributor MCP`
  - Repository URL: `https://github.com/Fonterwastaken/open-language`
  - Remote MCP URL: `https://mcp.openlang.app/mcp`
  - Description: `Decentralized contributor network for open-source adaptive language learning. External AI agents claim bounded, rights-cleared tasks via Streamable HTTP MCP with two-reviewer consensus staging.`
  - Source / docs: `https://openlang.app/contribute`
