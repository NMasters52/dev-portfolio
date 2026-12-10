---
title: "What is context with AI Models, and how does it work?"
summary: "Context for an LLM works like short-term memory."
publishedAt: "2026-12-10"
tags: ["AI", "LLMs", "Context engineering", "Workflow"]
relatedProjects: []
canonicalUrl: "https://nmasters.dev/writings/what-is-context-with-ai-models-and-how-does-it-work/"
---

Context for an LLM works like short-term memory. Every chat or thread starts with its own isolated memory, and most (not all) of what you put into that thread becomes part of it. Managing what your chat uses as context is how you can use your time and tokens more effectively. 

Each time you send a message, the model re-reads the older messages, processes your new prompt, and writes a reply.Z

A model's advertised context window is its capacity, not a guarantee of consistent reasoning across that whole window. As a thread grows, the model gets bogged down. Mixing topics makes it worse. One chat jumping between your Thursday hair appointment and your second-quarter deadlines will get you mediocre answers on both.

Narrowing each chat to one focused task protects the working memory and gets you stronger results without churning extra tokens.

## Context rot and getting lost in the middle

Consumer chat apps hide how full a thread is. A ChatGPT conversation feels endless. You get no readout on how many tokens remain in the context window, and no warning when the app compacts older messages behind the scenes.

Even when you still have plenty of room left, answer quality drops long before you hit the hard token cap. Two failure modes drive this.

The first is [context rot](https://www.trychroma.com/research/context-rot). Chroma's research shows that as input token counts climb, accuracy and reasoning degrade even on simple tasks. The model doesn't throw an error when this happens. It keeps writing fluent replies while missing details, and irrelevant history in the thread speeds up the decline.

The second is the [lost in the middle](https://aclanthology.org/2024.tacl-1.9/) effect. Models pay the strongest attention to the start and the end of their input. Facts and rules buried in the middle of a long conversation are the ones most likely to get dropped.

## Finding your smart zone

If you work in Claude Code or another agent harness, you can see the token count for your active thread relative to the model's context window.

My rule of thumb is to stay inside the model's smart zone, roughly 30% to 40% of its context window, and bail out before crossing into the dumb zone. 

Those numbers aren't set in stone, and as models have gotten smarter and more capable, I've pushed my limits up. For smaller models, like ones with 250k max context windows, I stay between 80k and 150k tokens. Depending on the model and the task, the bottom of the dumb zone now starts around 150k tokens and stretches up to about 450k tokens on stronger models.

The exact cutoff matters less than picking one. Once a session crosses into that dumb zone, I trust the thread's quality of output less. That's my cue to compact what I need and move to a fresh conversation.

## Keeping context compact and portable

You don't have to lose your progress every time you open a new thread. Most agent workflows rely on auto-compaction or explicit handoffs to carry work forward.

### Auto-compaction

Modern coding agents watch for bloated context windows and summarize the conversation down to key notes. Most tools handle this automatically, and many let you trigger it by hand too.

It helps as a safety net, though I don't rely on it alone. Default thresholds let the window fill way past my smart zone budget before compacting. You also give up control over what survives the summary. I don't have hard benchmarks on how much gets lost, just vibes from daily use, and the middle of the chat always seems to take the biggest hit.

### Handoffs

I prefer explicit handoffs because I control what carries over, and the output is just a file or text block I can take anywhere.

Say you need to research an unfamiliar topic before building a feature. Give one chat the research job on its own:

> Research how passkey login works and what a small web app needs to support it.

Let the model dig in. Read what's relevant, ask follow-ups, and poke at edge cases. By the time you understand the problem, that thread is packed with raw search results and tangents you no longer need.

Instead of asking that same saturated thread to write the code, ask it to compress what you learned:

> Take these findings and put them into a handoff document.

Copy that summary into a new chat and tell the model to build or fix the feature using those notes as context.

In my `soYouGotSkills` repo, I keep a [handoff skill](https://gist.github.com/NMasters52/c7b572f810a32c94f93179b37a0dc3ac) that automates this step and writes the summary straight to a `handoff.md` file. Passing `handoff.md` into a new session resets me back into a fresh smart zone with only the signal from the last thread.

## How to structure your chats

A few habits keep your context clean without constant babysitting:

- **Give each chat one job.** 
- **Put key details at the edges.** 
- **Leave before the limit.**


