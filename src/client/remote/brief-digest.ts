import type { TaskBrief } from '../../shared/types';
/** Same canonical payload as Host briefDigest; never import Node crypto into Client. */
export async function remoteBriefDigest(brief: TaskBrief): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('当前环境无法校验任务书摘要，请在受信浏览器中重新打开。');
  const canonical = JSON.stringify([brief.title, brief.content, brief.submittedAt]);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}