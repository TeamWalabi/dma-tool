import { describe, it, expect } from "vitest";
import { computeSelfAssessmentScores, statementScore } from "./self-assessment-score";
describe("self assessment scoring", () => {
  it("capability agree 5 scores 5", () => expect(statementScore(5, false)).toBe(5));
  it("barrier agree 5 scores 1", () => expect(statementScore(5, true)).toBe(1));
  it("averages per dimension and groups org/tech", () => {
    const st = [{ id: "a", dimension: "Strategie" }, { id: "b", dimension: "Strategie", reverse_scored: true }, { id: "c", dimension: "Technologie" }];
    const r = computeSelfAssessmentScores(st, { a: 4, b: 2, c: 3 });
    expect(r.dimensions).toEqual([{ name: "Strategie", score: 4 }, { name: "Technologie", score: 3 }]);
    expect(r.organisational).toBe(4); expect(r.technical).toBe(3); expect(r.total).toBe(3.5);
  });
});
describe("criteria scores", () => {
  it("combines C and B of one criterion code", () => {
    const st = [{ id: "a", dimension: "Strategie", code: "ST1-C" }, { id: "b", dimension: "Strategie", code: "ST1-B", reverse_scored: true }];
    expect(computeSelfAssessmentScores(st, { a: 5, b: 2 }).criteria).toEqual([{ name: "ST1", score: 4.5 }]);
  });
});
