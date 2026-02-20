# Ara Research Full Stack Take-Home

Version: 2.1  
Last updated: February 10, 2026

## Purpose

This challenge evaluates end-to-end ownership, integration/debugging quality, and systems thinking in an inherited fullstack codebase.

## What you receive

You receive a zip file containing this starter repository (`fullstack-challenge/`) with:

- `server/`: Node.js + Express + TypeScript API
- `client/`: Next.js 14 + MUI dashboard
- `simulator/`: webhook event generator script
- MongoDB Docker Compose setup
- Partial auth and event pipeline implementation

## Ground rules

- Timebox your work and prioritize an end-to-end working flow.
- AI tools are expected and encouraged.
- We evaluate decisions, prioritization, and communication quality, not whether you wrote code from memory.
- All written deliverables are mandatory. A working solution without required written artifacts will be scored significantly lower, regardless of code quality.

## Challenge: The Integration Puzzle

You inherited a first-pass webhook-driven notification system. It is incomplete and messy. Your job is to make the core flow work, implement the missing pipeline logic, and improve one high-impact dimension.

## Required deliverables

1. `FIXES.md`
   Include for each fix:
   - what was broken
   - root cause
   - your fix and why you chose it

2. `DESIGN.md`
   Include:
   - rule evaluation design
   - handling of multiple matching rules/conflicts
   - reliability/error strategy

3. `IMPROVEMENT.md`
   Rules:
   - improve one dimension: reliability, observability, performance, testing, or UX
   - explain why this was the highest-impact choice
   - explain what you would tackle next with one more day

4. `MEMO.md` (max one page)
   Answer one:
   - scaling to 10,000 events/minute
   - adding time-based rule conditions
   - improving contribution safety for a 5-engineer team

## Suggested time budget

- Expected effort: ~10-12 focused hours
- Deadline window: 4 days

## Submission

- Submit as a zip or private Git repository.
- Include all required markdown artifacts.
- Keep setup instructions working.

## Live walkthrough (scored)

Duration: 30 minutes

1. 10 min: demo and key decisions
2. 15 min: interviewer deep-dive and requirement twist questions
3. 5 min: your questions

The walkthrough contributes to your final evaluation.
