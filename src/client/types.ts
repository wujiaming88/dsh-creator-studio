import type { ActionResponse, StudioData } from '../shared/types';

export type ViewKey = 'create' | 'roles' | 'skills' | 'platforms' | 'config';

export type RunAction = (
  type: string,
  payload?: Record<string, unknown>,
  successMessage?: string,
) => Promise<ActionResponse | null>;

export type StudioSnapshot = StudioData;
