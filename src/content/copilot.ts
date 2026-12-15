/**
 * The Copilot agent guide (/guides/copilot/): what goes into Agent Builder,
 * the conversation to run, and what Copilot returned when it was run.
 *
 * STARTERS are the agent's Suggested prompts exactly as configured. BRIEF,
 * HYPOTHESIS, REPORT and FACT_CHECK are what Copilot returned in the UN
 * Secretariat tenant on 15 December 2026. AFRICA_PAIRS are the values the UN
 * Data Commons returned that day for the 54 countries in the test;
 * tests/copilot.test.ts recomputes every statistic in HYPOTHESIS from them,
 * and checks every fact-check value against the brief.
 */

export interface Starter {
  title: string;
  message: string;
}

const BRIEF_PROMPT = 'Prepare an SDG country brief for Kenya.';
const TEST_PROMPT =
  'Test the hypothesis that maternal mortality is lower in African countries where more births are attended by skilled health personnel.';
const REPORT_PROMPT = 'Write the evidence report on this hypothesis test, with the chart, the limitations and the number check.';
const FACT_CHECK_CLAIM =
  'Kenya has already met the SDG target for maternal mortality, nine in ten Kenyans now have electricity, and about a third use the Internet.';
const FACT_CHECK_PROMPT = `Fact-check this line from a draft speech: "${FACT_CHECK_CLAIM}"`;
const STATUS_PROMPT =
  'Is maternal mortality on track? Ask the UN Data Commons agent to call get_observations with its variable_dcid, place_dcid "country/KEN" and date "2015", then apply the UNSD method.';
const REMARKS_PROMPT =
  "Draft 250-word remarks on Kenya's SDG progress for the Resident Coordinator, using only the figures above, with footnotes.";

export const STARTERS: readonly Starter[] = [
  { title: 'SDG country brief', message: BRIEF_PROMPT },
  { title: 'Test a hypothesis', message: TEST_PROMPT },
  { title: 'Write the report', message: REPORT_PROMPT },
  { title: 'Fact-check a claim', message: FACT_CHECK_PROMPT },
  { title: 'Is it on track?', message: STATUS_PROMPT },
  { title: 'Draft remarks', message: REMARKS_PROMPT },
];

export interface Turn {
  title: string;
  /** One line for the summary at the top of the page. */
  short: string;
  prompt: string;
  /** What appears on screen, so a reader knows it worked. */
  expect: string;
}

export const CONVERSATION: readonly Turn[] = [
  {
    title: 'The brief',
    short: 'Six indicators, each with its latest value, year and source.',
    prompt: BRIEF_PROMPT,
    expect:
      'A line saying it is using the un-country-brief skill, then a Confirm card for each indicator: click Confirm on each. About two minutes later, a one-page brief marked “Draft for review and clearance”: three key messages, a table, what to watch, data notes, sources and a number check.',
  },
  {
    title: 'The hypothesis test',
    short: 'Two indicators for all 54 African countries, the correlation in Python, and a verdict by a stated rule.',
    prompt: TEST_PROMPT,
    expect:
      'The hypothesis and its null in a short table, then two Confirm cards: one fetch for every African country, then the statistics run in Python. Then n, Spearman’s rho, Pearson’s r, the medians of the top and bottom thirds, a bar chart, and a verdict with its caveats.',
  },
  {
    title: 'The evidence report',
    short: 'A draft report with method, findings, chart, limitations, sources and a number check.',
    prompt: REPORT_PROMPT,
    expect:
      'It may fetch both series again first, with a Confirm card for each call. Then a report marked “Draft for review and clearance”: summary, hypothesis, data and sources, method, findings, the chart, limitations, what it means for policy, conclusion, sources and the number check.',
  },
  {
    title: 'The fact-check',
    short: 'Each figure in a line from a speech, against the official value.',
    prompt: FACT_CHECK_PROMPT,
    expect:
      'In a new chat it finds and fetches the three series, with a Confirm card for each call (seven in our run). A table of each claim, the UN value and its year, a verdict and a correction, a number check, then the line rewritten.',
  },
  {
    title: 'Is it on track?',
    short: 'One indicator’s 2015 value, then its status by the UNSD method.',
    prompt: STATUS_PROMPT,
    expect:
      'One Confirm card that shows date 2015. Then the 2015 value, the yearly rate of change, the value it projects for 2030, and the status. Ask again for another indicator, changing its name.',
  },
  {
    title: 'The remarks',
    short: 'A footnoted draft for a principal, from the figures above only.',
    prompt: REMARKS_PROMPT,
    expect:
      'No Confirm card: it writes from what is already in the conversation. About 250 words in a neutral register, each figure with its year and a footnote, marked as a draft.',
  },
];

