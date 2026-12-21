import { describe, expect, it } from 'vitest';
import { getAssessmentProgress } from './assessment-progress';

const definition = (dimensionCount, criteriaPerDimension) => ({
  dimensions: Array.from({ length: dimensionCount }, (_, dimensionIndex) => ({
    id: `dimension-${dimensionIndex}`,
    criteria: Array.from({ length: criteriaPerDimension }, (_, criterionIndex) => ({ id: `criterion-${criterionIndex}` })),
  })),
});

const answers = (dimensionCount, criteriaPerDimension) => Object.fromEntries(
  Array.from({ length: dimensionCount }, (_, dimensionIndex) => [
    `dimension-${dimensionIndex}`,
    Object.fromEntries(Array.from({ length: criteriaPerDimension }, (_, criterionIndex) => [
      `criterion-${criterionIndex}`,
      { value: 1 },
    ])),
  ]),
);

describe('assessment progress in the sidebar', () => {
  it('uses the company model so a completed assessment does not become 89 percent under another model', () => {
    const company = { status: 'draft', resp: answers(2, 4) };
    const companyModel = definition(2, 4);
    const otherActiveModel = definition(2, 4);
    otherActiveModel.dimensions[1].criteria.push({ id: 'criterion-4' });
    expect(getAssessmentProgress(company, otherActiveModel).percentage).toBe(89);
    expect(getAssessmentProgress(company, companyModel)).toMatchObject({ answered: 8, total: 8, percentage: 100, completed: true });
  });

  it('keeps an explicitly completed assessment completed after later model changes', () => {
    const company = { status: 'completed', resp: answers(1, 8) };
    expect(getAssessmentProgress(company, definition(1, 9))).toMatchObject({ percentage: 89, completed: true });
  });

  it('excludes the results tab from the progress total', () => {
    const model = { ...definition(1, 2), dimensions: [...definition(1, 2).dimensions, { id: 'assessment_results', criteria: [{ id: 'result' }] }] };
    expect(getAssessmentProgress({ resp: answers(1, 2) }, model)).toMatchObject({ answered: 2, total: 2, percentage: 100 });
  });
});
