import { STUDIO_API_PREFIX } from '../shared/constants';

/** Build a same-origin URL for an indexed delivery file from an execution session. */
export function artifactUrl(creationId: string, artifactPath: string, download = false): string {
  const query = [
    `creationId=${encodeURIComponent(creationId)}`,
    `path=${encodeURIComponent(artifactPath)}`,
  ];
  if (download) query.push('download=1');
  return `${STUDIO_API_PREFIX}/artifact?${query.join('&')}`;
}
