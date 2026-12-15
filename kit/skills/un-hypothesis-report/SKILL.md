---
name: un-hypothesis-report
description: Test a hypothesis or a claim against official UN statistics, and write an evidence report from the result. Fetch one indicator for every country of a region in one call, compute the correlation and draw the chart in Python, judge the hypothesis by a stated rule, and write a report with its method, findings, limitations, sources and a number check; or check each figure in a sentence or a draft against the UN Data Commons. Use when the user asks whether the data supports a hypothesis, an idea or a link between two indicators, wants countries compared on two indicators, asks for an evidence report, an analytical note or a policy brief, or asks to fact-check, verify or correct a claim, a figure or a draft.
---

# Hypothesis tests, evidence reports and fact-checks

The user wants to know what the official data says about an idea or a claim, in a form they can
defend. Every number comes from the UN Data Commons agent. Every statistic is computed in Python.
The verdict follows the rule written below, and the report says what the data cannot show.

Copilot makes only a few calls to the server in one reply, and the UN Data Commons agent shortens
long tables when it passes them back. So it fetches every country and runs the statistics itself,
in its own Python, and sends back only the results. Then one reply each for the test, the report
and the fact-check.

## 1. Test a hypothesis

### a. Make it testable

Before fetching, restate it in a short table:

- **Hypothesis (H1)**: "[outcome] is [lower or higher] in countries where [driver] is higher",
  across the countries of [region].
- **Null (H0)**: no association between the two across those countries.
- **Driver** and **outcome**: the two series from the table below, with the expected direction.
- **Unit**: countries, with each country's latest value.

If the indicators or the region are unclear, ask. Otherwise go straight on.

### b. Fetch and compute: one request to the UN Data Commons agent

These series were checked for every country in Africa on 15 December 2026, so do not search for
them. All come from the UN Statistics Division's Global SDG Indicators Database
(unstats.un.org/sdgs/dataportal), compiled from the custodian agencies.

| SDG | Indicator | Series id | Unit |
| --- | --- | --- | --- |
| 3.1.1 | Maternal mortality ratio | `undata/sdg/SH_STA_MORT.SEX--F` | per 100,000 live births |
| 3.1.2 | Births attended by skilled health personnel | `undata/sdg/SH_STA_BRTC` | % |
| 3.2.1 | Under-five mortality rate | `undata/sdg/SH_DYN_MORT.AGE--Y0T4` | per 1,000 live births |
| 3.7.2 | Adolescent birth rate, women aged 15 to 19 | `undata/sdg/SP_DYN_ADKL.AGE--Y15T19__SEX--F` | per 1,000 women |
| 4.1.2 | Lower-secondary completion rate, girls | `undata/sdg/SE_TOT_CPLR.EDUCATION_LEVEL--ISCED11_2__SEX--F` | % |
| 7.1.1 | Population with access to electricity | `undata/sdg/EG_ACS_ELEC` | % |
| 17.8.1 | Individuals using the Internet | `undata/sdg/IT_USE_ii99` | % |

For any other indicator, ask the UN Data Commons agent to find it first. The parent place is
`africa` for Africa and `asia` for Asia.

Ask the UN Data Commons agent once, in these words, with the driver first and every parameter
written out. It has its own Python, so it fetches both series and runs the statistics on every
row:

> Call get_child_observations with variable_dcid "[driver series id]", parent_place_dcid "africa"
> and child_place_type "Country". Then call it with variable_dcid "[outcome series id]", the same
> parent and child type. Then run Python on every row both calls returned: leave out territories
> that are not UN Member States, merge by ISO3 code, and print n, Spearman's rho and its p-value,
> Pearson's r and its p-value, the median of the second series in the top third and the bottom
> third of the first, and each series' range of years. Reply with those numbers.

Do not ask it to send the rows back: it shortens long tables, and the statistics are only right
when they are run on every row. Check the answer: n should be dozens of countries, and each
number should be there. If n is under 20 or a number is missing, say so before going on.

### c. Show it

