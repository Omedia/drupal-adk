import { describe, expect, it } from 'vitest';
import { describeRefusal, missingScopes, scopeFromChallenge } from '../src/errors.js';

describe('describeRefusal', () => {
  it('names the missing scope when the site says so', () => {
    const message = describeRefusal(
      new Error('insufficient_scope; Bearer realm="mcp_server", error="insufficient_scope", scope="mcp:publish"'),
    );
    expect(message).toContain('mcp:publish');
    expect(message).toContain('do not try again');
  });

  it('still explains a refusal with no challenge attached', () => {
    expect(describeRefusal({ code: -32002, message: 'insufficient_scope' })).toContain('not allowed');
  });

  it('separates a missing credential from a refused one', () => {
    expect(describeRefusal(new Error('authentication_required'))).toContain('client id and secret');
  });

  it('stays out of the way for anything else', () => {
    expect(describeRefusal(new Error('connect ECONNREFUSED'))).toBeNull();
    expect(describeRefusal(undefined)).toBeNull();
  });
});

describe('scopeFromChallenge', () => {
  it('reads the scope out of a WWW-Authenticate header', () => {
    expect(scopeFromChallenge('Bearer realm="mcp_server", error="insufficient_scope", scope="mcp:publish"')).toBe(
      'mcp:publish',
    );
  });

  it('returns null when there is nothing to read', () => {
    expect(scopeFromChallenge('Bearer realm="mcp_server"')).toBeNull();
    expect(scopeFromChallenge(null)).toBeNull();
  });
});

describe('missingScopes', () => {
  const challenge =
    'Bearer realm="mcp_server", error="insufficient_scope", scope="drupal:mcp:agent drupal:content:write drupal:content:publish"';

  it('names only the scopes the credential lacks', () => {
    expect(missingScopes(challenge, ['drupal:mcp:agent', 'drupal:content:write'])).toEqual(['drupal:content:publish']);
  });

  it('falls back to every needed scope when the granted ones are unknown', () => {
    expect(missingScopes(challenge)).toHaveLength(3);
  });

  it('describes a refusal with the new scope names', () => {
    expect(describeRefusal(new Error(`insufficient_scope; ${challenge}`))).toContain('drupal:content:publish');
  });
});
