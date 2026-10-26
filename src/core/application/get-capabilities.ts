import type { TrainingCatalog } from '../ports/training-catalog';
export async function getCapabilities(catalog: TrainingCatalog) {
  return { keyboards: ['raise-2'], layoutStorage: 'browser', drills: await catalog.list() };
}
