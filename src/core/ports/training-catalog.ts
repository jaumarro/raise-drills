import type { Drill } from '../domain/training';
export interface TrainingCatalog { list(): Promise<readonly Drill[]>; }
