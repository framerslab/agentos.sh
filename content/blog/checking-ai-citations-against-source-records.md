---
title: "How a wrong answer passed our citation check"
ogTitle: "How a wrong answer passed our citation check"
author: "AgentOS Team"
hideHero:
  true
image: "/img/blog/og/checking-ai-citations-against-source-records.png"
category: "Engineering"
audience: "engineer"
canonicalUrl: "https://agentos.sh/blog/checking-ai-citations-against-source-records/"
excerpt: "We gave our verifier the same wrong answer twice, both times citing cell D4. It caught the first. It passed the second, once the source record held the typo."
slug: "checking-ai-citations-against-source-records"
date: "2026-12-19"
updated: "2026-12-28"
keywords: "AI citation verification, source provenance, document extraction, AgentOS evidence verifier"
---

We wrote a small test for [AgentOS](https://github.com/framerslab/agentos) with a made-up hardware spec. A table on page 7 gives the maximum input as 15 V.

We gave the verifier the answer **50 V** twice, with the same citation both times: Revision B, page 7, table 2, cell D4.

The first time, the record our code was reading held 15 V, and the verifier rejected the answer. The second time, we put the typo in the record itself, and the answer passed.

## Where this check came from

We ran into a much less consequential version of this working on [wilds.ai](https://wilds.ai/). You can give it source material to write a story from.

For a chapter with references, we used to ask the model to put the reference numbers in the text. It could make them up. A little 4 at the end of a sentence looks perfectly reasonable, particularly if you have a fourth source.

We already have the list, so the app can do the numbering.

Now the model writes the chapter. [AgentOS matches claims to passages](https://docs.agentos.sh/features/citation-verification) we retrieved. The app checks the indices and builds the links from the original records. You can follow one and decide if you buy what the author did with the material.

We wanted to know how much further that check could go when we knew exactly what we were looking for.

## What does cell D4 actually say?

| Revision B · page 7 · table 2 | Limit |
| --- | ---: |
| D4 · Maximum input | **15 V** |

This test has no PDF and no PDF parser. We wrote down the extracted field, value and unit, gave the record an address and computed a digest of its contents. A digest lets us check whether the contents still match what we recorded.

For this example we wrote a small rule. It checks that we are reading the requested cell and that the field, number and unit all match the proposed answer.

```typescript
const matches =
  source.ref === ref &&
  claim.sentenceDigest === digestOf(proposal) &&
  source.payload.field === proposal.field &&
  source.payload.value === proposal.value &&
  source.payload.unit === proposal.unit
```

The [evidence verifier](https://github.com/framerslab/agentos/blob/1fb6fd771b26070ab09b70d1b8b773809c720565/src/safety/claims/EvidenceClaimVerifier.ts) checks the record and calls the rule we supplied for this kind of evidence. Our rule also has to say how it reached its answer, and the verifier takes that label on trust. In the last case below we left the comparison alone and changed the label from `deterministic` to `similarity`.

| What we gave it | Result |
| --- | --- |
| 15 V and the matching record | Passed |
| 50 V | Value didn't match |
| 15 mV | Unit didn't match |
| 15 V with no record | Missing evidence |
| 50 V and a record edited from 15 to 50 after we took the digest | Record changed |
| 15 V supported only by similarity | Insufficient evidence |

That was the end of our original test: Six cases, each with the result we expected. A test like that builds confidence mostly in the part we already knew worked.

## We moved the typo up a line

For the seventh check we acted as if a parser had read 50 V off the page in the first place. We made the record with 50 in it, **then** computed the digest.

| Where we entered 50 V | Record at the time of the check | Result |
| --- | --- | --- |
| In the proposed answer only | 15 V | Rejected |
| In the record after taking its digest | 50 V with the old digest | Rejected |
| In the record before taking its digest | 50 V with its own digest | Passed |

The record was intact and the answer matched it. It still named D4. On the original spec D4 says 15 V.

All seven checks ran locally. We supplied a structured proposal to both the rule and the verifier. We did not extract it from a sentence, run OCR or call a model. This is a separate experiment from the chapter citations in wilds.ai.

A document review screen for this should put a crop of the original cell next to the proposed value, with the column heading, unit and revision still visible. Clicking the citation should take the reader straight back to that spot in the document. If somebody corrects the extraction, the screen should find every answer that used the old value.

There's a useful distinction in [work on evaluating generated citations](https://aclanthology.org/2023.emnlp-main.398/) between whether an answer has support for the claims it makes and whether the references it gives you actually support them. For scans, the reference also has to lead back to the page image, because the extracted record can carry the same typo.

In our seventh check the citation still named D4, which reads 15 V on the original spec, while the record behind it read 50 V.
