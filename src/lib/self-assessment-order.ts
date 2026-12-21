/** Move the data dimension after technology without changing statement order. */
export function orderSelfAssessmentStatements<T extends { dimension: string }>(statements: T[]): T[] {
  const isTechnology = (dimension: string) => ["technologie", "technology"].includes(dimension.trim().toLowerCase());
  const isData = (dimension: string) => ["data en analyse", "data en analyses", "data & analyse", "data & analysis", "gegevens en analyses"].includes(dimension.trim().toLowerCase());
  if (!statements.some(s => isTechnology(s.dimension))) return [...statements];
  const data = statements.filter(s => isData(s.dimension));
  const rest = statements.filter(s => !isData(s.dimension));
  const lastTechnology = rest.reduce((last, s, i) => isTechnology(s.dimension) ? i : last, -1);
  return [...rest.slice(0, lastTechnology + 1), ...data, ...rest.slice(lastTechnology + 1)];
}