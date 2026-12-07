# Drupal ADK - @drupalmcp/adk

This package works alongside [`@google/adk`](https://www.npmjs.com/package/@google/adk)
and helps you integrate your Drupal website with your ADK application through MCP.

## Install

```bash
npm install @drupalmcp/adk @google/adk
```

## Use

```ts
import { LlmAgent } from '@google/adk';
import { DrupalOAuth, drupalTools } from '@drupalmcp/adk';

export const rootAgent = new LlmAgent({
  name: 'site_editor',
  model: 'gemini-flash-latest',
  instruction: 'Help with the Drupal site.',
  tools: [drupalTools({ auth: DrupalOAuth.fromEnv() })],
});
```

Or load an agent defined on the site, with its instructions:

```ts
import { DrupalOAuth, drupalAgent } from '@drupalmcp/adk';

export const rootAgent = await drupalAgent({
  auth: DrupalOAuth.fromEnv(),
  id: 'site_editor',
  model: 'gemini-flash-latest',
});
```

## Configure

The site needs [`drupal/mcp`](https://www.drupal.org/project/mcp) 2.0 or later.
Run `drush mcp:setup --agents` on it, and set what it prints:

```
DRUPAL_BASE_URL=https://example.com
DRUPAL_CLIENT_ID=agent-draft
DRUPAL_CLIENT_SECRET=...
```

`agent-draft` may read and write drafts. `agent-publish` may also publish.

## License

Apache-2.0
