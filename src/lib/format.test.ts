import { describe, expect, it } from 'vitest';
import { formatDuration, formatKm, formatPace, parsePace, weekStart } from './format';

describe('format', () => {
  it("formate l'allure, la durée et la distance", () => {
    expect(formatPace(330)).toBe('5:30 /km');
    expect(formatPace(null)).toBe('–');
    expect(formatDuration(2700)).toBe('45 min');
    expect(formatDuration(4320)).toBe('1 h 12');
    expect(formatKm(10500)).toBe('10,5 km');
  });

  it("lit une allure saisie", () => {
    expect(parsePace('5:30')).toBe(330);
    expect(parsePace('5:75')).toBeNull();
    expect(parsePace('abc')).toBeNull();
  });

  it('trouve le lundi de la semaine', () => {
    expect(weekStart('2026-12-18')).toBe('2026-12-14'); // vendredi
    expect(weekStart('2026-12-14')).toBe('2026-12-14'); // lundi
    expect(weekStart('2026-12-20')).toBe('2026-12-14'); // dimanche
  });
});
