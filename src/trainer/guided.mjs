const baseRoute = item => item.routes.find(route => route.access.length === 0);
const layerRoute = item => item.routes.find(route => route.access.length > 0);
const isSingle = glyph => [...glyph].length === 1;
const isLetter = glyph => isSingle(glyph) && /\p{L}/u.test(glyph);
// Punctuation and the ASCII math signs, not arrows or other navigation glyphs.
const isSymbol = glyph => isSingle(glyph) && /\p{P}|[$+<=>^`|~]/u.test(glyph);

// A first session walks from a plain letter to a thumb key to a symbol that needs a layer, so the hold-then-tap idea comes last.
export function guidedSteps(items, { plain, isThumb, glyph }) {
  const candidates = items.filter(plain);
  const letter = candidates.find(item => isLetter(glyph(item)) && baseRoute(item) && !isThumb(baseRoute(item).pos));
  const thumb = candidates.find(item => baseRoute(item) && isThumb(baseRoute(item).pos));
  const layerOnly = candidates.filter(item => !baseRoute(item) && layerRoute(item));
  const symbol = layerOnly.find(item => isSymbol(glyph(item))) ?? layerOnly.find(item => isSingle(glyph(item))) ?? layerOnly[0];
  return [
    letter && { item: letter, route: baseRoute(letter), kind: 'letter' },
    thumb && { item: thumb, route: baseRoute(thumb), kind: 'thumb' },
    symbol && { item: symbol, route: layerRoute(symbol), kind: 'layer' },
  ].filter(Boolean);
}
