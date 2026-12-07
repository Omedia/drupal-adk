# Drupal ADK - @drupalmcp/adk

This package works alongside [`@google/adk`](https://www.npmjs.com/package/@google/adk)
and helps you integrate your Drupal website with your ADK application through
MCP.

The Drupal side is the module [`drupal/mcp`](https://www.drupal.org/project/mcp),
which publishes a site's tools over the Model Context Protocol and decides what
each credential may do. This repository is the ADK side, in TypeScript.

| Package | What it is |
|---|---|
| [`@drupalmcp/adk`](packages/adk) | Drupal tools, credentials and agent definitions for an ADK agent |

## Quick start

```bash
npm install @drupalmcp/adk @google/adk @google/adk-devtools
```

```ts
// agents/my-site/agent.ts
import { LlmAgent } from '@google/adk';
import { DrupalOAuth, drupalTools } from '@drupalmcp/adk';

export const rootAgent = new LlmAgent({
  name: 'site_editor',
  model: 'gemini-flash-latest',
  instruction: 'Help with the Drupal site. Never say something is published unless a tool said so.',
  tools: [drupalTools({ auth: DrupalOAuth.fromEnv() })],
});
```

```bash
npx adk web agents
```

Four environment variables, three of which the Drupal site prints when you
run `drush mcp:setup --agents`:

```
GOOGLE_API_KEY=...            # https://aistudio.google.com/apikey
DRUPAL_BASE_URL=https://example.com
DRUPAL_CLIENT_ID=agent-draft
DRUPAL_CLIENT_SECRET=...
```

## What the credential decides

A Drupal site running `drupal/mcp` 2.0 protects its tools with scopes:
`drupal:content:read`, `drupal:content:write` and `drupal:content:publish`.
People sign in with their own Drupal account through
[Agent Access](https://www.drupal.org/project/agent_access). Programs that run
without a person use robot credentials, which are off until you run
`drush mcp:setup --agents`: `agent-draft` may read and write, and
`agent-publish` may also publish.

An agent holding the draft credential can write as much as it likes and still
cannot publish, because the server refuses the call. The library turns that
refusal into a sentence the model can act on, naming only the scope it lacks:

> The site refused: this credential does not hold the drupal:content:publish
> scope. Say so plainly and do not try again; a different credential is needed.

See [the security model](https://drupalmcp.io/security-model/).

## Requirements

Node 24.13 or later, and a Drupal site running `drupal/mcp` 2.0 or later.

## Working on it

```bash
npm install
npm run check                    # lint, build, test
npm --workspace @drupalmcp/adk run test:live    # needs a real site, see below
```

The live tests talk to a Drupal site and are skipped unless `DRUPALMCP_LIVE=1`
and the site variables are set. They mint a token, list the tools, read the
site, confirm the publish tool is refused, and load an agent defined in Drupal
(`DRUPALMCP_AGENT`, default `site_editor`).

Apache-2.0.
