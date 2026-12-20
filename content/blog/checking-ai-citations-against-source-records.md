---
title: "How a wrong answer passed my citation check"
ogTitle: "How a wrong answer passed my citation check"
author: "Johnny Dunn"
hideHero: true
image: "/img/blog/og/checking-ai-citations-against-source-records.png"
category: "Engineering"
audience: "engineer"
canonicalUrl: "https://agentos.sh/blog/checking-ai-citations-against-source-records/"
excerpt: "A citation pointed to cell D4 both times. My verifier caught the first wrong answer. I moved the typo into the source record and tried again."
slug: "checking-ai-citations-against-source-records"
date: "2026-12-19"
updated: "2026-12-19"
keywords: "AI citation verification, source provenance, document extraction, AgentOS evidence verifier"
---

I wrote a little test for [AgentOS](https://github.com/framerslab/agentos) with a made-up hardware spec. There's a table on page 7. The maximum input is 15 V.

I gave the verifier the answer **50 V** twice, with the same citation both times. Revision B, page 7, table 2, cell D4.

The first time, I'd entered 15 V in the record my code was reading. It rejected the answer. The second time, I put the typo in the record itself. It passed.

## Why am I reading a spec sheet?

I ran into a much less consequential version of this working on [wilds.ai](https://wilds.ai/). You can give it source material to write a story from.

For a chapter with references, I used to ask the model to put the reference numbers in the text. It could make them up. A little 4 at the end of a sentence looks perfectly reasonable, particularly if you have a fourth source.

I already have the list. Why am I asking a language model to number it for me?

Now I let the model write the chapter. [AgentOS matches claims to passages](https://docs.agentos.sh/features/citation-verification) we retrieved. The app checks the indices and builds the links from the original records. You can follow one and decide if you buy what the author did with the material.

What I wanted to know was how much further I could take that check if I knew exactly what I was looking for.

## What does cell D4 actually say?

| Revision B · page 7 · table 2 | Limit |
| --- | ---: |
| D4 · Maximum input | **15 V** |

I skipped the PDF parser entirely. I didn't even make a PDF. I wrote down the extracted field, value and unit, gave the record an address and computed a digest of its contents. A digest lets me check whether the contents still match what I recorded.

For this example I wrote a small rule. Check that I'm reading the requested cell and that the field, number and unit all match the proposed answer.

```typescript
const matches =
  source.ref === ref &&
  claim.sentenceDigest === digestOf(proposal) &&
  source.payload.field === proposal.field &&
  source.payload.value === proposal.value &&
  source.payload.unit === proposal.unit
```

The [evidence verifier](https://github.com/framerslab/agentos/blob/1fb6fd771b26070ab09b70d1b8b773809c720565/src/safety/claims/EvidenceClaimVerifier.ts) checks the record and calls the rule I supplied for this kind of evidence. My rule also has to say how it reached its answer. The verifier takes my word for that part. In the last case below I left the comparison alone and changed the label from `deterministic` to `similarity`.

| What I gave it | Result |
| --- | --- |
| 15 V and the matching record | Passed |
| 50 V | Value didn't match |
| 15 mV | Unit didn't match |
| 15 V with no record | Missing evidence |
| 50 V and a record edited from 15 to 50 after I took the digest | Record changed |
| 15 V supported only by similarity | Insufficient evidence |

That was the end of my original test. Six cases, six results I expected. It also happens to be a pretty good demonstration of how you can write a test that gives you a lot of confidence in the part you already know works.

## I moved the typo up a line

On the seventh pass I pretended the parser had read 50 V off the page in the first place. I made the record with 50 in it, **then** computed the digest.

| When I entered 50 V | Record at the time of the check | Result |
| --- | --- | --- |
| In the proposed answer only | 15 V | Rejected |
| In the record after taking its digest | 50 V with the old digest | Rejected |
| In the record before taking its digest | 50 V with its own digest | Passed |

The record was intact and the answer matched it. It still named D4. On the original spec D4 says 15 V.

All seven checks ran locally. I supplied a structured proposal to both the rule and the verifier. I didn't test whether I could extract it from a sentence, run OCR or call a model. This is a separate experiment from the chapter citations in wilds.ai.

If I were building the document review screen for this, I'd put a crop of the original cell next to the proposed value, with the column heading, unit and revision still visible. Clicking the citation should take me straight back to that spot in the document. If somebody corrects the extraction, I'd want to be able to find every answer that used the old value.

There's a useful distinction in [work on evaluating generated citations](https://aclanthology.org/2023.emnlp-main.398/) between whether an answer has support for the claims it makes and whether the references it gives you actually support them. I'd add a question for anybody working with scans.

When you click the 4, do you get to see the page, or do you get to read the same typo again?
