import { describe, expect, it, vi } from 'vitest';
import { DrupalOAuth, drupalTools } from '../src/index.js';

/** A toolset whose MCP session is a stub, so no site is needed. */
function stubbed(confirm: Parameters<typeof drupalTools>[0]['confirm']) {
  const callTool = vi.fn(async () => ({ content: [{ type: 'text', text: 'published' }] }));
  const toolset = drupalTools({
    auth: new DrupalOAuth({ baseUrl: 'https://example.com', clientId: 'x', clientSecret: 'y' }),
    confirm,
  });
  (toolset as any).connect = async () => ({
    listTools: async () => ({
      tools: [
        { name: 'tool_api__mcp_publish_content', inputSchema: { type: 'object', properties: {} } },
        { name: 'tool_api__tool_belt_entity_list', inputSchema: { type: 'object', properties: {} } },
      ],
    }),
    callTool,
  });
  return { toolset, callTool };
}

function context(toolConfirmation?: { confirmed: boolean }) {
  return { toolConfirmation, requestConfirmation: vi.fn(), actions: {} } as any;
}

describe('confirm', () => {
  it('asks a person before a listed tool runs', async () => {
    const { toolset, callTool } = stubbed(['tool_api__mcp_publish_content']);
    const [publish] = await toolset.getTools();
    const ctx = context();
    const result = await publish!.runAsync({ args: { id: '1' }, toolContext: ctx });
    expect(ctx.requestConfirmation).toHaveBeenCalledOnce();
    expect(JSON.stringify(result)).toContain('requires confirmation');
    expect(callTool).not.toHaveBeenCalled();
  });

  it('runs the call once approved, and not when rejected', async () => {
    const { toolset, callTool } = stubbed(['tool_api__mcp_publish_content']);
    const [publish] = await toolset.getTools();
    expect(JSON.stringify(await publish!.runAsync({ args: {}, toolContext: context({ confirmed: false }) }))).toContain(
      'rejected',
    );
    expect(callTool).not.toHaveBeenCalled();
    await publish!.runAsync({ args: {}, toolContext: context({ confirmed: true }) });
    expect(callTool).toHaveBeenCalledOnce();
  });

  it('leaves other tools alone', async () => {
    const { toolset, callTool } = stubbed((name) => name.endsWith('publish_content'));
    const [, list] = await toolset.getTools();
    await list!.runAsync({ args: {}, toolContext: context() });
    expect(callTool).toHaveBeenCalledOnce();
  });
});
