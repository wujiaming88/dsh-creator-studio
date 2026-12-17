import type { ActionResponse, StudioData } from '../shared/types';

export type ViewKey = 'overview' | 'content' | 'assets' | 'flows' | 'roles' | 'skills' | 'capabilities';

export type RunAction = (
  type: string,
  payload?: Record<string, unknown>,
  successMessage?: string,
) => Promise<ActionResponse | null>;

export type StudioSnapshot = StudioData;
