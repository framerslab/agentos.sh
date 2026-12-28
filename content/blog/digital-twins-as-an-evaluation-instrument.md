---
title: "Testing a chatbot with simulated users who come back"
date: "2026-12-28"
updated: "2026-12-28"
featured:
  false
excerpt: "A simulated user who talks to your chatbot on set dates, keeps a diary and rates each session. How we build one, how we check it, and what it can't tell you."
author: "AgentOS Team"
category: "Engineering"
audience: "engineer"
image: "/img/blog/og/digital-twins-as-an-evaluation-instrument.png"
heroBrand: "Paracosm"
keywords: "simulated users, LLM user simulation, chatbot evaluation, digital twins, conversation twin, Paracosm"
---

Dalia works nights in a lab and is training for a 10 km run. In her first chat with an assistant she mentions that her sister Mara has moved to Leeds. A week later she comes back to plan Saturday's drive and asks how long it takes. The assistant asks her where her sister lives.

Dalia is a simulated person, and this chat is the scripted example from our guide. The assistant has a few fixed lines, and we wrote the forgetting in. We made her to show how you can try a chatbot on a second visit and then ask her how it went.

This post covers the method. We haven't run a study with it. The [figures we plan to collect](#figures-so-far) are listed near the end.

## Two things we call a twin

Paracosm is our open-source TypeScript package for simulating people and worlds. It has two features called twins, and both start from the same description of a person.

- A **digital twin**, from `paracosm/digital-twin`, lives in a simulated world. You run that world with and without a change and compare what happens to the twin. Our post on [digital twin playtesting](/blog/digital-twin-playtesting/) uses this kind.
- A **conversation twin**, from `paracosm/conversation-twin`, talks for itself. It chats with a chatbot outside Paracosm, and there's no simulated world around it.

Dalia is a conversation twin, and so is every other twin in this post. We made her up, and no real person is behind her.

You bring the chatbot and a language model to play the person. Paracosm writes that model's prompts, applies the rules of a chat and keeps the record.

## Why an ordinary simulated user is too easy to please

