import { DRILLS, type DrillMode } from '../../core/domain/training';
import { SITE_NAME, SITE_URL } from '../site';
import { DYGMA_DOCS } from '../../components/dygma-docs';

export const dynamic = 'force-static';

const WHEN: Record<DrillMode, string> = {
  keys: 'Start here. Learn where every key, thumb key and layer symbol lives.',
  prose: 'Next step. Build speed on letters and punctuation in plain sentences.',
  code: 'When symbols, brackets and quotes slow you down.',
  nav: 'When you keep reaching for the mouse to move the cursor.',
  chords: 'When editor or terminal shortcuts slow you down.',
};

function body(): string {
  const drills = DRILLS.map(drill => `- [${drill.name}](${SITE_URL}/practice/${drill.id}): ${WHEN[drill.id]}`).join('\n');
  return `# ${SITE_NAME}

> Free browser drills for the Dygma Raise 2 split keyboard. Practice typing, layers, thumb keys, cursor movement and shortcuts on the stock layout, or import your own Bazecor backup so the drills follow your keymap.

- No account and no install. Everything runs in the browser.
- Without a backup, the drills use Dygma's stock Raise 2 layout.
- An imported Bazecor backup (in Bazecor: Preferences > Backups > Export Backup) stays in the browser's local storage and is never uploaded.
- Scoring uses what the keyboard sends, so macros, superkeys and layer holds count through their output.
- Independent project, not affiliated with Dygma. Source code is GPL-3.0-only.

## Drills

${drills}

## Your layout

- [My layout](${SITE_URL}/layout): load a Bazecor backup and see what each key does on every layer. Deleting it brings back the stock layout.

## Dygma documentation

- [How to save and load layers](${DYGMA_DOCS.backups}): exporting a full Bazecor backup with layers, macros and superkeys.
- [How to create and access layers](${DYGMA_DOCS.layers}): what layers are and how keys reach them.
- [Dygma Help Center](${DYGMA_DOCS.helpCenter})

## Optional

- [Privacy and local storage](${SITE_URL}/privacy): what the app stores and where.
- [Credits and licenses](${SITE_URL}/credits)
- [Source code](https://github.com/jaumarro/raise-drills)
`;
}

export function GET() {
  return new Response(body(), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
