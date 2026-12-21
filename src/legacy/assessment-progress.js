export function getAssessmentProgress(company, definition) {
  const response = company?.resp && typeof company.resp === 'object' ? company.resp : {};
  const resultsDimensionId = definition?.resultsDimensionId || 'results';
  const dimensions = (definition?.dimensions || []).filter(dimension =>
    dimension &&
    dimension.id !== resultsDimensionId &&
    dimension.id !== 'assessment_results' &&
    dimension.id !== 'results' &&
    Array.isArray(dimension.criteria)
  );
  const total = dimensions.reduce((sum, dimension) => sum + dimension.criteria.length, 0);
  const answered = dimensions.reduce((sum, dimension) => sum + dimension.criteria.filter(criterion => {
    const value = response?.[dimension.id]?.[criterion.id]?.value;
    return typeof value === 'number' && value > 0;
  }).length, 0);
  const percentage = total > 0 ? Math.round(answered / total * 100) : 0;
  return {
    answered,
    total,
    percentage,
    completed: company?.status === 'completed' || (total > 0 && answered === total),
  };
}