/** Agent Builder › Knowledge: every source here is switched off. */
export const KNOWLEDGE_OFF = ['Cloud files', 'Outlook', 'Teams', 'Fabric', 'Copilot connectors', 'Web search'] as const;

/** How the agent keeps to official numbers: each risk, what stops it, and where you see it. */
export const GUARDS: readonly { risk: string; guard: string; see: string }[] = [
  {
    risk: 'A number from memory, out of date or invented',
    guard: 'Every statistic comes from the UN Data Commons agent. If a figure is not there, the agent says so and stops instead of estimating.',
    see: 'A Confirm card before every call, naming the series, the place and the year it will fetch.',
  },
  {
    risk: 'A number from an unreliable page or file',
    guard: 'Web search, files, mail, Teams and connectors are switched off. The only source the agent can reach is the official MCP server of the UN System Data Commons.',
    see: 'The source line under every table: the agency and the database behind each figure.',
  },
  {
    risk: 'Arithmetic done in its head',
    guard: 'Correlations, medians, growth rates and rankings are computed in Python, with the values exactly as the server returned them.',
    see: 'The code and its output, and charts drawn by that code.',
  },
  {
    risk: 'A figure that loses its year, or a gap filled with a guess',
    guard: 'Every number carries its year, unit and source. Missing is not zero: nothing is estimated unless you ask, and anything filled is labelled.',
    see: 'Years beside each value, and data notes that name what is missing.',
  },
  {
    risk: 'A correlation written up as a cause',
    guard: 'The verdict follows a rule written in the skill: direction and p < 0.05. An association is not a cause unless a cited source says so.',
    see: 'The rule, the caveats and a limitations section in every test and report.',
  },
  {
    risk: 'A wrong number that reaches a principal',
    guard: 'Every brief and report ends with a number check against the tool output, and a fact-check compares any draft with the official values.',
    see: 'A check table, and “Draft for review and clearance” at the top: you clear it before it goes out.',
  },
];

export interface BriefRow {
  sdg: string;
  indicator: string;
  series: string;
  /** The value the server returned. */
  value: number;
  /** As Copilot showed it. */
  shown: string;
  year: number;
  target: string | null;
}

/** Turn 1: the snapshot table of the brief. */
export const BRIEF: readonly BriefRow[] = [
  { sdg: '1.1.1', indicator: 'Population below the international poverty line', series: 'undata/sdg/SI_POV_DAY1', value: 45.5, shown: '45.5%', year: 2022, target: null },
  { sdg: '3.1.1', indicator: 'Maternal mortality ratio, per 100,000 live births', series: 'undata/sdg/SH_STA_MORT.SEX--F', value: 378.79578, shown: '378.80', year: 2023, target: 'Below 70' },
  { sdg: '5.5.1', indicator: 'Seats in parliament held by women', series: 'undata/sdg/SG_GEN_PARL.SEX--F', value: 22.99, shown: '22.99%', year: 2026, target: null },
  { sdg: '7.1.1', indicator: 'Population with access to electricity', series: 'undata/sdg/EG_ACS_ELEC', value: 77, shown: '77%', year: 2024, target: '100%' },
  { sdg: '16.1.1', indicator: 'Victims of intentional homicide, per 100,000', series: 'undata/sdg/VC_IHR_PSRC', value: 4.65, shown: '4.65', year: 2024, target: null },
  { sdg: '17.8.1', indicator: 'Individuals using the Internet', series: 'undata/sdg/IT_USE_ii99', value: 35, shown: '35%', year: 2024, target: null },
];

export interface StatusRow {
  sdg: string;
  indicator: string;
  series: string;
  better: 'higher' | 'lower';
  /** The 2030 target the skill uses, or null where there is none. */
  target: number | null;
  baseline: number;
  latest: number;
  latestYear: number;
  /** Copilot's working, as it showed it. */
  arithmetic: string;
  /** Copilot's status. */
  status: string;
}

/** Turn 5, once per indicator asked about. */
export const STATUS: readonly StatusRow[] = [];

