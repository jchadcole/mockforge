// Matches an incoming request path against a stored endpoint pattern.
// Patterns use Express-style `:param` segments, e.g. "/tickets/:id" matches
// "/tickets/TCK-1001". Segment counts must match exactly -- no wildcards
// spanning multiple segments.
export function matchPath(pattern: string, actual: string): boolean {
  const patternSegments = pattern.split("/").filter(Boolean);
  const actualSegments = actual.split("/").filter(Boolean);
  if (patternSegments.length !== actualSegments.length) {
    return false;
  }
  return patternSegments.every((segment, i) => segment.startsWith(":") || segment === actualSegments[i]);
}

// More literal segments = more specific. Used to prefer an exact match
// (e.g. "/tickets/mine") over a parameterized one ("/tickets/:id") when both
// would otherwise match the same request.
export function specificity(pattern: string): number {
  return pattern.split("/").filter((s) => s && !s.startsWith(":")).length;
}

// The value at the pattern's final segment, but only when that segment is
// itself a :param (i.e. this is a "/resource/:id"-shaped item path, not a
// collection path or a nested sub-resource like "/resource/:id/status").
// Used by CRUD mode to find which record a request targets.
export function lastParamValue(pattern: string, actual: string): string | undefined {
  const patternSegments = pattern.split("/").filter(Boolean);
  const actualSegments = actual.split("/").filter(Boolean);
  const lastIndex = patternSegments.length - 1;
  if (lastIndex < 0 || !patternSegments[lastIndex]?.startsWith(":")) return undefined;
  return actualSegments[lastIndex];
}
