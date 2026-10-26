import { getCapabilities } from '../../../core/application/get-capabilities';
import { StaticTrainingCatalog } from '../../../adapters/static-training-catalog';
export async function GET() {
  return Response.json(await getCapabilities(new StaticTrainingCatalog()));
}
