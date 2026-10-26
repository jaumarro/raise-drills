import { DRILLS } from '../core/domain/training';
import type { TrainingCatalog } from '../core/ports/training-catalog';
export class StaticTrainingCatalog implements TrainingCatalog {
  async list() { return DRILLS; }
}
