---
title: Disc Golf Labs
summary: A training platform for disc golfers that pairs a five-day putting course with scored practice and tracks accuracy by distance.
status: in-progress
role: Founder
tags:
  - React
  - TypeScript
  - Clerk
  - TanStack Query
  - Stripe
  - Tailwind CSS
  - shadcn/ui
  - MongoDB
  - Express.js
repositoryUrl: https://github.com/NMasters52/DiscGolfLabs-Frontend
updatedAt: 2026-12-26
---

## The problem

A player who makes 20 of 30 putts knows the score. But did they miss from 15 feet or 35? That difference matters when deciding what to practice next.

## What it is

Each day pairs a short lesson with a putting drill. Players start at 10 feet and need to make at least three of five putts to move back. The ladder ends at 35 feet.

<figure>
  <div class="screenshot-pair">
    <img src="/images/dgl-course.webp" width="800" height="1160" loading="lazy" alt="Five-day course with Stance &amp; Grip ready to continue and the next four lessons locked.">
    <img src="/images/dgl-putting.webp" width="800" height="1160" loading="lazy" alt="Putting Ladder at 20 feet with two putts left, one more make needed to advance, and Make and Miss buttons.">
  </div>
  <figcaption>Course progression and a sample practice round in the development build.</figcaption>
</figure>

## How it's built

**Practice sessions.** The React and TypeScript app records makes and attempts at each distance. Before saving a session to MongoDB, the Express API rejects negative counts, more makes than attempts, and a maximum distance outside 10–35 feet.

<figure>
  <img src="/images/dgl-performance.webp" width="720" height="340" loading="lazy" alt="Performance by distance chart showing four of five putts made at each station from 10 to 35 feet.">
  <figcaption>Session history shows where a player made 24 of 30 putts.</figcaption>
</figure>

**Comparing practice periods.** The API compares equal-length windows of UTC calendar days. Each window includes its start and excludes its end, so a session at midnight on the boundary counts exactly once.

**Automated checks.** API tests cover UTC period boundaries and verify that players only see their own results. A Playwright test saves a round, reloads session history and checks the session count and score. GitHub Actions runs checks on pull requests to `dev` and repeats them before promoting changes to `main`.

## Where it stands

Disc Golf Labs is in active development. The current build supports the five-day course, scored putting sessions and performance tracking. Recent work focuses on recovering from interrupted session saves.
