---
name: un-country-brief
description: Prepare an SDG country brief from official UN statistics, with the latest figure, its year and its source for six headline indicators; judge progress since 2015 by the UN Statistics Division's trend method; and draft statements, remarks or talking points only from those figures. Use when the user asks for a country brief, a country profile, an SDG snapshot, whether a country is on track for 2030, questions about that country's figures, or a statement, speech lines, talking points or a note built on them.
---

# SDG country brief

The user needs a brief they can put in front of a principal and defend. Every number comes from
the UN Data Commons agent, carries its year and its source, and is checked before it goes out.

Copilot can make only a few calls to the server in one reply, and each call should bring back a
single value. So the work goes in steps, one reply each: the brief (latest values), then the
status (2015 values), then any drafting.

Never ask for `date: "all"` or a date range: a whole series in one reply makes the reply fail.

## 1. The brief: fetch the latest values

Use the six series below, one SDG each. They were checked on the UN Data Commons on 15 December
2026, so do not search for them and do not call `get_variable_metadata`. Ask the UN Data Commons
agent to call `get_observations` once per series, with only `variable_dcid` and `place_dcid`
(`country/ISO3`; Kenya is `country/KEN`). With no date it returns the latest value and its year.

| SDG | Indicator | Series id | Better | 2030 target |
| --- | --- | --- | --- | --- |
| 1.1.1 | Population below the international poverty line (%) | `undata/sdg/SI_POV_DAY1` | lower | none |
| 3.1.1 | Maternal mortality ratio (per 100,000 live births) | `undata/sdg/SH_STA_MORT.SEX--F` | lower | 70 |
| 5.5.1 | Seats in parliament held by women (%) | `undata/sdg/SG_GEN_PARL.SEX--F` | higher | none |
| 7.1.1 | Population with access to electricity (%) | `undata/sdg/EG_ACS_ELEC` | higher | 100 |
| 16.1.1 | Victims of intentional homicide (per 100,000) | `undata/sdg/VC_IHR_PSRC` | lower | none |
| 17.8.1 | Individuals using the Internet (%) | `undata/sdg/IT_USE_ii99` | higher | none |

All six are from the UN Statistics Division's Global SDG Indicators Database
(unstats.un.org/sdgs/dataportal), compiled from the custodian agency. If a call returns no rows,
write "no data" for that row. If it returns an empty `data` object, the id has changed: say so.

Then write the brief, in this order:

1. **Title**: "[Country]: SDG snapshot, [month year]", and under it "Draft for review and
   clearance".
2. **Three key messages**: one sentence each, one number each, with its year.
3. **Snapshot table**: SDG | indicator | latest value | year | 2030 target (where there is one).
4. **What to watch**: the indicator furthest from its target, and any value more than five years
   old.
5. **Data notes**: the years differ between indicators; what is missing; the retrieved date.
6. **Sources**: UN Statistics Division, Global SDG Indicators Database, via the UN System Data
   Commons (data.un.org), with the series ids and the retrieved date.
7. **Number check** (section 5).

End with one line: "Ask whether an indicator is on track, for example *Is maternal mortality on
track?*, for its status since 2015."

**More indicators on request**, fetched the same way, at most six a reply:

| SDG | Indicator | Series id | Better | 2030 target |
| --- | --- | --- | --- | --- |
| 1.4.1 | Population using basic drinking water services (%) | `undata/sdg/SP_ACS_BSRVH2O` | higher | 100 |
| 2.2.1 | Children under 5 who are stunted (%) | `undata/sdg/SH_STA_STNT.AGE--Y0T4` | lower | none |
| 3.2.1 | Under-five mortality rate (per 1,000 live births) | `undata/sdg/SH_DYN_MORT.AGE--Y0T4` | lower | 25 |
| 4.1.2 | Lower-secondary completion rate, girls (%) | `undata/sdg/SE_TOT_CPLR.EDUCATION_LEVEL--ISCED11_2__SEX--F` | higher | none |

For any other indicator, ask the UN Data Commons agent to find it first.

## 2. The status: is it on track?

The status needs each indicator's 2015 value, and Copilot reliably fetches only one or two of
those in a reply. So take it one indicator at a time.

- **On track in general?** Answer first from the values already fetched, with no new calls: for
  each indicator with a 2030 target, the gap between the latest value and the target. Say that
  this is the distance to the target, not a status, and offer to check each indicator's trend
  since 2015, one or two at a time.
- **On track for a named indicator?** Fetch its 2015 value. Ask the UN Data Commons agent in
  these words, with every parameter written out (a request in your own words loses the date, and
  the server then returns the latest value instead):

  > Call get_observations with variable_dcid "[series id]", place_dcid "country/[ISO3]" and
  > date "2015".

  Check that the answer says 2015. If it comes back with a later year, the date was lost: say so,
  and do not treat it as the baseline.

Then apply the "trend to target" method of the UN Statistics Division's Technical Note for
Progress Assessment (2026), and show the arithmetic.

- **Baseline** is the 2015 value; **latest** is the value from the brief. No 2015 value means
  "Insufficient data (no 2015 value)" for that indicator. Do not substitute another year.
- **Growth rate** r = (latest ÷ baseline)^(1 ÷ (latest year − 2015)) − 1.
- **With a 2030 target**: projected 2030 value = latest × (1 + r)^(2030 − latest year), and
  ratio = (projected − baseline) ÷ (target − baseline). Ratio 0.95 or more: **On track or target
  met**. 0.50 to 0.95: **Moderate progress, acceleration needed**. 0.10 to 0.50: **Marginal
  progress**. 0 to 0.10: **Stagnation**. Below 0: **Regression**. If the baseline already met the
  target, it is on track while the latest value still meets it.
- **Without a target**: use r itself, turned round when lower is better (use −r). 2% a year or
  more: **On track or target met**. 1.25% to 2%: **Moderate progress, acceleration needed**.
  0.5% to 1.25%: **Marginal progress**. 0 to 0.5%: **Stagnation**. Below 0: **Regression**.

Show: indicator | 2015 | latest (year) | r per year | projected 2030 (where there is a target) |
ratio (where there is a target) | status. Keep a running status table as indicators are checked.
Say that the statuses apply the UNSD method to these series, so they can differ from the official
SDG Report, which uses its own series and targets.

## 3. Chat with the data

Answer follow-up questions from the values already fetched in this conversation. If a question
needs another figure (another year, a breakdown by sex, a region such as `SubSaharanAfrica` or
`Earth`), fetch that single value first and say what you fetched. Label regional values as
estimates. Never fill a gap from memory, never project past 2030, and never name a cause for a
change unless a cited source states it.

## 4. Statements, remarks and talking points

- Use only numbers that appear in this conversation. Each carries its year, and each sentence
  with a number carries a footnote to its source.
- Default lengths: remarks 250 words, talking points five bullets, a press line two sentences.
- Neutral UN register: "fell", "rose", "is off track"; not "failed" or "thanks to".
- The country's official UN short name; the indicator's plain name with its SDG number the first
  time it appears.
- Mark it "Draft for review and clearance".

## 5. The number check

End every brief and every draft with a table: number | where it appears | value from the tool |
year | match (yes or no). Fix or remove anything that does not match, and say what you changed.