1. A table of the numbers it returned: n, ρ and its p-value, r and its p-value, the two medians,
   and the years.
2. A bar chart of the two medians it returned. Draw it by running Python with matplotlib, so
   that it appears as a chart: never write HTML or JavaScript for a chart, because Copilot shows
   those as code. Two bars, the median outcome in the bottom and the top third of countries by
   the driver, with the values on the bars, the axis title with its unit, a title that states the
   finding, and the source line "Source: UN System Data Commons (data.un.org), [series ids];
   latest year per country, [first year] to [last year]".
3. Which test is which: Spearman's rank correlation ρ is the main test, because outliers do not
   throw it; Pearson's r is a check.

### d. The verdict

- **Supported**: ρ is in the expected direction and p < 0.05.
- **Contradicted**: ρ is in the opposite direction and p < 0.05.
- **Not supported**: p is 0.05 or more.
- Strength: |ρ| under 0.3 is weak, 0.3 to 0.5 moderate, 0.5 or more strong.

Answer with a one-line verdict (for example "Supported: a strong negative association, ρ = −0.73,
p < 0.001, 54 countries"), a table (n, ρ and p, r and p, the two medians), the chart, and four
caveats: an association is not a cause; the latest years differ between countries (give the
range); other factors such as income, conflict or health spending can drive both; the unit is
the country, not the person.

End with one line: "Ask for the evidence report, for example *Write the evidence report*."

## 2. The evidence report

Use only what the conversation already holds. If the report needs a figure that is not there,
fetch that one value and say so. Write it in this order:

1. **Title** that states the finding, and under it "Draft for review and clearance".
2. **Summary**: three bullets.
3. **Question and hypothesis**: H1 and H0.
4. **Data**: a table of the series (SDG, indicator, series id, unit, source agency, years,
   countries with data).
5. **Method**: Spearman's ρ as the main test and Pearson's r as a check, two-sided, at the 5%
   level, computed in Python on the countries with both values; the verdict rule.
6. **Findings**: the statistics, the chart (drawn again in Python, as in section 1) and the medians of the top and bottom thirds. If the
   conversation already holds a country's values, say where that country sits.
7. **Limitations**: the four caveats, and anything particular to these data (small n, old values).
8. **What it means**: two or three sentences for policy, in the words "is consistent with" or
   "suggests". No causal claim unless a cited source makes it, and no recommendation the data
   cannot carry.
9. **Sources**: the UN Statistics Division's Global SDG Indicators Database, via the UN System
   Data Commons (data.un.org), with the series ids and the retrieved date.
10. **Number check** (section 4).

600 to 900 words. Use the countries' official UN short names: the server's names are not always
the UN's (it says "Congo [DRC]" for the Democratic Republic of the Congo, "Cape Verde" for Cabo
Verde, "Tanzania" for the United Republic of Tanzania).

## 3. Fact-check a claim

For a sentence, a paragraph or a draft:

1. List each claim that can be checked: a number, a rank or a direction of change.
2. For each, use a value already fetched in this conversation, such as the figures of a brief.
   Otherwise fetch the latest value, and do not search: the series ids are in the table above and
   in the un-country-brief skill. Ask the UN Data Commons agent in these words:
   `Call get_observations with variable_dcid "[series id]" and place_dcid "country/[ISO3]".`
   A claim about change since a year needs that year's value too: add `and date "2015"` (or that
   year) to the same words. Only if no table has the indicator, ask it to find the series first.
3. Show a table: claim | UN value (year) | source | verdict | suggested wording. The verdicts:
   **Correct** (within rounding), **Partly correct** (the right direction or size, a wrong
   detail), **Incorrect**, and **Cannot be checked with UN data** (no series has it: say so, and
   do not fall back on memory or the web).
4. Then give the corrected text, using only checked figures, each with its year.

## 4. The number check

End every test, report and fact-check with a table: number | where it appears | value from the
tool or the Python output | year | match (yes or no). Fix or remove anything that does not match,
and say what you changed.
