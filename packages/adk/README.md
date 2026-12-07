# Drupal ADK - @drupalmcp/adk

This package works alongside [`@google/adk`](https://www.npmjs.com/package/@google/adk)
and helps you integrate your Drupal website with your [ADK](https://adk.dev)
application through MCP: credentials, the site's tools, agents defined in
Drupal, and refusals that keep an agent honest.

The site needs [`drupal/mcp`](https://www.drupal.org/project/mcp) 2.0 or later.

```bash
npm install @drupalmcp/adk @google/adk
```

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

`DrupalOAuth.fromEnv()` reads `DRUPAL_BASE_URL`, `DRUPAL_CLIENT_ID`,
`DRUPAL_CLIENT_SECRET` and the optional `DRUPAL_SCOPES`. The site prints the
first three when you run `drush mcp:setup --agents`, which switches on the
robot credentials `agent-draft` (read and write) and `agent-publish` (also
publish).

## What it does for you

**Keeps the token fresh.** Drupal's access tokens last five minutes by
default. The bearer is attached per request, so a token expiring in the
middle of a conversation is replaced without the agent noticing.

**Makes the tool schemas readable.** Drupal describes an optional parameter
as `oneOf: [{type: 'string'}, {type: 'null'}]`, and an entity parameter with
no type at all. Gemini understands neither, so those parameters arrive
untyped and the model cannot fill them in: the whole write path is
unreachable. `drupalTools()` rewrites both on the way through. You can use
the rewrite on its own with `normaliseSchema()`.

**Explains a refusal.** A call the credential may not make comes back as
HTTP 403 with a challenge listing the scopes it needs, such as
`drupal:content:publish`. That header is dropped before the error reaches
you, so the library keeps it, works out which scope this credential lacks,
and gives the model a sentence that says what happened and that retrying will
not help.

**Resolves its dependencies once, at import.** The tools are built on the
protocol SDK directly rather than on the agent kit's own MCP toolset, which
looks the SDK up lazily at the first tool call from whatever directory it
happens to be running in. That lookup fails inside the dev server's temporary
build folder, reporting a missing dependency that is sitting in
`node_modules`. Importing at the top of the file cannot fail that way.

## Agents defined in Drupal

If the site has the [MCP Agents](https://www.drupal.org/project/mcp) module,
an agent's instructions can live in Drupal rather than in this file:

```ts
import { DrupalOAuth, drupalAgent } from '@drupalmcp/adk';

export const rootAgent = await drupalAgent({
  auth: DrupalOAuth.fromEnv(),
  id: 'site_editor',
});
```

The definition is read again on every turn, so editing the prompt at
Configuration → AI → Tools and automation → Agents changes the next answer
with nothing restarted. If the site also runs the Context Control Center,
whatever context it selects for that agent is appended under a heading, which
is how a tone-of-voice rule reaches an agent running outside Drupal.

`listAgents(auth)` returns what the site publishes. `cacheMs` controls how
long a definition is reused; it defaults to ten seconds and zero re-reads
every turn.

If the site has no such agent, the call refuses and says where to look rather
than failing obscurely. Keep these agents in their own folder: the ADK dev
server loads every agent in the directory you point it at, and one that cannot
reach its definition will report that at startup.

## Asking a person before a call runs

```ts
drupalTools({ auth, confirm: ['tool_api__mcp_publish_content'] });
```

Listed tools go through ADK's own tool confirmation: the agent pauses with an
`adk_request_confirmation` request, and the call runs only once a person
approves it. A rejected call is reported back to the model, which is told not
to try again. `confirm` also takes a function of the tool name and arguments.

This is a courtesy to the person, not a security boundary. What the site
allows is still decided by the credential's scopes.

## Choosing what the agent can reach

```ts
drupalTools({ auth, only: ['tool_api__tool_belt_entity_list'] });
drupalTools({ auth, except: ['tool_api__tool_belt_entity_bundle_list'] });
```

`only` narrows the tool list and `except` removes from it. Both are a
convenience, not a boundary: what the agent may actually do is decided by the
credential's scopes on the server.

`except` earns its keep for a tool the site publishes that this credential can
never run. Listing a content type's bundles, for instance, needs an
administrator permission an agent should not have, so offering the tool only
invites a refusal in the middle of a job.

Apache-2.0. Source: [Omedia/drupal-adk](https://github.com/Omedia/drupal-adk).
