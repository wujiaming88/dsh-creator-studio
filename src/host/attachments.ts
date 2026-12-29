import type { CreationFileRef, CreationImageRef } from '../shared/types';

/** Raster formats handled by DSH's image pipeline; other files use generic file storage. */
export const IMAGE_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;
export type ImageMediaType = (typeof IMAGE_MEDIA_TYPES)[number];

export function isImageMediaType(value: string): value is ImageMediaType {
  return (IMAGE_MEDIA_TYPES as readonly string[]).includes(value);
}

/**
 * Small injectable boundary over DSH's `attachments` service. The real bridge
 * saves uploads durably and uses `admitPromptContent` when constructing the
 * first user message of brief / execution sessions.
 */
export interface AttachmentBridge {
  saveImage(input: { data: Uint8Array; mediaType: ImageMediaType; name?: string }): Promise<CreationImageRef>;
  saveFile(input: { data: Uint8Array; name?: string }): Promise<CreationFileRef>;
  admitPromptContent(content: unknown[]): Promise<unknown[]>;
  /** Optional host-file accessors used by ACP runtimes to read durable attachments. */
  imageHostPath?(ref: CreationImageRef): string | undefined;
  fileHostPath?(ref: CreationFileRef): string | undefined;
}

export function createDshAttachmentBridge(attachments: any): AttachmentBridge | null {
  if (
    !attachments
    || typeof attachments.saveImage !== 'function'
    || typeof attachments.saveFile !== 'function'
    || typeof attachments.admitPromptContent !== 'function'
  ) return null;
  return {
    saveImage: input => attachments.saveImage(input) as Promise<CreationImageRef>,
    saveFile: input => attachments.saveFile(input) as Promise<CreationFileRef>,
    admitPromptContent: content => attachments.admitPromptContent(content) as Promise<unknown[]>,
    ...(typeof attachments.imageHostPath === 'function' ? { imageHostPath: (ref: CreationImageRef) => attachments.imageHostPath(ref) as string | undefined } : {}),
    ...(typeof attachments.fileHostPath === 'function' ? { fileHostPath: (ref: CreationFileRef) => attachments.fileHostPath(ref) as string | undefined } : {}),
  };
}
