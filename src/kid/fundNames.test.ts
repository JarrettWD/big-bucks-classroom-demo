// The student screens name each fund by its disguised demo name.
import { describe, expect, it } from 'vitest';
import { fundLabel, fundShortName, optionName } from './fundNames';
import { optionList } from './graphs/graphData';

describe('fund labels', () => {
  it('names every fund by its demo name', () => {
    expect(fundLabel('big')).toBe('Big Companies Fund');
    expect(fundLabel('tech')).toBe('Tech Fund');
    expect(fundLabel('canada')).toBe('Canada Fund');
    expect(fundShortName('canada')).toBe('Canada');
  });
  it('never passes an unknown name through as a fund label it does not know', () => {
    expect(fundLabel('other', 'Other')).toBe('Other Fund');
    expect(fundLabel(null)).toBe('a fund');
  });
  it('leaves savings and GICs alone', () => {
    expect(optionName('savings', 'Savings')).toBe('Savings');
    expect(optionName('gic', 'GICs')).toBe('GICs');
    expect(optionName('big', 'anything')).toBe('Big Companies Fund');
  });
  it('is what the graphs show', () => {
    const o = optionList([{ id: 'canada', name: 'Canada', colour: '#074945', sort_order: 3 }]);
    expect(o.map((x) => x.name)).toEqual(['Savings', 'GICs', 'Canada Fund']);
  });
});