export interface Pair {
  iso3: string;
  name: string;
  /** SDG 3.1.2, % of births attended by skilled health personnel: the latest value. */
  attended: number;
  attendedYear: number;
  /** SDG 3.1.1, maternal deaths per 100,000 live births, 2023. */
  maternalMortality: number;
}

/**
 * Turn 2: the latest value of each series for the 54 UN Member States in
 * Africa, as get_child_observations returned them (parent "africa") on
 * 15 December 2026. Territories such as Mayotte and Réunion are left out.
 */
export const AFRICA_PAIRS: readonly Pair[] = [
  { iso3: 'DZA', name: 'Algeria', attended: 98.8, attendedYear: 2019, maternalMortality: 62.48509 },
  { iso3: 'AGO', name: 'Angola', attended: 49.6, attendedYear: 2016, maternalMortality: 183.20193 },
  { iso3: 'BEN', name: 'Benin', attended: 80.8, attendedYear: 2022, maternalMortality: 518.23295 },
  { iso3: 'BWA', name: 'Botswana', attended: 99.8, attendedYear: 2021, maternalMortality: 155.09855 },
  { iso3: 'BFA', name: 'Burkina Faso', attended: 95.8, attendedYear: 2021, maternalMortality: 241.78671 },
  { iso3: 'BDI', name: 'Burundi', attended: 75.2, attendedYear: 2022, maternalMortality: 391.97468 },
  { iso3: 'CPV', name: 'Cabo Verde', attended: 98.4, attendedYear: 2022, maternalMortality: 40.03827 },
  { iso3: 'CMR', name: 'Cameroon', attended: 69, attendedYear: 2018, maternalMortality: 258.2254 },
  { iso3: 'CAF', name: 'Central African Republic', attended: 40.3, attendedYear: 2019, maternalMortality: 691.74251 },
  { iso3: 'TCD', name: 'Chad', attended: 47.2, attendedYear: 2019, maternalMortality: 747.53985 },
  { iso3: 'COM', name: 'Comoros', attended: 97.2, attendedYear: 2022, maternalMortality: 178.87692 },
  { iso3: 'COG', name: 'Congo', attended: 94.4, attendedYear: 2015, maternalMortality: 241.08875 },
  { iso3: 'CIV', name: 'Côte d’Ivoire', attended: 84.1, attendedYear: 2021, maternalMortality: 358.95028 },
  { iso3: 'COD', name: 'Democratic Republic of the Congo', attended: 85, attendedYear: 2024, maternalMortality: 427.0455 },
  { iso3: 'DJI', name: 'Djibouti', attended: 87.4, attendedYear: 2012, maternalMortality: 161.87568 },
  { iso3: 'EGY', name: 'Egypt', attended: 97.1, attendedYear: 2021, maternalMortality: 16.95241 },
  { iso3: 'GNQ', name: 'Equatorial Guinea', attended: 68.3, attendedYear: 2011, maternalMortality: 173.66294 },
  { iso3: 'ERI', name: 'Eritrea', attended: 34.1, attendedYear: 2010, maternalMortality: 291.35822 },
  { iso3: 'SWZ', name: 'Eswatini', attended: 93.4, attendedYear: 2022, maternalMortality: 117.93016 },
  { iso3: 'ETH', name: 'Ethiopia', attended: 49.8, attendedYear: 2019, maternalMortality: 194.93685 },
  { iso3: 'GAB', name: 'Gabon', attended: 95.2, attendedYear: 2021, maternalMortality: 232.66042 },
  { iso3: 'GMB', name: 'Gambia', attended: 83.8, attendedYear: 2020, maternalMortality: 354.35256 },
  { iso3: 'GHA', name: 'Ghana', attended: 87.6, attendedYear: 2023, maternalMortality: 234.32322 },
  { iso3: 'GIN', name: 'Guinea', attended: 55.3, attendedYear: 2018, maternalMortality: 494.11565 },
  { iso3: 'GNB', name: 'Guinea-Bissau', attended: 53.8, attendedYear: 2019, maternalMortality: 505.36803 },
  { iso3: 'KEN', name: 'Kenya', attended: 89.3, attendedYear: 2022, maternalMortality: 378.79578 },
  { iso3: 'LSO', name: 'Lesotho', attended: 88.8, attendedYear: 2024, maternalMortality: 478.02037 },
  { iso3: 'LBR', name: 'Liberia', attended: 84.4, attendedYear: 2020, maternalMortality: 627.71764 },
  { iso3: 'LBY', name: 'Libya', attended: 99.9, attendedYear: 2013, maternalMortality: 59.49735 },
  { iso3: 'MDG', name: 'Madagascar', attended: 45.8, attendedYear: 2021, maternalMortality: 445.42902 },
  { iso3: 'MWI', name: 'Malawi', attended: 96.3, attendedYear: 2024, maternalMortality: 224.95015 },
  { iso3: 'MLI', name: 'Mali', attended: 65.5, attendedYear: 2024, maternalMortality: 367.33147 },
  { iso3: 'MRT', name: 'Mauritania', attended: 70.4, attendedYear: 2021, maternalMortality: 381.05409 },
  { iso3: 'MUS', name: 'Mauritius', attended: 99.8, attendedYear: 2023, maternalMortality: 65.90151 },
  { iso3: 'MAR', name: 'Morocco', attended: 86.6, attendedYear: 2018, maternalMortality: 69.76916 },
  { iso3: 'MOZ', name: 'Mozambique', attended: 67.5, attendedYear: 2023, maternalMortality: 82.21794 },
  { iso3: 'NAM', name: 'Namibia', attended: 96.3, attendedYear: 2021, maternalMortality: 138.85587 },
  { iso3: 'NER', name: 'Niger', attended: 43.7, attendedYear: 2021, maternalMortality: 350.26833 },
  { iso3: 'NGA', name: 'Nigeria', attended: 45.7, attendedYear: 2024, maternalMortality: 992.82921 },
  { iso3: 'RWA', name: 'Rwanda', attended: 94.2, attendedYear: 2020, maternalMortality: 229.4839 },
  { iso3: 'STP', name: 'Sao Tome and Principe', attended: 96.8, attendedYear: 2019, maternalMortality: 75.36397 },
  { iso3: 'SEN', name: 'Senegal', attended: 93.5, attendedYear: 2023, maternalMortality: 237.44209 },
  { iso3: 'SYC', name: 'Seychelles', attended: 99.8, attendedYear: 2022, maternalMortality: 41.89188 },
  { iso3: 'SLE', name: 'Sierra Leone', attended: 86.9, attendedYear: 2019, maternalMortality: 353.56356 },
  { iso3: 'SOM', name: 'Somalia', attended: 31.9, attendedYear: 2019, maternalMortality: 562.58481 },
  { iso3: 'ZAF', name: 'South Africa', attended: 96.7, attendedYear: 2016, maternalMortality: 117.56654 },
  { iso3: 'SSD', name: 'South Sudan', attended: 39.7, attendedYear: 2020, maternalMortality: 691.82029 },
  { iso3: 'SDN', name: 'Sudan', attended: 77.7, attendedYear: 2014, maternalMortality: 255.7062 },
  { iso3: 'TGO', name: 'Togo', attended: 69.4, attendedYear: 2017, maternalMortality: 348.90306 },
  { iso3: 'TUN', name: 'Tunisia', attended: 98, attendedYear: 2023, maternalMortality: 35.71129 },
  { iso3: 'UGA', name: 'Uganda', attended: 88.4, attendedYear: 2022, maternalMortality: 170.31048 },
  { iso3: 'TZA', name: 'United Republic of Tanzania', attended: 85, attendedYear: 2022, maternalMortality: 275.84379 },
  { iso3: 'ZMB', name: 'Zambia', attended: 93.9, attendedYear: 2024, maternalMortality: 85.45037 },
  { iso3: 'ZWE', name: 'Zimbabwe', attended: 84.6, attendedYear: 2024, maternalMortality: 357.61498 },
];

