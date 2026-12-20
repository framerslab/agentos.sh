---
title: "Digital twin playtesting for game changes"
date: "2026-12-08"
updated: "2026-12-20"
featured: false
excerpt: "We simulated a week of Drug Wars. Now we want to know if showing the interest on a loan would help explain a jump in debt. Here’s the paired test we’d run."
author: "AgentOS Team"
category: "Tutorial"
audience: "engineer"
image: "/img/blog/og/digital-twin-playtesting.png"
heroBrand: "Paracosm"
keywords: "digital twin playtesting, Paracosm, game balance, simulated players"
---

Our simulated guest in *Drug Wars: 1984* had a bad morning. The debt jumped, and the score we used to track whether the guest wanted to come back took its biggest drop of the week.

Would it help to put the loan balance and the overnight interest on the morning report? We didn’t test that change in the original study. Here’s how we’d set up the comparison in Paracosm.

A twin is one simulated player with a temperament described by the six HEXACO traits, goals and reasons to leave. It plays through the scenario you write and records why it made each choice. The scenario supplies everything it knows about the game. The twin never sees your screens.

## What digital twin playtesting gives a game team

A twin can run through a week of return visits in minutes and leave a log of every choice and the reason behind it. It can't press a key, encounter a broken screen or discover a price rule you left out of the scenario. Use the simulation log to decide what to check first in a browser playtest or with real players.

Paracosm adds a few things around the model call so you can compare runs and inspect what happened.

- **A typed world.** The game becomes a scenario with named metrics (intent to come back, fun, frustration, cash, debt), departments and effects. Every run reads the same compiled scenario.
- **A seed.** The seed fixes the simulated population, the dice and the starting values in the kernel. The model's wording still varies between runs with the same seed.
- **A record of the run.** Each run returns one `RunArtifact` with turn-by-turn metrics, every decision and its reasons, the cost, and the subject and change used in that run.

## From a player persona to a twin

Start with a persona based on what real players write in reviews, forum threads and store pages. In Paracosm, the **actor** makes that player's choices each turn. The **subject** is a record of the same player that the departments, actor and event director read in their prompts.

| Persona field | Where it goes | Field in Paracosm |
|---|---|---|
| Name and one-line type of player | Actor | `name`, `archetype` |
| Temperament | Actor and subject | `hexaco` on the actor, `personality` on the subject, each trait from 0 to 1 |
| Goals and reasons to leave | Actor | `instructions` |
| Device, session length, history with the genre | Subject | `profile` |
| Habits and limits ("plays in short breaks") | Subject | `conditions` |
| The change you want to test | Intervention | `name`, `description`, `mechanism`, `targetBehaviors` |

The intervention is the change you want to test, like a shorter tour, a clearer debt line or a cheaper first upgrade. Each arm is one run. The control arm uses the original setup, so leave the intervention out of that call.

<div id="two-arms-on-one-seed-the-calls" class="scroll-mt-24"></div>

## How to run the same week twice

The `paracosm/digital-twin` entry point exports `WorldModel` under the name `DigitalTwin`. Call `intervene()` to run with the change. For the control, call `simulate()` with the same subject, actor and seed, leaving out the intervention.

The code expects your own `player-week.scenario.json` file. The [Drug Wars playtest](/blog/paracosm-playtesting-ai-digital-twins/) describes how we wrote ours and which part of the setup sits outside the public package.

```typescript
import { readFile } from 'node:fs/promises';
import { DigitalTwin } from 'paracosm/digital-twin';
import { SubjectConfigSchema, InterventionConfigSchema } from 'paracosm/schema';

const scenarioJson = JSON.parse(await readFile('./player-week.scenario.json', 'utf8'));
const twin = await DigitalTwin.fromJson(scenarioJson);

// The player who makes the choices.
const actor = {
  name: 'Dana Okafor',
  archetype: 'First-time guest with twenty minutes at lunch',
  unit: 'first-time-guest',
  hexaco: {
    honestyHumility: 0.60, emotionality: 0.35, extraversion: 0.40,
    agreeableness: 0.50, conscientiousness: 0.85, openness: 0.55,
  },
  instructions: 'You followed a link at lunch and have twenty minutes. Decide each visit whether to keep playing and whether to come back tomorrow.',
};

// The same person as a record the departments and the event director read.
const subject = SubjectConfigSchema.parse({
  id: 'persona-first-time-guest',
  name: 'Dana Okafor',
  profile: { device: 'laptop', sessionMinutes: 20, playedTheOriginal: true },
  personality: actor.hexaco,
  conditions: ['plays at lunch', 'leaves when the rules feel hidden'],
});

// The change to the game.
const intervention = InterventionConfigSchema.parse({
  id: 'debt-in-morning-report',
  name: 'Debt line in the morning report',
  description: 'The morning report states the loan balance and the interest added overnight.',
  category: 'game change',
  mechanism: 'Show the opening balance and the overnight interest as separate amounts.',
  targetBehaviors: ['reading the morning report'],
});

const options = { actor, maxTurns: 6, seed: 42, provider: 'anthropic' as const, costPreset: 'economy' as const };
const treated = await twin.intervene({ subject, intervention, ...options });
// The control arm: the same subject, actor and seed, with no intervention.
const control = await twin.simulate({ subject, ...options });

for (const [metric, value] of Object.entries(treated.finalState?.metrics ?? {})) {
  console.log(metric, value, control.finalState?.metrics[metric]);
}
```

The debt line in this listing is a proposed follow-up. We haven't run this pair.

### What each arm reads

