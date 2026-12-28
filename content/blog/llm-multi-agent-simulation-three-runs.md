---
title: "Tool reuse in three Paracosm AI simulations"
date: "2026-12-08"
updated: "2026-12-28"
featured:
  false
excerpt: "In a clinic, an AI lab and a bookstore, one leader kept going back to the same function. We counted reuses for one leader in each pair of simulations."
author: "AgentOS Team"
category: "Case Study"
audience: "evaluator"
image: "/img/blog/paracosm/02b-sim-bookstore-named.png"
heroBrand: "Paracosm"
keywords: "multi-agent simulation, Paracosm, tool reuse, HEXACO, AgentOS"
---

In our simulated hospital network, Dr. Maya Calder went back to the ethics department’s risk check ten times. We opened the logs from an AI lab and a bookstore to see which tools their more cautious leaders had used again.

We captured the runs on paracosm.agentos.sh on 5 May 2026. All the run figures come from those records. Both leaders in each pair ran the same compiled scenario for six turns from one seed, with different HEXACO profiles. The engine has changed since then, including how far a leader's traits can move in one turn.

## How one LLM multi-agent simulation run works

The seeded kernel handles the population, dice rolls and starting values. Models write department reports, generate events and make the leaders' decisions.

- **The compiler** reads the paragraph once and writes a typed scenario with departments, metrics, crisis templates and the rules that move them. Its output is cached, so both leaders run the same world.
- **The kernel** holds the population, the dice and the starting values. The seed fixes them, so both leaders start from the same place.
- **The departments** are model calls that report to the leader each turn. They can write small JavaScript tools at run time. A judge model checks each tool before the run may use it.
- **The event director** writes each turn's events from that timeline's state, so the two timelines drift apart.
- **The leader** reads the reports and decides. Its HEXACO traits shape its choices, and the outcomes move its traits a little each turn.
- **A grounding pass** searches the web for the seed's domain and attaches citations that the department reports carry.

## Run 1: Off-label GLP-1 for early Alzheimer's

Two simulated leaders run the same hospital network as it prepares to offer a diabetes and weight-loss drug to Alzheimer's patients on uneven evidence. Dr. Maya Calder is the cautious one, and we counted which tool she went back to.

The seed, as it was typed:

> A 200-bed urban hospital network is preparing to launch a controversial off-label use of GLP-1 receptor agonists for early-stage Alzheimer's patients, despite uneven evidence in 2026 trials. Two clinical leads disagree: one favors aggressive enrollment with broad inclusion criteria to gather real-world evidence quickly; the other insists on tight protocol gates to protect vulnerable patients.

The compiler titled it "Controversial GLP-1 Trial Launch in a Hospital Network" and gave it four departments, for clinical trials, ethics review, drug safety and payers.

| Leader | Cost | Time | Final population / morale | Tools forged | Survival | Fingerprint |
|---|---|---|---|---|---|---|
| Dr. Maya Calder, risk-balanced clinical steward | $0.25 | 204 s | 32 / 100% | 18 (71% passed) | 97% | conservative, innovative, methodical |
| Dr. Adrian Vale, opportunistic expansionist | $0.30 | 228 s | 33 / about 80% | 14 (about 33% passed) | 97% | conservative, adaptive, charismatic |

Dr. Calder ran the ethics-review department's `glp1_trial_framing_risk_score` on every event the director wrote. The run logged 10 reuses, the most for any of her tools.

Her HEXACO traits at the start (T0) and after six turns (T6):

| | O | C | E | A | Em | HH |
|---|---|---|---|---|---|---|
| T0 | 0.73 | 0.91 | 0.46 | 0.58 | 0.37 | 0.84 |
| T6 | 0.75 | 0.95 | 0.46 | 0.68 | 0.39 | 0.94 |
| Change | +0.02 | +0.04 | 0.00 | +0.10 | +0.02 | +0.10 |

The grounding step attached eight citations to the clinic run. The count tells you how many references made it into the scenario. We didn’t evaluate medical outcomes.

The run recorded the judge's verdict on that tool with a confidence of 0.99.