/** Turn 2: the test, as Copilot reported it. */
export const HYPOTHESIS = {
  region: 'Africa',
  hypothesis: 'Maternal mortality is lower in African countries where more births are attended by skilled health personnel.',
  nullHypothesis: 'No association between the two across African countries.',
  driver: { sdg: '3.1.2', indicator: 'Births attended by skilled health personnel', series: 'undata/sdg/SH_STA_BRTC', unit: '%', years: '2010–2024' },
  outcome: { sdg: '3.1.1', indicator: 'Maternal mortality ratio', series: 'undata/sdg/SH_STA_MORT.SEX--F', unit: 'per 100,000 live births', years: '2023' },
  n: 54,
  rho: -0.7291,
  rhoP: '4.07 × 10⁻¹⁰',
  r: -0.6545,
  rP: '7.96 × 10⁻⁸',
  /** Median maternal mortality where skilled birth attendance is in the top third. */
  topThird: 101.51,
  bottomThird: 374.19,
  ratio: 3.69,
  verdict: 'Supported',
  strength: 'Strong',
  /** Copilot's four limitations, in its words, shortened. */
  caveats: [
    'Correlation is not causation: the test does not show that more skilled birth attendance on its own reduces maternal mortality.',
    'Different observation years: maternal mortality is for 2023, skilled birth attendance for 2010 to 2024.',
    'Possible confounders: income, conflict, health infrastructure, emergency obstetric care and health spending may drive both.',
    'Country-level analysis: it describes national figures, not individual women’s outcomes.',
  ],
} as const;

