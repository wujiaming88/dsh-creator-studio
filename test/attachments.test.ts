import { describe, expect, it, vi } from 'vitest';
import { createDshAttachmentBridge, isImageMediaType } from '../src/host/attachments';

describe('DSH attachment bridge', () => {
  it('accepts only raster image media types', () => {
    for (const mediaType of ['image/png', 'image/jpeg', 'image/webp', 'image/gif']) expect(isImageMediaType(mediaType)).toBe(true);
    for (const mediaType of ['image/svg+xml', 'text/plain', 'application/pdf', 'IMAGE/PNG']) expect(isImageMediaType(mediaType)).toBe(false);
  });

  it('returns null unless all DSH attachment service methods are available', () => {
    expect(createDshAttachmentBridge(undefined)).toBeNull();
    const service = { saveImage: vi.fn(), saveFile: vi.fn(), admitPromptContent: vi.fn() };
    expect(createDshAttachmentBridge({ ...service, saveImage: undefined })).toBeNull();
    expect(createDshAttachmentBridge({ ...service, saveFile: 7 })).toBeNull();
    expect(createDshAttachmentBridge({ ...service, admitPromptContent: undefined })).toBeNull();
  });

  it('delegates saveImage, saveFile and prompt admission to the DSH service', async () => {
    const bridge = createDshAttachmentBridge({
      saveImage: vi.fn(async (input: any) => ({ attachmentId: 'sha256:a', mediaType: input.mediaType, bytes: 4, width: 1, height: 1 })),
      saveFile: vi.fn(async (input: any) => ({ attachmentId: 'sha256:b', name: input.name ?? 'file', bytes: 2 })),
      admitPromptContent: vi.fn(async (content: any[]) => content),
    })!;
    const data = new Uint8Array([1, 2, 3, 4]);
    await expect(bridge.saveImage({ data, mediaType: 'image/png', name: 'a.png' })).resolves.toMatchObject({ attachmentId: 'sha256:a', width: 1, height: 1 });
    await expect(bridge.saveFile({ data: data.subarray(0, 2), name: 'a.txt' })).resolves.toMatchObject({ attachmentId: 'sha256:b', name: 'a.txt' });
    await expect(bridge.admitPromptContent([{ type: 'text', text: 'hi' }])).resolves.toEqual([{ type: 'text', text: 'hi' }]);
  });
});
