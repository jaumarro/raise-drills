import { createGraphyKit } from '@graphysdk/react';
import { dumbbell } from '@graphysdk/geom-dumbbell';

// One kit for every progress chart; plugins are read once at mount, so it lives at module scope.
export const kit = createGraphyKit({ plugins: [dumbbell] });