/** Turn 3: the evidence report, as Copilot structured it. */
export const REPORT = {
  sections: [
    'Title, marked “Draft for review and clearance”, with date, coverage and source',
    'Executive summary',
    'Research question, hypothesis and null',
    'Data and sources: series, years, countries, custodians',
    'Methodology',
    'Statistical findings',
    'Chart of the two thirds',
    'Limitations',
    'Implications for policy',
    'Conclusion',
    'Sources',
    'Number check',
  ],
} as const;

export interface FactCheckRow {
  claim: string;
  /** The UN value as Copilot showed it, and its year. */
  value: string;
  year: number;
  series: string;
  verdict: 'Correct' | 'Partly correct' | 'Incorrect' | 'Cannot be checked with UN data';
  wording: string;
}

/** Turn 4: the line from the speech, checked against the official figures, as Copilot returned it. */
export const FACT_CHECK = {
  claim: FACT_CHECK_CLAIM,
  rows: [
    {
      claim: 'Kenya has already met the SDG target for maternal mortality',
      value: '378.80 per 100,000 live births',
      year: 2023,
      series: 'undata/sdg/SH_STA_MORT.SEX--F',
      verdict: 'Incorrect',
      wording: 'Kenya remains above the global SDG benchmark of fewer than 70 deaths per 100,000 live births.',
    },
    {
      claim: 'nine in ten Kenyans now have electricity',
      value: '77%',
      year: 2024,
      series: 'undata/sdg/EG_ACS_ELEC',
      verdict: 'Incorrect',
      wording: 'Approximately three in four Kenyans have access to electricity.',
    },
    {
      claim: 'about a third use the Internet',
      value: '35%',
      year: 2024,
      series: 'undata/sdg/IT_USE_ii99',
      verdict: 'Correct',
      wording: 'Approximately one-third of individuals in Kenya use the Internet.',
    },
  ] satisfies FactCheckRow[],
} as const;

export const RUN = {
  lead: 'Kenya and the 54 African Member States, run in the UN Secretariat tenant with the agent built as above. Every figure below is what Copilot returned, checked against the UN Data Commons the same day.',
  statusLead: 'One indicator per question, each with its 2015 value fetched for the purpose.',
  source:
    'Source: UN Statistics Division, Global SDG Indicators Database, via the UN System Data Commons (data.un.org), retrieved 15 December 2026.',
  notes: [
    {
      title: 'It computed on every country, not on a sample',
      body: 'Asked to pass back 54 rows, the UN Data Commons agent printed three and wrote “all 54”. So the skill has it fetch both series and run the statistics in its own Python, and pass back only the results. They match a separate calculation to four decimals.',
    },
    {
      title: 'It drew the chart in Python',
      body: 'A chart written as HTML shows up in Copilot as a page of code. Drawn with Python, it appears as a chart you can open. The skill says so.',
    },
    {
      title: 'It kept the years apart',
      body: 'The latest values run from 2022 to 2026 in the brief and from 2010 to 2024 across countries in the test, and both said so instead of treating them as one year.',
    },
    {
      title: 'It would not call it a cause',
      body: 'The verdict was “supported”, with the caveat that an association across countries is not a cause, and the report listed what else moves with both indicators.',
    },
    {
      title: 'Asked in its own words, it lost the year',
      body: '“Is Kenya on track? Give me the status of each since 2015” called the server again and again with no date, got the latest values back each time, and ended with an empty reply.',
    },
    {
      title: 'Asked with the date written out, it kept it',
      body: 'The prompt that names date "2015" produced a Confirm card showing date 2015, and the server returned 37.7% for Kenya’s poverty rate in 2015.',
    },
  ],
} as const;