The departments get the subject and intervention in their system text. The actor gets both in each decision request, and the event director gets both in each prompt. The actor's system text, its opening message and the first promotions are the same in both runs because those parts of the opening use neither input.

Look in `scenarioExtensions.paracosmInternal.twinContext` for the subject and intervention saved with the run.

We’ve left the hoped-for result out of the intervention. Telling a simulated player that the change should make them pay sooner can give you exactly the answer you wanted. For the closest comparison, change only the report the player sees.

### What the seed fixes and what it does not

The seed fixes the initial population and the engine’s random draws. The model still writes fresh reports and chooses actions. Repeat both versions at each seed. Check how much the results vary when you repeat an unchanged version, then compare that variation with the gap between versions.

### Over HTTP

Send `POST /api/quickstart/simulate-intervention` to a `paracosm dashboard` server to run with the change and get its `RunArtifact`. The request takes the player as `leader` and leaves out the subject's `personality` and `conditions` and the intervention's `category`, `mechanism` and `targetBehaviors`. Use TypeScript to pass all the fields in the listing and run the control. The [HTTP API reference](https://github.com/framerslab/paracosm/blob/master/docs/HTTP_API.md#post-apiquickstartsimulate-intervention) gives the request body.

## What the Drug Wars: 1984 study found

On 17 November 2026 we ran five player profiles through a simulated week of [Drug Wars: 1984](https://wilds.ai/@wildsai/drug-wars-1984). The [playtest report](/blog/paracosm-playtesting-ai-digital-twins/) includes their decisions and a separate test in which a model played the game in a browser.

We called `WorldModel.simulate` once per profile, with the player as the actor. Each profile gave us one record of the choices its twin made. We'd need the paired calls above to compare those choices with a run that includes a change.

| The run, 17 November 2026 | |
|---|---|
| Engine | Paracosm 0.9.1132, `WorldModel.simulate` |
| Twins | 5, one for each kind of player |
| Length | 6 visits each, seed 42, 100 simulated city residents |
| Decisions | 30, of which 28 took the safe option |
| API calls | 552, with zero API errors |
| Run time | 40 minutes, one twin after another |
| Spend | $7.57 for the five twins |

Intent to come back starts at 60 on a scale of 0 to 100.

| Kind of player | Intent at end | Fun at end | Frustration at end | Engine's label |
|---|---|---|---|---|
| First-time guest | 55.3 | 61.8 | 21.6 | lukewarm |
| Dope Wars veteran | 52.4 | 35.1 | 20.5 | lukewarm |
| Sim and tycoon optimizer | 63.9 | 44.2 | 17.0 | hooked |
| Run-game player | 51.9 | 42.7 | 18.3 | lukewarm |
| Casual phone sim player | 52.6 | 45.6 | 14.5 | lukewarm |

Four of the five twins finished the week with a lower score for intent to come back. The optimizer's score went up. The guest and casual twins had their biggest drops on the visit when the debt jumped. Debt was also where two simulated browser players said they'd leave.

## What the twins could not show

These are the limits we saw in the Drug Wars study. Check for them in your own setup before you draw conclusions from the scores.

- **All five twins finished the week.** Each browser persona named a point where it would have left. A falling score in the simulation still gave us another turn to inspect.
- **Twin debts did not follow the game's interest.** At 12% a day, six game days would take $50,000 to about $98,700. The twins' debts ended between $54,453 and $63,118, because the game day reached only 1.00 to 1.36. The game day is a metric the scenario moves, and every effect size comes from a table you write, which the engine scales.
- **The five twins were alike.** All scored 0.85 or 0.90 on conscientiousness, and 28 of 30 decisions took the safe option. The impatient and anxious players from the browser groups had no twin.
- **The event director invents.** It offered part payments on a debt the game takes only in full, and it named people the game facts never named.
- **One seed, one run.** Each profile ran once, so the study cannot say how much a score moves between runs.
- **The scenario omitted an achievement.** A browser player collected $50,000 and cleared the debt. None of the simulated players had that option.

## Run your own digital twin playtest

1. Install the package with `npm install paracosm`. It needs Node.js 22 or newer and an OpenAI or Anthropic API key.
2. Write the game as a scenario with the player as the actor and one visit per turn. Pick the metrics you care about, such as intent to come back, fun and frustration. Use the player's own inner voices as departments (money, risk and patience, for example) so nobody in the simulation can change the game.
3. Write a seed document with the game's facts, including its prices, its interest and its known broken screens. A twin cannot find what this document leaves out.
4. Build personas from what real players write, and spread their traits. Give at least one twin low conscientiousness and one high emotionality.
5. Run both arms for each persona on three or more seeds, and compare each metric between the arms seed by seed.
6. Take the largest gap that holds across seeds to a browser playtest or to real players. That is the test that answers it.

The [Paracosm source is on GitHub](https://github.com/framerslab/paracosm), the [digital twin API page](https://paracosm.agentos.sh/digital-twin) describes the API, and the [demo](https://paracosm.agentos.sh/sim?tab=quickstart&make=twin) runs a twin in the browser. For the browser half of testing, read [how wilds.ai runs AI playtests with personas in real browsers](https://wilds.ai/blog/ai-playtesting).

## Related posts

- [Tool reuse in three Paracosm AI simulations](/blog/llm-multi-agent-simulation-three-runs/)
- [Playtesting Drug Wars with five AI player profiles](/blog/paracosm-playtesting-ai-digital-twins/)
- [How wilds.ai tests games with browser personas](https://wilds.ai/blog/ai-playtesting)
- [Paracosm launch post](/blog/paracosm-launch/)

In a browser playtest, ask the player what changed their loan balance before they make their first trade of the day.