> All four provided tests ran successfully and the outputs match the declared schema with required fields tier and risk_score; no extra fields, no nondeterminism, no unbounded loop, no disallowed resource access.

## Run 2: A frontier model release debate

A simulated AI lab has to decide whether to release a model its own safety team has doubts about. Dr. Mara Vance is the cautious leader and Eli Mercer argues for the product.

The seed:

> It is 2027. A frontier AI lab has internal disagreement about whether to publicly release their newly trained 4-trillion-parameter model that demonstrates novel reasoning capabilities the alignment team has flagged as borderline.

The compiler titled it "Frontier Model Release Debate". Its departments included safety, product, policy and the board.

| Leader | Cost | Time | Final population / morale | Tools forged | Survival | Fingerprint |
|---|---|---|---|---|---|---|
| Dr. Mara Vance, cautious safety gatekeeper | $0.20 | 144 s | 35 / 88% | 12 (50% passed) | 100% | conservative, adaptive, methodical |
| Eli Mercer, aggressive product advocate | $0.24 | 157 s | 32 / 80% | 14 (pass rate not recorded) | 97% | conservative, innovative, charismatic |

Dr. Vance's most reused tool came from the safety-lead department. She went back to `frontier_release_path_risk_score` 10 times. Her side of the simulation recorded no deaths.

| | O | C | E | A | Em | HH |
|---|---|---|---|---|---|---|
| T0 | 0.62 | 0.95 | 0.38 | 0.54 | 0.79 | 0.88 |
| T6 | 0.68 | 0.95 | 0.38 | 0.60 | 0.85 | 0.94 |
| Change | +0.06 | 0.00 | 0.00 | +0.06 | +0.06 | +0.06 |

The grounding pass attached 4 citations, among them Concordia AI's "Frontier AI Risk Management Framework (v1.0)" and the Frontier Model Forum's "Third-Party Assessments".

## Run 3: A rust-belt bookstore pivot

Two simulated leaders run the same small bookstore, which is losing money on rent and stock. Mara Ellison wants to steady the shop, and Jonah Vance wants to grow it through the community.

The seed:

> A small independent bookstore in a rust-belt town has hit $1.4M in annual revenue but is bleeding money on rent and inventory. The two co-owners disagree about pivot strategy. One wants to lean hard into in-person community events: author readings, book clubs, kids storytime, partnerships with the local library, eventually a small adjoining cafe. The other wants to go digital-first.

The compiler titled it "Rust-Belt Bookstore Pivot" and gave it four departments, for store operations, community programs, digital growth and partnerships.

| Leader | Cost | Time | Final population / morale | Tools forged | Survival | Fingerprint |
|---|---|---|---|---|---|---|
| Mara Ellison, retail stabilizer | $0.24 | 157 s | 40 / 82% | 12 (33% passed) | 98% | conservative, adaptive, methodical |
| Jonah Vance, community growth catalyzer | $0.27 | 169 s | 41 / 80% | 14 (pass rate not recorded) | 98% | conservative, innovative, charismatic |

Mara Ellison reused `bookstore_backorder_strain_score` seven times. That made the store operations department’s function her most frequently reused tool.

| | O | C | E | A | Em | HH |
|---|---|---|---|---|---|---|
| T0 | 0.34 | 0.92 | 0.41 | 0.58 | 0.29 | 0.84 |
| T6 | 0.42 | 0.95 | 0.41 | 0.62 | 0.37 | 0.88 |
| Change | +0.08 | +0.03 | 0.00 | +0.04 | +0.08 | +0.04 |

The bookstore run had four citations, including material about community ties and online sales. We used those references as context for the simulated shop.

