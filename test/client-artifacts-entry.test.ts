import React from 'react';
import { describe, expect, it } from 'vitest';
import { artifactUrl } from '../src/client/artifacts';
import { createPlugin } from '../src/client/bootstrap';

describe('client artifacts and bundle entry', () => {
  it('encodes creation ids and nested Chinese paths for preview and download', () => {
    expect(artifactUrl('creation 1', 'images/封面 01.png', true))
      .toBe('/creator-studio/api/artifact?creationId=creation%201&path=images%2F%E5%B0%81%E9%9D%A2%2001.png&download=1');
    expect(artifactUrl('c', 'note.md')).toBe('/creator-studio/api/artifact?creationId=c&path=note.md');
  });

  it('exposes the plugin through the browser bundle entry', () => {
    const plugin = createPlugin(React);
    expect(plugin.inject).toEqual(['slots', 'uiWorkspace', 'sessions', 'uiSession']);
    expect(plugin.App).toBeTypeOf('function');
  });
});
