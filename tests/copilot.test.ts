import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import {
  AFRICA_PAIRS,
  BRIEF,
  CONVERSATION,
  FACT_CHECK,
  HYPOTHESIS,
  STARTERS,
  STATUS,
  type StatusRow,
} from '../src/content/copilot';

/**
 * The Copilot guide promises things a reader cannot check by eye: the zips
 * they download are the skills printed on the page, the instructions fit
 * Agent Builder, every status follows the UNSD method, every statistic of the
 * hypothesis test follows from the 54 values the server returned, and the
 * fact-check uses the brief's own figures.
 */
const ROOT = join(__dirname, '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const SKILLS = ['un-country-brief', 'un-hypothesis-report'] as const;
const BRIEF_SKILL = read('kit/skills/un-country-brief/SKILL.md');
const TEST_SKILL = read('kit/skills/un-hypothesis-report/SKILL.md');
const INSTRUCTIONS = read('kit/copilot-builder/instructions.txt');

/** The files in a zip, read from its local headers. */
function unzip(path: string): Map<string, string> {
  const buf = readFileSync(path);
  const files = new Map<string, string>();
  let at = 0;
  while (at + 30 <= buf.length && buf.readUInt32LE(at) === 0x04034b50) {
    const method = buf.readUInt16LE(at + 8);
    const size = buf.readUInt32LE(at + 18);
    const nameLength = buf.readUInt16LE(at + 26);
    const extraLength = buf.readUInt16LE(at + 28);
    const name = buf.toString('utf8', at + 30, at + 30 + nameLength);
    const start = at + 30 + nameLength + extraLength;
    const data = buf.subarray(start, start + size);
    files.set(name, (method === 8 ? inflateRawSync(data) : data).toString('utf8'));
    at = start + size;
  }
  return files;
}

/** The "trend to target" method of the UNSD Technical Note for Progress Assessment. */
function unsdStatus(row: StatusRow): string {
  const years = row.latestYear - 2015;
  const r = (row.latest / row.baseline) ** (1 / years) - 1;
  const band = (x: number, cuts: [number, number, number, number]) =>
    x >= cuts[0] ? 'On track or target met'
    : x >= cuts[1] ? 'Moderate progress, acceleration needed'
    : x >= cuts[2] ? 'Marginal progress'
    : x >= cuts[3] ? 'Stagnation'
    : 'Regression';
  if (row.target === null) return band(row.better === 'lower' ? -r : r, [0.02, 0.0125, 0.005, 0]);
  const met = (v: number) => (row.better === 'lower' ? v <= row.target! : v >= row.target!);
  if (met(row.baseline)) return met(row.latest) ? 'On track or target met' : 'Regression';
  const projected = row.latest * (1 + r) ** (2030 - row.latestYear);
  return band((projected - row.baseline) / (row.target - row.baseline), [0.95, 0.5, 0.1, 0]);
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
function pearson(x: number[], y: number[]): number {
  const mx = mean(x);
  const my = mean(y);
  const dx = x.map((v) => v - mx);
  const dy = y.map((v) => v - my);
  const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * (b[i] ?? NaN), 0);
  return dot(dx, dy) / Math.sqrt(dot(dx, dx) * dot(dy, dy));
}
/** Ranks from 1, ties given their average rank. */
function ranks(v: number[]): number[] {
  const sorted = [...v].sort((a, b) => a - b);
  return v.map((value) => {
    const first = sorted.indexOf(value);
    const last = sorted.lastIndexOf(value);
    return (first + last) / 2 + 1;
  });
}
function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

describe('the skills', () => {
  it.each(SKILLS)('%s is the same file in both zips and on the page', (skill) => {
    const text = read(`kit/skills/${skill}/SKILL.md`);
    for (const zip of [`kit/dist/${skill}.zip`, `public/kit/${skill}.zip`]) {
      const files = unzip(join(ROOT, zip));
      expect([...files.keys()], zip).toEqual([`${skill}/SKILL.md`]);
      expect(files.get(`${skill}/SKILL.md`), zip).toBe(text);
    }
  });

  it.each(SKILLS)('%s has the name and description Copilot asks for', (skill) => {
    const front = read(`kit/skills/${skill}/SKILL.md`).match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
    expect(front).toMatch(new RegExp(`^name: ${skill}$`, 'm'));
    const description = front.match(/^description: (.+)$/m)?.[1] ?? '';
    expect(description.length).toBeGreaterThan(100);
    expect(description.length).toBeLessThanOrEqual(1024);
  });

  it('never asks the server for a whole series, which empties the reply', () => {
    expect(BRIEF_SKILL).toContain('Never ask for `date: "all"`');
    expect(BRIEF_SKILL.match(/"all"/g)).toHaveLength(1);
  });

  it('has the test run in the UN Data Commons agent’s own Python, on every row', () => {
    expect(TEST_SKILL).toContain('Call get_child_observations with variable_dcid "[driver series id]"');
    expect(TEST_SKILL).toContain('run Python on every row both calls returned');
  });

  it('draws charts in Python, which Copilot shows as charts', () => {
    expect(TEST_SKILL).toMatch(/never write HTML or JavaScript for a chart/);
  });
});

describe('the agent', () => {
  it('has instructions that fit Agent Builder and name both skills', () => {
    expect(INSTRUCTIONS.length).toBeLessThan(8000);
    for (const skill of SKILLS) expect(INSTRUCTIONS).toContain(skill);
  });

  it('suggests the prompts the page walks through, in order, within Agent Builder’s twelve', () => {
    expect(CONVERSATION.map((t) => t.prompt)).toEqual(STARTERS.map((s) => s.message));
    expect(STARTERS.length).toBeLessThanOrEqual(12);
  });
});

describe('what it gave', () => {
  it('uses only series the skills name', () => {
    for (const row of [...BRIEF, ...STATUS]) expect(BRIEF_SKILL, row.series).toContain(`\`${row.series}\``);
    for (const s of [HYPOTHESIS.driver, HYPOTHESIS.outcome]) expect(TEST_SKILL, s.series).toContain(`\`${s.series}\``);
  });

  it('shows each latest value as the server returned it', () => {
    for (const row of STATUS) {
      const brief = BRIEF.find((b) => b.series === row.series);
      expect(brief, row.series).toBeDefined();
      expect(row.latest, row.series).toBe(brief!.value);
      expect(row.latestYear, row.series).toBe(brief!.year);
    }
  });

  it('gives each status the UNSD method gives', () => {
    for (const row of STATUS) expect(row.status, row.series).toBe(unsdStatus(row));
  });
});

describe('the hypothesis test', () => {
  const x = AFRICA_PAIRS.map((p) => p.attended);
  const y = AFRICA_PAIRS.map((p) => p.maternalMortality);

  it('covers the 54 Member States in Africa once each', () => {
    expect(AFRICA_PAIRS).toHaveLength(HYPOTHESIS.n);
    expect(new Set(AFRICA_PAIRS.map((p) => p.iso3)).size).toBe(54);
  });

  it('reports the correlations the data gives', () => {
    expect(pearson(ranks(x), ranks(y))).toBeCloseTo(HYPOTHESIS.rho, 4);
    expect(pearson(x, y)).toBeCloseTo(HYPOTHESIS.r, 4);
  });

  it('reports the medians of the top and bottom thirds, and their ratio', () => {
    const sorted = [...AFRICA_PAIRS].sort((a, b) => a.attended - b.attended);
    const third = HYPOTHESIS.n / 3;
    const bottom = median(sorted.slice(0, third).map((p) => p.maternalMortality));
    const top = median(sorted.slice(-third).map((p) => p.maternalMortality));
    expect(top).toBeCloseTo(HYPOTHESIS.topThird, 2);
    expect(bottom).toBeCloseTo(HYPOTHESIS.bottomThird, 2);
    expect(bottom / top).toBeCloseTo(HYPOTHESIS.ratio, 2);
  });

  it('states the range of years the values come from', () => {
    const years = AFRICA_PAIRS.map((p) => p.attendedYear);
    expect(HYPOTHESIS.driver.years).toBe(`${Math.min(...years)}–${Math.max(...years)}`);
  });

  it('includes Kenya with the brief’s own maternal mortality figure', () => {
    const kenya = AFRICA_PAIRS.find((p) => p.iso3 === 'KEN');
    expect(kenya?.maternalMortality).toBe(BRIEF.find((b) => b.series === HYPOTHESIS.outcome.series)?.value);
  });
});

describe('the fact-check', () => {
  it('checks each claim against the value and year in the brief', () => {
    for (const row of FACT_CHECK.rows) {
      const brief = BRIEF.find((b) => b.series === row.series);
      expect(brief, row.series).toBeDefined();
      expect(row.value.startsWith(brief!.shown), row.series).toBe(true);
      expect(row.year, row.series).toBe(brief!.year);
    }
  });

  it('quotes each claim from the line it checks', () => {
    for (const row of FACT_CHECK.rows) expect(FACT_CHECK.claim).toContain(row.claim);
  });
});