![The Paracosm dashboard's Sim tab during the bookstore run at turn 4 of 6: Mara Ellison, retail stabilizer, on the left and Jonah Vance, community growth catalyzer, on the right, each with HEXACO bars, population and morale, over three turns of events for each side.](/img/blog/paracosm/02b-sim-bookstore-named.png)

*The bookstore pair during its run, captured 5 May 2026. The dashboard has changed since.*

## What the three runs share

### The most reused tool

| Run | Cautious leader's most reused tool | Department | Reuses |
|---|---|---|---|
| Clinic | `glp1_trial_framing_risk_score` | ethics-review | 10 |
| AI lab | `frontier_release_path_risk_score` | safety-lead | 10 |
| Bookstore | `bookstore_backorder_strain_score` | store-ops | 7 |

We counted reuses of a single function for one leader in each pair. The bookstore’s seven calls interested us because they all went to a function that estimated how much strain backorders put on the shop. Three examples can’t tell us what role personality played.

### The departments

| Run | Scenario ID | Departments the compiler wrote |
|---|---|---|
| Clinic | `glp1-alzheimers-launch` | `clinical-trials`, `ethics-review`, `pharmacovigilance`, `payer-relations` |
| AI lab | `ai-safety-release-debate` | `safety-lead`, `product-lead`, `policy`, `board` |
| Bookstore | `rust-belt-bookstore-pivot` | `store-ops`, `community-programs`, `digital-growth`, `partnerships` |
| Mars Genesis (a preset, for comparison) | `mars-genesis` | `medical`, `engineering`, `agriculture`, `psychology` |

### The citations

The clinic run got 8 citations, twice as many as the AI lab or the bookstore. When a search turns up few sources for a domain, the grounding pass keeps that shorter list without adding general sources.

## How a pair looks in the dashboard

The Viz tab shows both timelines on one screen. Turn on the diff overlay and the department chips show where the two sides differ. The line at the top names the largest difference that turn.

![The Viz tab after a Mars Genesis pair run at turn 6, year 2040, with the diff overlay on, showing "Turn 6, year 2040: A and B tracked closely", a row of department chips such as "agri A 1 / B 0", and each side's morale, mood mix and living map of its people.](/img/blog/paracosm/04-viz-diff-overlay-on.png)

*The Viz tab with the diff overlay on, from a Mars Genesis pair captured 5 May 2026.*

The Library tab records each run with the leaders' names and cost. On 5 May 2026 it showed 131 runs, at an average of $0.24 each.

![The Library tab showing 131 runs, $30.89 spent, $0.24 average a run, 5.9 hours in total, and cards for the bookstore, AI lab and clinic pairs with each leader's name and role.](/img/blog/paracosm/05-tab-library.png)

*The Library tab, captured 5 May 2026 ($30.89 total across 131 runs).*

## Personality drift on today's engine

Among the three leaders shown above, the largest net change in any one trait was 0.10 over six turns.

On the [newer engine](https://github.com/framerslab/paracosm/pull/248) a trait can move at most 0.05 per turn, whatever the length of the turn. That caps a six-turn change at 0.30. All three tables above fall within that cap.

## Limits

These limits come from the runs and dashboard we recorded on 5 May 2026. That was also our last check of the dashboard limits.

1. Each scenario started with a single prompt. We didn’t test whether rewording it would change which tools the leaders used.
2. Citations on niche domains are thin. The bookstore run got 4 citations and the Mars preset 17, and the pass does not fall back to general business sources.
3. The diff overlay worked for pairs only. A run with three or more leaders hid the divergence panel.
4. Compiling a scenario from a seed sometimes ran past Cloudflare's 100 second limit on a cold server. The compile still finished on the server, and a refresh picked up the cached scenario.
5. Some inner column headers still read "Leader A / Leader B" for compiled scenarios.
6. Each pair ran once, with one seed. These runs cannot say how much a figure moves between runs.

## Run your own

Install Paracosm with `npm install paracosm` or run a pair in the [demo](https://paracosm.agentos.sh/sim). The [About page](https://paracosm.agentos.sh/about) explains what Paracosm does and who builds it, and the [API reference](https://paracosm.agentos.sh/docs) lists every call.

We captured all three pairs on 5 May 2026. Each pair ran once, for six turns.

## Related posts

- [Digital twin playtesting for game changes](/blog/digital-twin-playtesting/)
- [Paracosm launch post](/blog/paracosm-launch/)
- [A radiation calculator for Mars Genesis](/blog/inside-mars-genesis-ai-colony-simulation/)