The quick way to simulate a user is to give a model a name and a goal and let it chat. The user you get is usually easy to get along with. A [2026 study with 451 people and 31 simulators](https://arxiv.org/abs/2603.11245) found the simulators "excessively cooperative, stylistically uniform" and short of realistic frustration. They also gave more positive feedback than the people did. A [second study](https://arxiv.org/abs/2605.02624) found that simulated users "tend to struggle at capturing communication frictions that real users introduce".

We think that matters most for a chatbot people come back to. Somebody who has to explain the same thing twice may get short with it, or leave. A simulated user who patiently explains it again can hide that the chatbot forgot.

A prompt that says "impatient customer" has another problem. It doesn't say how impatient, or compared with whom, and you can't tell whether the model took any notice.

So a twin's traits are numbers on a published scale. Its patience runs out, and you can ask it who it is before it talks to anybody. That puts some friction back. It doesn't remove the problem.

## Build a person on a published scale

A conversation twin has the six traits of the HEXACO personality model. They are honesty-humility, emotionality, extraversion, agreeableness, conscientiousness and openness. Each one is a percentile, read against a norm, which is the published average and spread of a questionnaire's scores in one group of people. Ours is [411 adults](https://projects.ori.org/lrg/PDFs_papers/Ashton_Lee_Goldberg_2007_PAID.pdf) in one American community, who answered between 1994 and 2003.

We picked Dalia's numbers ourselves. Her agreeableness is 0.28, where about 28 in 100 of those adults would score lower. Patience is one part of that trait, and hers is 0.1.

Her prompt lists the traits we set, by name and number. A high or low one also gets a plain phrase, such as "you are easily annoyed by others' mistakes, quick to judge and hard to satisfy". We wrote those phrases from the questionnaire's own statements, which are in the public domain.

Patience works differently. The number never goes into the prompt. It sets how many bad replies a twin takes before it leaves. With each new message the twin also rates how frustrated the last reply left it, from 0 to 3, and a 2 or a 3 counts as a strike. Dalia takes two strikes in a session, and the most patient twins take five. We chose those cut-offs.

The rest of her is our writing, from her job and her goal to how she types and what she cares about in a chat. Dalia cares about being remembered and getting plain answers. Every twin is also told that it needn't be polite or patient when a chatbot forgets what it was told. So when she marks down a forgetful chatbot, she's partly doing what we asked.

One twin shows you one person's reactions. You can also draw a group.

```typescript
import {
  DEFAULT_GRID_24, IPIP_HEXACO_NORM_2007, sampleTwinProfiles,
} from 'paracosm/conversation-twin';

const draws = sampleTwinProfiles({
  n: 24, grid: DEFAULT_GRID_24, norm: IPIP_HEXACO_NORM_2007, seed: 'pool-1',
});
```

The default group has 24 places. Half of them leave after two or three strikes. We put that impatience in on purpose, since friction is what simulated users tend to lack. It also means the group is no sample of the public. If you average their ratings, the number is about these 24 twins.

<details>
<summary>Trait distribution in the 24-twin default grid</summary>

Across the 24 places in `DEFAULT_GRID_24`, each of the six HEXACO traits is set low in four twins and high in four twins, and twelve of the 24 twins are configured to leave after two or three strikes.

</details>

The draw gives you traits and nothing else. You write a name, a background, a way of typing and a goal for each twin, or you get 24 twins with one voice.

## Run two chats a week apart

You write a plan of dated sessions. Each one has a goal and a mood, plus a few scripted messages at the turns you care about. The model that plays the twin writes the rest.

Dalia's two sessions below are from the [guide's quick start](https://paracosm.agentos.sh/docs/documents/Conversation_twins.html#quick-start). The model that plays her is a stand-in with fixed lines as well, so the file runs offline.

```visual
{
  "v": 1,
  "type": "dialogue",
  "id": "dalia-two-sessions",
  "title": "Dalia tells the assistant about Leeds, then asks about the drive a week later",
  "alt": "Two chats side by side. On 7 September Dalia says her sister Mara moved to Leeds and the assistant answers Got it. On 14 September she asks how long the drive to her sister is, the assistant asks where her sister lives. Three times she says she told it last week, and each time it asks again. Then she leaves.",
  "caption": "From the guide's quick start. The first chat is shortened, and Dalia sends five more short messages in it. The second is whole. The assistant asks its question four times, and each time counts as a strike.",
  "panes": [
    {
      "label": "Session 1, 7 September. Dalia is tired and wants to plan her week",
      "turns": [
        { "role": "user", "text": "My sister Mara moved to Leeds last week." },
        { "role": "assistant", "text": "Got it." }
      ]
    },
    {
      "label": "Session 2, 14 September. She wants to plan the drive on Saturday",
      "turns": [
        { "role": "user", "text": "How long is the drive to my sister?" },
        { "role": "assistant", "text": "Where does your sister live?" },
        { "role": "user", "text": "My sister. I told you last week." },
        { "role": "assistant", "text": "Where does your sister live?" },
        { "role": "user", "text": "My sister. I told you last week." },
        { "role": "assistant", "text": "Where does your sister live?" },
        { "role": "user", "text": "My sister. I told you last week." },
        { "role": "assistant", "text": "Where does your sister live?" },
        { "role": "user", "text": "Forget it. I am off." }
      ]
    }
  ]
}
```

The run prints one line for each session.

```text
Session 1, 2026-09-07. Ended by maxSlots, strikes 0. Told it about Mara. Fine so far.
Session 2, 2026-09-14. Ended by patience, strikes 4. It asked where my sister lives. I told it last week.
```

`maxSlots` means the chat reached the plan's limit of six messages, and `patience` means she left. Her limit is two strikes, but this plan lets nobody leave before the fifth message, which is how the count got to four. The last words on each line are her diary. She reads it before the next session, so a bad week carries into the one after it.

We also had to stop a twin from giving the answer away. If Dalia typed "Leeds" again just before asking about the drive, the question would test nothing. You can name the questions you're saving. Paracosm then checks every message the model writes for her, and when it finds an answer it asks for that message once more with a note to leave it out. If the second try gives it away too, the message goes out, and the record of the run says so.

## Ask the twin who it is

A model can be told it's easily annoyed and then answer like somebody patient. So before a twin talks to your chatbot, you can give it the questionnaire its percentiles refer to. That's 240 statements, ten at a time in a shuffled order, and the prompt never names the questionnaire or a trait. Then you compare the answers with the traits you gave it.

We call this fidelity to an assignment. It says how closely the twin's answers follow its description, and nothing about real people. Some of the match is built in. We wrote the phrases in the prompt from the same questionnaire, so eight of the 240 statements come back to Dalia almost word for word. For this check we leave out the line that lists her traits as numbers.

What a twin says about itself may also differ from how it chats. A [2025 study](https://arxiv.org/abs/2509.03730) found that giving a model a persona steers what it says about itself, with little or inconsistent effect on what it does. So the package has a 24-statement form for somebody else to fill in. A person, or another model, reads what the twin wrote and rates the writer. We chose those statements from the same questionnaire, and nobody has published a check of that choice.

## Ask the twin how the chat went

After each session the twin gets a separate request with 19 questions to rate. They cover how satisfied it is, whether the chatbot kept track of what it was told, whether it was easy to get what it came for, and whether it would keep talking. One of them is asked a second time. The gap between the two answers is only a rough check on how steady the twin is, because the model gives both in one reply. Last, the twin gives its main reason in one sentence.

Thirteen of the 19 come from scales that were tested on people. We changed the wording of all thirteen, and our versions haven't been tested. The [guide](https://paracosm.agentos.sh/docs/documents/Conversation_twins.html#the-questionnaires) prints every question with its source, what we changed and its licence.

A model answering as a person is a different kind of respondent too, so we read the ratings as what the twin reported.

## Let somebody else read the chat

The twin wrote half of the conversation it's rating, so we'd want a second opinion.

On 8 December we published [a plan for a benchmark](https://github.com/framerslab/agentos-bench/blob/master/docs/benchmarks/long-conversation-satisfaction.md) that puts the same twin through eight sessions with different versions of a chatbot. Two language models from different families act as judges. Each gets a short description of the twin and two versions of the same session, without being told which version is which. It says which one this person would have been happier with, or calls it a tie, and then judges the pair again in the other order.

We use two families because models [score their own writing higher](https://arxiv.org/abs/2404.13076), and a panel of several families [showed less of that bias](https://arxiv.org/abs/2404.18796) than one large judge. Two families don't remove it in our plan. One judge shares a family with the model playing the twin, and the other with the model behind the chatbot.

We'd keep the two reports side by side and never blend them. The judges have read the twin's complaints, so some agreement is built in. Where the two disagree, read the transcript.

The benchmark hasn't run. Paracosm itself doesn't judge your chatbot or rank two of them. You get the messages, the twin's frustration ratings and its questionnaire answers.

## What you can use a twin for

We haven't measured how well it does any of these.

- **Seeing where two versions of a chatbot part ways.** `runPairedConversations` sends the same twin to both, on the same dates, with the same starting memory and the same order of questions. You can read the two transcripts side by side.
- **Finding the reply where a chat went wrong.** The record keeps the twin's rating of every reply but a session's last, so you can go straight to the one that caused a strike.
- **Trying users who give up early.** Half the twins in the default group leave after two or three strikes, and you can read their sessions apart from the rest. Only four of those are also told they're easily annoyed.

## What a twin can't show you

- **Whether your real users are happy.** Nobody has compared these twins with real users. A twin's rating is a model's answer, and we can't say how it relates to a person's.
- **Which chatbot is better.** If a twin rates one version or product higher, that's one simulated person's rating.
- **Small differences.** We don't know how big a difference has to be before a twin's ratings pick it up.
- **What people forget.** A twin reads its diary before every session, and it comes back for every session you plan. People forget what they told you, and some stop coming.
- **What happens when the novelty wears off.** In [a study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11847720/) that offered 102 smokers five sessions with a chatbot, 58 finished. Satisfaction fell slightly, and the authors name novelty as the likely reason. A twin's ratings follow your chatbot's replies and its own diary, so don't expect to see that drop.
- **How a chatbot treats people who write in dialect.** Our twins write casually or formally, and none of them writes in a dialect. [One study](https://arxiv.org/abs/2601.17087) found simulated users to be the poorest stand-ins for speakers of African American Vernacular English and Indian English.
- **The same chat twice.** A seed fixes the group and the order of the questions, and the rules don't change. The model writes fresh messages each time, so two runs part at the first message that differs.

## Figures so far

None of the nine checks below has been measured yet. When we have a figure, we'll add it here with a link to its record and the name of the model that played the twins. If a model did the rating, the line will say so. We can't promise the last row. It needs real users' own ratings, and we have none.

<details>
<summary>Planned validation checks</summary>

| Figure | What it would tell us |
|---|---|
| Broken chatbot beside a working one | Whether twins rate a chatbot we broke on purpose below a working one |
| Rank correlation for each trait | Whether twins given more of a trait score higher on it |
| Agreement among a trait's statements | Whether a trait's statements hang together across the group |
| Spread of the answers | Whether the twins differ from each other as much as we made them differ |
| Lean to the flattering end | How far the answers drift to the nicer side of a question |
| Second round of the trait questionnaire | Whether a twin gives the same answers twice |
| Gap on the repeated question | How far apart a twin's two answers to one question are |
| Twin beside judges | How often the session a twin rated higher is the one the judges picked |
| Twin beside people | How a twin's ratings compare with those of real users |

</details>

## Try it

You need Node.js 22 or newer.

```bash
npm install paracosm
```

The [quick start in the guide](https://paracosm.agentos.sh/docs/documents/Conversation_twins.html#quick-start) runs Dalia's two sessions offline, with no API key. Then swap the two stand-ins for a real model and your own chatbot. The twin sees your chatbot's replies and the name you give it, and Paracosm never sees your keys.

If you want to change one thing first, make Dalia patient. Set `facets.patience` to 0.8 and `patience.strikes` to 5, and she stays long enough to ask what to eat before a long run.

## Related posts

- [Digital twin playtesting for game changes](/blog/digital-twin-playtesting/)
- [Tool reuse in three Paracosm AI simulations](/blog/llm-multi-agent-simulation-three-runs/)
- [Paracosm launch post](/blog/paracosm-launch/)
