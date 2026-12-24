# Subject method v4: plan for next week

- Written: 2026-12-22, by implementation-plan-creator (run `FEATURE-031/runs/01-implementation-plan-creator`)
- Repository state read: branch `week-02-subjects-current` at `23f0eb8` (FEATURE-013 built). Nothing in `D:/pre-kompl` was changed.
- Status: **User decision needed.** The owner first approves PRD Amendment 3 (`amendment-3-draft.md`) and the decisions in section 3. Then /breakdown records the Features in section 4 and /week-start puts them in the week queue. Until then no Feature here meets the readiness rule "scope matches the approved week queue".
- Inputs: the run diagnosis and methods research (`D:/pre-kompl-wt/taxonomy-research/`), the unsure research (`D:/pre-kompl-wt/unsure-research/report.md`), the README draft and its review (`D:/pre-kompl-wt/readme-draft/`), the rerun2 catalogs and transcripts (`test-fixtures/f016-scores/rerun2/`), the code, and the project records. I added three read-only checks of my own (section 9).

The owner's view of the original PRD and its early decisions is that they were a "sloppy job". This plan therefore treats every earlier choice as open: the 20 to 60 band, the 3-save size, the flat list, the trial, the pass line and the unsure rules. Each is judged on tonight's evidence. Where the evidence says a choice was wrong, the plan says so and reverses it in the amendment. Amendment 2's core direction stays, because the evidence supports it: the agent works without the user, and code checks every tag.

---

## 1. (a) Summary and the goal for next week

### 1.1 What is wrong, in numbers

These figures come from 12 rerun2 runs on 150-save synthetic catalogs: Sonnet and Opus, 3 runs each, on the developer (dev) and non-developer (nondev) catalogs.

1. **Wrong saves mostly come from the list's shape, not from tagging.**
   - 81% of wrong saves (151 of 186) are the list's shape: a planted subject split in two, two subjects lumped together, or an extra subject.
   - 13% are off-topic saves taken in by widened notes.
   - 5% are true tagging mistakes.
   - Opus over-splits (14 to 16 subjects against 10 planted). Sonnet over-merges (7 to 9 subjects on nondev).
2. **The method gives the agent no size information, and its only size hint points the wrong way.**
   - `propose` warns whenever a list has fewer than 20 subjects (`src/subject-list.ts:17-20`, `:306-310`). That is every list at 150 saves, and every list at the owner's 394.
   - The warning nudges the agent toward splitting.
   - Four different minimums exist: gather 3, wishes 3, near-empty 1 or fewer, and the answer keys' smallest subject 6.
3. **The trial does not see the list's shape.**
   - Trial agreement was 93 to 100% in every run.
   - Only 1 of 12 runs had a fix round (dev-sonnet-2), and it still ended over-merged.
   - The worst lump (nondev-sonnet-2: 7 subjects, 110 of 150 strict) passed with no fix round.
   - The trial took 76 to 230 seconds per run, measured from the trial draw to the list being set. That is 20 to 40% of the run.
4. **"Unsure" flags the wrong saves.**
   - 5 of the 10 to 12 unsure saves in every run are planted dead pages. Their checked answers are about 90% right, which makes them the easiest saves.
   - The real doubt signal is the trial disagreement, at 56% wrong.
   - A failed quote is stored as a *sure* "no subject fits", and 88% of those are wrong.
   - Catch-all names ("Personal admin", "Household errands") and placeholder wishes ("Unknown") were seen.
5. **The test itself is unfair to defensible granularity and blind to time.**
   - The strict two-way mapping counts every save in a clean split as wrong.
   - `unsure_2x` misfires when no unsure save is wrong (D-017, FU-026).
   - All runs shared one working folder (G9).
   - Wall time is not scored.

### 1.2 Earlier choices the evidence reverses

| Earlier choice | Where | Evidence tonight | Verdict | Decision |
|---|---|---|---|---|
| Aim at "about 20 to 60 subjects" | Amendment 2 Change 1 step 2; `LIST_SIZE_MIN/MAX` | No catalog under about 1,000 saves can hold 20 subjects of reasonable size. The warning fired on every run and pushes toward splitting (Opus 14 to 16 subjects) | **Wrong.** Replace it with a band computed from catalog size | D-C |
| 3 saves make a new subject from wishes | Change 1 step 11, FR-31 | 3 is a sound floor for spelling clue groups (D-004), but too low for a subject. Extras of 1 to 6 saves cost Opus 7 to 13 saves a run | **Changed.** Gather keeps 3; subjects use the floor | D-A |
| Near-empty means 0 or 1 save; a largest share above a quarter triggers a re-proposal | Change 1 step 9, FR-29 | The planted subjects range from 6 to 24 saves. Extras of 2 to 5 saves were never flagged. A lump of 36 saves (24%) was never flagged | **Wrong thresholds.** Use the floor and a split review | D-A, D-B, D-D |
| A flat list, no hierarchy | PRD row 13 (`prd.md:53`), non-goal `:77`, deferred `:186` | The original reason ("maintenance doesn't pay") was asserted without evidence. The new evidence: at 150 to 394 saves the band is 6 to 13 subjects, and a second level adds nothing a person needs; tolerant scoring removes the granularity penalty at no product cost | **Kept for now, on a new reason**, with measurable triggers for two levels | D-E |
| The trial gates the list | Change 1 steps 4 and 7; FR-21, FR-25, FR-28 | It caught 1 of 12 shape problems and did not fix it. It costs 20 to 40% of run time. It yields 0 to 2 useful doubt flags a run | **Reversed as a gate.** The trial becomes optional; shape is judged on the whole catalog after tagging | D-L |
| Dead pages are stored as unsure | Change 1 step 6, FR-27 | The dead pages' answers were about 90% right. Unsure should mean doubt about the tag, not about the link | **Wrong.** The link state stays visible through status | D-H |
| A failed quote is stored as a sure "no subject fits" | Change 1 step 5, FR-26 | 88% of these were wrong | **Wrong.** Refuse and resend once; a second failure is stored as unsure | D-I |
| Strict two-way mapping as the pass score; `unsure_2x` | Change 2 step 5; success metric | Strict counts a clean split of a planted subject as all wrong. `unsure_2x` misfires (D-017) | **Changed.** The pass line uses a fair score, with strict reported beside it | D-G |
| Thresholds are agent-settable flags | FR-28 ("the three thresholds are settings") | A threshold the agent can loosen is the kind of easy way out the owner rejects | **Changed.** Size values are computed by code | D-M |
| Build sample of 50 (D-005) | Change 1 step 1 | Enough at 150 saves. At 2,000 saves a 20-save subject has 0.5 expected saves in the sample, so it is invisible | **Kept, but not enough alone.** Add a whole-catalog titles view | D-N |

### 1.3 The measurable goal for next week

**Design.**
- **Runs:** N = 3 runs per model per catalog, using the fixed harness of FEATURE-031. That gives 4 groups (Sonnet and Opus, each on dev and nondev) and 12 full runs.
- **Run setup:** the same prompt and flags as rerun2, at a fixed concurrency of 6.
- **Why 3 runs:** it matches rerun2, so every figure has a baseline, and 3 is the fewest that gives a medoid and a pairwise agreement figure.
- **Statistical limit:** 3 runs detect only large effects, so the targets below leave a margin over run-to-run noise of about plus or minus 3 saves.
- **Cost:** about 25M tokens. Rerun2 used 25.3M for the same 12 runs, about 90% of it cache reads. That is about $2.70 per Opus run and $1.70 per Sonnet run as reported by the CLI, roughly $26 in total. The per-run caps are $20 for Opus and $12 for Sonnet, a ceiling of $192.
- **Stage 1 first:** consolidation-only replays on copies of the 12 rerun2 catalogs cost about 2 to 4M tokens (section 6).

**Targets.** Each target applies per group, meaning per model and catalog. "Fair" is the new granularity-tolerant score of FEATURE-031.

| Measure | Rerun2 baseline (group means: dev-opus / dev-sonnet / nondev-opus / nondev-sonnet) | Target |
|---|---|---|
| Fair right | 84.9% / 90.7% / 85.6% / 90.7% (lowest run 82.0%) | Mean of at least 88% in every group, and no run below 85% |
| Strict right (the old score) | 79.1% / 85.6% / 85.6% / 80.2% | Mean of at least 83% in every group |
| Fair wrong | 7.8% / 2.4% / 7.6% / 2.2% (worst run 10.7%) | At most 6% in every run |
| Unsure | 10 to 12 saves a run (6.7 to 8.0%), 5 of them dead pages | At most 6% in every run, none of it for a dead page |
| Fit-nothing saves caught (of 22) | Opus 9 to 13, Sonnet 14 to 19 | At least 12 in every run |
| Subjects below the floor at the end | Opus 1 to 5 a run, Sonnet 0 to 4 | 0, unless the user's undo keeps one |
| Catch-all names; placeholder wishes | Seen | 0 |
| Final subject count | Opus 12 to 16, Sonnet 7 to 13 (planted 10; band 6 to 12) | Inside the band in at least 10 of 12 runs; a spread of at most 3 within each group |
| Mean pairwise ARI between a group's runs | about 0.80 / 0.84 / 0.93 / 0.90 | At least 0.85 in every group |
| Tokens per 100 saves | Opus 1.39M, Sonnet 1.42M | At most 1.1 times the baseline if D-L is approved (at most 1.25 times if the trial stays) |
| Wall time per 100 saves at concurrency 6 | Opus 283 s (list building 173 s, tagging 89 s), Sonnet 359 s (225 s, 125 s) | At most 1.2 times the baseline: Opus 340 s, Sonnet 430 s. With D-L the expected figure is 0.8 to 1.0 times |

The 12 rerun2 runs re-scored with the new scorer form the "before" row. That costs 0 tokens and is FEATURE-036's first task.

---

## 2. Answers to the owner's questions

### 2.1 "No subject may hold more than 20% of saves. Why?"

There is no good reason for a fixed cap, and this plan drops it.

- **Where 20% came from:** the research derived it at 150 saves only. The largest planted subject there holds 16% (24 saves), and the measured Sonnet lumps hold 22 to 24% (33 to 36 saves).
- **Why a cap is wrong:** a cap refuses a person whose saves really are mostly about one thing. It is also tied to 10-subject catalogs: 20% of 2,000 saves is 400 saves, far too lax, while 20% of 60 saves is 12, far too strict.
- **What replaces it:** a **split review** that is relative to the catalog's size.
  - A subject holding more than **6 floors** of saves (more than 6 × f) is reviewed once.
  - Code never refuses it.
  - The agent either splits it into narrower subjects or keeps it with a written reason, and the digest shows that reason.
  - The review fires again only when the subject has grown to 1.5 times its size at the last review.
- **Why six floors:**
  - A typical subject holds 2 to 4 floors (the planted subjects hold 1.2 to 4.8 floors at f = 5).
  - Six floors is a subject that could hold three ordinary subjects.
  - At 150 saves that is more than 30 saves (20%). It flags all five measured Sonnet lumps (33 to 36 saves) and no planted subject (24 saves at most).
- **Why it follows catalog size and not the run's count:** the trigger is tied to the expected list, not to the number of subjects the run made. Tying it to the run's own count would raise the threshold for exactly the runs that lump, which would reward lumping.

### 2.2 One set of size rules for the first list and for every later change

Code computes every value from **N, the number of saves in the catalog**. N is the same count `catalogCounts` uses (`src/subject-digest.ts:106-136`, every instance). The agent sets none of them (D-M).

| Value | Rule | Why |
|---|---|---|
| Floor f | max(3, min(20, ceil(3% of N))) | Literary warrant: a class needs enough works to stand. About 20 is the classic figure, and BERTopic's `min_topic_size` and TopicGPT's frequency floor use the same idea. At 3%, every measured Opus extra below 5 saves is retired at N = 150, and every planted subject survives (the smallest is 6) |
| Keep floor | max(3, ceil(f / 2)) | A set subject is not retired for a small dip. This gap stops a list from churning between syncs |
| Count band | round(N / 5f) to round(N / 2.5f) | About 4 saves in 5 get a subject, and a typical subject holds 2 to 4 floors. The band guides the proposal, triggers a re-proposal and is never a rule |
| Split review | more than 6f saves in one subject | Section 2.1 |
| Floor counting | sure tags + saves covered through topic words + unsure tags on the subject | An unsure save is still evidence that the subject exists. This keeps a 6-save planted subject with two thin titles from being retired |

| N (saves) | Floor | Keep floor | Band | Split review above | As a share |
|---|---|---|---|---|---|
| 60 | 3 | 3 | 4 to 8 | 18 | 30% |
| 150 (synthetic) | 5 | 3 | 6 to 12 | 30 | 20% |
| 394 (owner's catalog) | 12 | 6 | 7 to 13 | 72 | 18% |
| 1,000 | 20 | 10 | 10 to 20 | 120 | 12% |
| 2,000 | 20 | 10 | 20 to 40 | 120 | 6% |
| 5,000 | 20 | 10 | 50 to 100 | 120 | 2.4% |

The same values drive:
- the `propose` band text;
- the consolidation round after the first tagging;
- the wish groups that become subjects;
- upkeep retirement;
- the split review;
- the re-proposal triggers.

The gather and new-words clue groups keep 3 (D-004). They are evidence, not subjects.

### 2.3 "Should we always aim for 8 to 15?"

For the catalog sizes that exist today, the band already lands there: 6 to 12 at 150 saves and 7 to 13 at the owner's 394. Above about 1,000 saves a flat list has to choose one of three things:

1. **Let the count grow** (20 to 40 at 2,000). This is the recommendation for now. Every subject stays specific enough to be worth searching.
2. **Hold 8 to 15 and let the floor grow** (about 55 or more saves per subject at 2,000). Subjects then become broad lumps of 100 or more saves. That is the Sonnet failure, made into a rule.
3. **Hold 8 to 15 at the top and add narrower terms below.** This is the two-level hierarchy of 2.6, and it is the right answer when catalogs that large exist. Its trigger is the point where the flat band's top passes about 25 subjects, at N of about 1,250.

So the count scales with the catalog. The owner's "8 to 15" becomes the top-level target if and when a second level is added (D-C, D-E).

### 2.4 How the list re-organises as a person keeps saving

This builds on what exists:
- FEATURE-006: corrections, the change log and undo.
- FEATURE-012: the re-proposal flag and `counts`.
- FEATURE-013: upkeep, which turns wish groups into subjects, retires empty subjects, and handles a new proposal that keeps ids and tags.

The ladder runs from cheapest to most expensive. Code measures every trigger. The agent acts only when code asks it to, and every step is logged and undoable.

| Step | Trigger (computed by code) | What happens | Do tags stay? | Who acts |
|---|---|---|---|---|
| 1. Grow | A wish group reaches the floor f (FEATURE-013's `add-wished`, minimum now f instead of 3) | The group becomes a subject. Its no-fit saves, and the saves whose text names it, are re-tagged | Yes, apart from the re-tagged saves | Agent, at upkeep |
| 2. Prune | A set subject is below the keep floor at two upkeep runs in a row (FEATURE-013 retired only at 0) | The subject retires and its saves return to the queue, each re-tagged on its own | The saves are re-tagged | Code |
| 3. Split | A subject passes 6f saves, or 1.5 times its size at its last review | One split review: the agent splits it (new subjects, the parent renamed to its narrower part, the parent's saves re-tagged) or keeps it with a reason | Only that subject's saves are re-tagged | Agent |
| 4. User request | The user asks to rename, merge, split or retire | FEATURE-006 corrections | A rename keeps tags; a merge moves them; a split re-tags | User, through the agent |
| 5. New proposal | The count is outside the band at two judged runs in a row, or N is at least 2 times N at the last list setting | The re-proposal flag; one full new proposal (FEATURE-013 keeps ids and tags of kept subjects), with a **fresh build sample** | Kept subjects keep their tags | Agent |

Rules that keep this honest:

- **Rename is never automatic.** Code cannot see that a subject's meaning has drifted. A rename happens when the user asks, or for the parent in a split, so its name fits its narrower scope.
- **Code never merges.** A small subject retires and its saves are re-tagged one by one. A wholesale merge would carry off-topic saves along, and 13% of tonight's wrong saves were exactly that.
- **A split happens only through the split review**, so the agent cannot split on a whim.
- **A full new proposal only when the whole shape is off** (the band), or **when the catalog has doubled**, because both the floor and the band then move. It is the most expensive step: a new sample, summaries, a proposal and re-tagging.

These rules replace FEATURE-012's quarter levels (`crossedLevels`, `src/subject-digest.ts:139-164`).

### 2.5 Hierarchy (broader and narrower terms): evaluated

**(a) Two levels, no polyhierarchy, as a fix for split and lump.**
- **The design that could work:**
  - Each subject has at most one broader term.
  - There are at most two levels.
  - A broader term is **grouping-only**: nothing is tagged with it, in the way classification schemes use non-notational node labels. This is the condition that stops a broader term from becoming a "general" hedge bucket, which the owner rejects.
- **What it fixes, and what it doesn't:**
  - It does fix the *disagreement*. Opus's split becomes two narrower terms under one broader term, and Sonnet's lump becomes the broader term's name.
  - It does not change how finely the agent tags. Sonnet would still produce few leaves, so the size rules are still needed.
  - For the score, fair credit (FEATURE-031) gives the same effect at 0 product lines.

**(b) Growth through narrower terms instead of a re-proposal.**
- When a subject passes the split review, its parts become narrower terms under it, and the parent becomes a grouping-only broader term.
- The top level stays stable while the leaves grow, so full re-proposals become rarer.
- This is the strongest argument for two levels, and it matters at catalog sizes above about 1,000 saves.

**(c) Tag at the narrowest level; search by a broader term includes its narrower terms.**
- This needs `subjectLinksSql` and `subjectNames` (`src/db.ts:461-480`, `:503`) to add the broader term's name for each tagged save.
- It also needs `search --subject` to expand a broader term into its narrower terms.

**(d) Size rules per level.**
- Leaves use the floor f.
- A broader term needs at least 2 narrower terms, or it dissolves.
- The top-level count aims at 8 to 15 (the owner's number).
- The split review applies to leaves.
- The flat band applies to the total number of leaves.

**(e) Harness credit.**
- A broader term earns credit when its leaves are clean children of planted subjects.
- A merge earns credit when the key declares the pair overlapping. FEATURE-031 already does this for a flat list.
- A key with planted broader terms would be new work.

**(f) SKOS export (FEATURE-021, FR-46, not built).**
- It would gain `skos:broader`, `skos:narrower` and `skos:topConceptOf`.
- That is about 20 lines once the column exists. Without levels, the export lists flat concepts in one scheme, which is valid SKOS.

**(g) Cost, compared with staying flat.**
- **Schema:** one step adds `subjects.broader_id`. The `subjects` table (`src/db.ts:220-226`) has no broader column, so this needs a backup on upgrade (NFR-2).
- **Product code:** about 400 to 450 lines, across list rules and propose, tag refusal on broader terms, counts roll-up, the search and FTS links, two new correction actions and their undo, re-proposal carry-over, upkeep dissolving and the digest.
- **Harness:** about 40 verification lines.
- **Build time:** 12 to 16 hours.
- **Tokens:** about 3 to 8% more per first run (a longer list block and placement choices at propose). Tagging stays unchanged if broader terms can't be tagged.
- **Risk:**
  - The agent's placement under a broader term is another choice that varies from run to run, and nothing has measured it.
  - Every correction and undo gains a case.
  - The owner's real catalog goes through a schema step.

**Recommendation: flat with size rules now. Two levels later, behind measurable triggers (FEATURE-037, Backlog).** The evidence:
- **No need at today's sizes:** at 150 and 394 saves the band holds 6 to 13 subjects, and a second level has nothing to organise.
- **The score needs no second level:** the granularity penalty on the score is removed by fair credit.
- **The budget is too small:** 12 to 16 hours would push out the escape-hatch fixes that the evidence ranks higher.

The design constraints are fixed now, so nothing in v4 blocks them later: grouping-only broader terms, two levels, one broader term per subject, and leaves that meet the floor.

**Triggers for FEATURE-037.** Any one of these opens it:
1. A real catalog's band top passes 25 subjects (N of about 1,250 or more).
2. The same subject is kept at two split reviews in a row, or the user re-merges split siblings. Either shows a real broad interest with real parts.
3. FEATURE-021's SKOS work starts and the owner wants broader and narrower terms in it.

### 2.6 Time: is it measured?

**Not today.**
- The harness scores right, wrong, unsure and tokens only.
- The rerun2 launcher wrote start and end times, but nothing reads them.
- I derived phase times from catalog timestamps: the build sample's `created_at`, the `list_set` and `tag_batch` change rows, and the digest's `written_at` (section 9).

**Baseline: rerun2, 150 saves, 6 runs in parallel.**

| Group | Wall time | List building (start to list set) | Of which, the trial (draw to set) | Tagging (set to last batch) | Tail |
|---|---|---|---|---|---|
| Opus (6 runs) | 367 to 468 s, mean 424 | 210 to 326 s, mean 260 | 76 to 194 s, mean 110 | 122 to 149 s (about 0.9 s a save) | 21 to 25 s |
| Sonnet (6 runs) | 459 to 612 s, mean 538 | 275 to 418 s, mean 337 | 149 to 230 s, mean 180 | 177 to 214 s (about 1.25 s a save) | 6 to 18 s |
| Haiku (packet figure) | 247 to 634 s | | | | |

**From now on**, FEATURE-031 makes wall time a scored, reported field next to tokens:
- wall seconds and seconds per 100 saves;
- list-building, tagging and after-tagging seconds;
- the run's concurrency, recorded by the launcher.

Verification runs at a fixed concurrency, so the times compare.

**Targets** (D-Q):
- **First run, 150 saves, concurrency 6:** at most 1.2 times the model's rerun2 mean, which is about 340 s per 100 saves for Opus and 430 s for Sonnet. With D-L the expected figure is 0.8 to 1.0 times.
- **First run, 2,000 saves (estimate):**
  - list building: 5 to 8 minutes, including about 1 minute for the titles view;
  - tagging: 40 batches at 0.9 to 1.25 s a save, or 30 to 42 minutes;
  - consolidation and re-tags: 3 to 6 minutes;
  - total: about **40 to 55 minutes**, against a target of at most 60 minutes;
  - tokens: about 15 to 25M, because the context grows each batch;
  - **risk:** a 200k-context model would hit compaction near the end. FU-046 proposes tagging in fresh subagents per batch range.
- **Upkeep run, 50 or fewer new saves:**
  - about 8 to 12 agent turns, 1.5 to 3 minutes, about 0.5 to 0.8M tokens;
  - target: at most 5 minutes and at most 1M tokens;
  - at most 10 minutes when a split review fires.

The effect of each fix on time is in section 7.

### 2.7 The trial, judged on evidence

**What it was meant to do:** the trial tags 30 saves twice, the second time in a fresh context. It was meant to gate the list. This is what it did in 12 runs:

| What it was meant to catch | What happened |
|---|---|
| A list with unclear notes (agreement below 80%) | Never fired. Agreement was 93 to 100% |
| Too many no-fits (above 20%) | Never fired alone |
| One subject too large (above a third) | One fix round (dev-sonnet-2). The run still ended over-merged (9 subjects, over-merge 0.28) |
| The worst lump | nondev-sonnet-2 (7 subjects, 110 of 150 strict) passed with no fix round |
| Doubt flags (`trial_disagreed`) | 0 to 2 saves a run, 56% wrong. A useful signal, but tiny |

**What it cost:** 76 to 230 seconds a run, 20 to 40% of the run. It also uses an estimated 15 to 25% of the tokens: 60 of about 210 tag decisions, plus the fresh-context run's setup.

**Recommendation (D-L):** the list can be set without the trial, and the skill skips the trial on a first run.
- Shape is judged where the evidence is: on the whole catalog, after tagging (the consolidation round).
- The trial code stays, so a user can still ask for the trial, and FEATURE-036 records whether it is ever needed.
- When the trial runs, its share check is off. Its no-fit trigger rises from 20% to 40%, because a 20% trigger on catalogs with about 15% off-topic saves pushes the fix round to widen subjects and take those saves in.
- If 12 v4 runs show nothing lost without it, v5 removes the trial code (FU-050).

---

## 3. (b) Owner decisions

Approving Amendment 3 as drafted accepts every recommended option below. Each decision becomes a `D-0xx` row in `decisions.md` when it is recorded. The letters are working labels.

| # | Decision | Options | Recommended | Why |
|---|---|---|---|---|
| D-A | The floor | (1) f = max(3, min(20, ceil(3% of N))), keep floor max(3, ceil(f/2)); (2) 2% of N (f = 3 at 150, so it does not catch Opus's extras of 4 and 5); (3) a fixed 5 | (1) | Keeps every planted subject and catches the measured extras. It scales with N. The cap of 20 comes from literary warrant. Q15 checks it on a real catalog |
| D-B | Large subjects | (1) A split review above 6f, never a refusal, repeated after 1.5 times growth; (2) a fixed 20% cap that refuses; (3) a share relative to the run's own count; (4) no check | (1) | One interest may rightly dominate. (3) rewards lumping |
| D-C | Subject count | (1) A band computed from N, used as guidance and as a re-proposal trigger; (2) a fixed 8 to 15 flat list; (3) 8 to 15 at the top with narrower terms below | (1) now; (3) behind D-E's triggers | (2) forces broad lumps at scale |
| D-D | Re-organisation over time | (1) The ladder in 2.4, replacing FEATURE-012's quarter levels; (2) keep the quarter levels | (1) | One set of size rules everywhere |
| D-E | Hierarchy | (1) Flat now; two levels as FEATURE-037 behind triggers, with grouping-only broader terms; (2) two levels this week (12 to 16 hours, pushing out FEATURE-034, 035 and part of 033); (3) flat for good | (1) | Section 2.5 |
| D-F | Small subjects at consolidation | (1) Code retires them (logged, undoable) and their saves are re-tagged one by one; (2) code merges them into the nearest subject; (3) report only | (1) | (2) absorbs off-topic saves. (3) leaves the extras in place |
| D-G | Pass line | (1) Fair right of at least 85%, fair wrong of at most 10%, unsure of at most 15%, half of the fits-nothing saves caught; strict reported beside it; `unsure_2x` dropped, with a pooled unsure lift reported when there are at least 20 doubt saves; (2) keep strict | (1) | Strict punishes defensible granularity. `unsure_2x` misfires (FU-026) |
| D-H | Dead pages | (1) They leave unsure; the link state stays visible through `status` and search's status filter; (2) keep them | (1) | Their answers were about 90% right |
| D-I | Failed quotes | (1) Refused with the save's fields shown; resent once; a second failure is stored as unsure (`quote_failed`) under the named subject; (2) keep storing a sure no-fit | (1) | 88% of those no-fits were wrong |
| D-J | Catch-all names and placeholder wishes | (1) Refused when the agent or a run writes them; a user's own request is exempt; (2) a warning only | (1) | The owner: such names are "easy gateways" |
| D-K | Off-topic saves | (1) They stay "no subject fits"; the skill says never to create or widen a subject to hold leftovers; (2) allow a leftovers subject | (1) | 13% of wrong saves were absorbed off-topic saves |
| D-L | The trial | (1) Optional: the list is set without it, the skill skips it on a first run, its share check is off and its no-fit trigger is 40%; (2) keep it as a gate, without the share check; (3) delete the trial code now | (1) | Section 2.7. (3) waits for v4 evidence (FU-050) |
| D-M | Who sets thresholds | (1) Code computes the size values, with no agent flag; FEATURE-012's `counts --max-share` and `--max-near-empty` flags are removed; (2) keep the flags | (1) | A flag the agent can loosen is an easy way out |
| D-N | Evidence before proposing | (1) A whole-catalog titles view, plus a warning for subjects whose "not for" notes name each other; keep the 50-save sample; (2) a larger sample; (3) three proposals and a medoid pick now | (1) | Cheapest. (3) costs 5 to 8% more tokens and 2 to 4 more minutes (FU-044) |
| D-O | Answer key v2 | (1) Keys state their granularity rule (the smallest defensible subject, tolerated splits, and merges of declared pairs) and list the acceptable extra groups; (2) keep the keys | (1) | A fair test needs a stated rule |
| D-P | Verification spend | (1) Stage 1 (2 to 4M tokens) and stage 2 (about 25M tokens, caps of $192 in total) after the plan renewal, at a fixed concurrency of 6; (2) stage 1 only; (3) none | (1) | Section 6 |
| D-Q | Time | (1) Wall time is scored and reported, with the targets of 2.6; (2) report it only | (1) | The owner: "time is important" |
| D-R | README | (1) Rewrite it from the draft with review edits E1 to E19 and the 7 kept items, updated for FEATURE-013 and v4; FEATURE-036 fills in the measured table; (2) patch the old README | (1) | Patching went badly (owner) |

---

## 4. (c) Proposed Features, in `tasks.yml` v2 shape

**Placement.**
- FEATURE-031 and 036 belong to **EPIC-005** ("The subject method is proven before release"), because they are its test.
- FEATURE-032 to 035 form a new **EPIC-008**.
- FEATURE-011 is re-scoped where it stands.
- FEATURE-037 is a Backlog Feature under EPIC-008.
- Next free ids: FEATURE-031, TASK-077, FU-044, LL-002, DEV-001, MT-009.

**Dependency order:** 031 and 032 in parallel → 033 → 034 → 035 → 011 → 036.

**Lanes (D-011):**
- Lane A: 032 → 033 → 034 → 035.
- Lane B: 031, then 011's skill task once 033 has merged, then 036.

**Estimates:** 6 + 9 + 6 + 4 + 5 + 5 + 3 = **38 hours**, against about 34 hours of capacity.

**Cut line:** FEATURE-035 carries forward first (5 hours), which brings the week to 33 hours. FEATURE-034 carries next.
- 035 is upkeep-only, so the first-run verification does not need it.
- If 034 slips, FEATURE-036 measures without the titles view, and its record says so.

**What never carries:** 031, 032, 033, 011 and 036. They are the fix and its proof.

```yaml
  # ---- EPIC-005 additions (the method is proven before release) ----
      - id: FEATURE-031
        title: A fair known-answer test, with time
        type: Feature
        status: Backlog
        estimate: ~6h
        depends_on: []
        prd_link: Amendment 3 Change 7; FR-47 (amended), NFR-9 (amended), success metrics (amended); D-G, D-O, D-Q; FU-026, FU-040
        delivery_record: null
        completed_at: null
        outcome: The harness scores a run fairly (clean splits, declared merges and acceptable extra groups count as right), reports the strict score, the shape of the list, stability across runs, tokens and wall time, and launches every run in its own folder at a recorded concurrency.
        acceptance_criteria:
          - id: AC-001
            text: "`score` reports fair right, wrong and unsure next to the unchanged strict figures, a shape class for every run subject (match, clean child, declared merge, undeclared merge, fits-nothing extra, small, mixed), B-cubed F and the over-split and over-merge parts of variation of information; on the 12 rerun2 catalog copies, strict equals each run's existing score.json and fair equals the figures recorded in plan section 9."
            proof: [smoke]
            status: open
          - id: AC-002
            text: "The pass line is fair right >= 85%, fair wrong <= 10%, unsure <= 15% and half the fits-nothing saves caught; `unsure_2x` is no longer a pass rule; the answer key may state `granularity` (min_subject_saves, tolerated splits, declared merges) and `acceptable_extra_groups`, and a key without them still loads and scores as before."
            proof: [smoke]
            status: open
          - id: AC-003
            text: "A `stability` subcommand reads several score files and reports, per model and catalog, the subject-count spread, mean pairwise ARI, the medoid run, the pooled unsure lift (only with 20 or more doubt saves) and mean tokens and seconds."
            proof: [smoke]
            status: open
          - id: AC-004
            text: "`score` takes --started, --ended, --concurrency and --transcript and reports wall seconds, seconds per 100 saves, list-building, tagging and after-tagging seconds, concurrency, and tokens and cost from the transcript; harness/run-agent.sh gives each run its own working folder, home and catalog, sets the API keys empty, and with --dry-run does everything except start the agent."
            proof: [smoke]
            status: open
        test_plan:
          smoke:
            - Copy the 12 rerun2 run folders into test-fixtures/v4-rescore/, score each with the new flags, and compare strict with score.json, fair with plan section 9, and times with the phase table.
            - Run `stability` on the 12 new score files and compare ARI with plan section 9 (about 0.77 to 0.94).
            - Run harness/run-agent.sh --dry-run for one dev and one nondev run and list the folders and environment it set.
          manual: []
        risk_notes:
          - A tolerant score can flatter a run; strict stays reported and stays in the goal.
          - The keys live in git-ignored test-fixtures/, so key v2 is recorded by hash in the Feature record.
        tasks:
          - id: TASK-077
            title: Fair score, shape classes and pass line v2
            status: Backlog
            estimate: ~2.5h
            depends_on: []
            description: Add the fair rule, shape classes, B-cubed and the split VI parts to harness/score.ts; replace unsure_2x with a reported lift.
            done_when:
              - The 12 rerun2 copies score with strict unchanged and fair as recorded.
          - id: TASK-078
            title: Answer key v2
            status: Backlog
            estimate: ~1h
            depends_on: [TASK-077]
            description: Read optional `granularity` and `acceptable_extra_groups` in harness/test-catalog.ts; write them into both synthetic keys; correct the dev key's writer_model.
            done_when:
              - Both keys load; the dev shopping cluster scores as an acceptable extra in dev-opus-2.
          - id: TASK-079
            title: Stability report across runs
            status: Backlog
            estimate: ~1.5h
            depends_on: [TASK-077]
            description: Add per-save answers to the score JSON and a `stability` subcommand to harness/known-answer.ts.
            done_when:
              - The 12 rerun2 scores give the recorded ARI and medoids.
          - id: TASK-080
            title: Per-run launcher with time, tokens and concurrency
            status: Backlog
            estimate: ~1h
            depends_on: [TASK-077]
            description: Add harness/run-agent.sh and the time and transcript flags to `score`.
            done_when:
              - A dry run creates a separate folder per run; re-scoring a rerun2 run with its start, end and transcript gives the recorded seconds and tokens.

      - id: FEATURE-036
        title: Method v4 measured
        type: Feature
        status: Backlog
        estimate: ~3h plus runs
        depends_on: [FEATURE-031, FEATURE-032, FEATURE-033, FEATURE-011]
        prd_link: Amendment 3 Change 7; success metrics (amended); D-P; R-001; Q15
        delivery_record: null
        completed_at: null
        outcome: Method v4 is measured against the goal of plan section 1.3 on both synthetic catalogs with Sonnet and Opus, the results are recorded with the old runs re-scored beside them, and the README's measured table shows them.
        acceptance_criteria:
          - id: AC-001
            text: The 12 rerun2 runs are re-scored with the new scorer and recorded as the "before" row (0 tokens).
            proof: [smoke]
            status: open
          - id: AC-002
            text: Stage 1 (consolidation-only replays on copies of the 12 rerun2 catalogs) and stage 2 (3 full runs per model per catalog at concurrency 6, same prompt and flags as rerun2) are scored, and every target of plan section 1.3 is reported as met or missed with its figure.
            proof: [smoke, manual]
            status: open
          - id: AC-003
            text: The owner reads the final lists of the medoid runs and judges whether they make sense as subject lists.
            proof: [manual]
            status: open
          - id: AC-004
            text: The README's measured table shows the v4 figures, tokens and wall time per 100 saves, with the catalog size and concurrency.
            proof: [manual]
            status: open
        test_plan:
          smoke:
            - Run the stages with harness/run-agent.sh and score each run; run `stability` per group.
          manual:
            - The owner reads the medoid lists (MT-009) and the README table.
        risk_notes:
          - Paid use needs the owner's yes; the Claude plan ends 2026-12-23, so the runs wait for the renewal.
          - Three runs per group detect only large effects.
        tasks:
          - id: TASK-093
            title: Re-score the old runs and run stage 1
            status: Backlog
            estimate: ~1h plus 2 to 4M tokens
            depends_on: []
            description: Re-score the 12 rerun2 runs; replay consolidation on their copies with the v4 CLI and skill.
            done_when:
              - The before row and the stage 1 scores are in the Feature record.
          - id: TASK-094
            title: Stage 2 full runs
            status: Backlog
            estimate: ~1h plus about 25M tokens
            depends_on: [TASK-093]
            description: 12 full runs in two waves of 6, each wave 3 Opus and 3 Sonnet on one catalog.
            done_when:
              - Every run has a score with time and tokens, and every group has a stability report.
          - id: TASK-095
            title: Record results, the README table and the trial decision
            status: Backlog
            estimate: ~1h
            depends_on: [TASK-094]
            description: Record met and missed targets, fill the README table, and record whether the optional trial was used or missed (FU-050).
            done_when:
              - The Feature record and README carry the figures.

  # ---- EPIC-008 (new) ----
  - id: EPIC-008
    title: Subject lists keep their shape
    status: Backlog
    prd_link: Amendment 3 Changes 1 to 6 and 8; FR-48 to FR-51; FR-17, FR-21, FR-25 to FR-29, FR-31 (amended)
    goal: Code knows how big a subject and a list should be for the catalog in hand, closes the easy ways out of a real tagging decision, and keeps the list in shape as saves arrive, using one set of size rules from the first list to every later change.
    risk: Medium
    features:
      - id: FEATURE-032
        title: One size policy and the consolidation step
        type: Feature
        status: Backlog
        estimate: ~9h
        depends_on: []
        prd_link: Amendment 3 Changes 1, 2 and 4; FR-48, FR-49; FR-21, FR-25, FR-28 (amended); D-A to D-D, D-F, D-L, D-M; FU-040
        delivery_record: null
        completed_at: null
        outcome: Code computes the floor, keep floor, count band and split-review size from the catalog's size; after the first full tagging a consolidation step retires subjects below the floor and opens one split review for an outsized subject; the run cannot finish before that; and the list can be set without the trial.
        acceptance_criteria:
          - id: AC-001
            text: "`subjects counts` shows the floor, keep floor, band and split-review size for the catalog (5, 3, 6 to 12 and 30 at 150 saves; 12, 6, 7 to 13 and 72 at 394), and `propose` tells the band instead of the 20 to 60 warning; no command takes a flag for these values."
            proof: [smoke]
            status: open
          - id: AC-002
            text: "`subjects consolidate` refuses until no save waits to be tagged; then it retires every set subject below the floor (sure, topic and unsure saves counted), except one whose retirement the user undid and the last subject, logs each retirement as asked by the run, returns their saves to the queue, and `subjects undo` restores the newest."
            proof: [smoke]
            status: open
          - id: AC-003
            text: "When the largest subject holds more than 6 floors, consolidation opens one split review; a split sent through `subjects change` (a split may now carry no topic words) or `subjects consolidate --keep \"<reason>\"` closes it; the review does not reopen for that subject until it has grown 1.5 times."
            proof: [smoke]
            status: open
          - id: AC-004
            text: "`subjects digest --write` refuses with `consolidation_due` or `split_review_open` until the round after the newest list setting is done, and the digest reports the floor, the retirements, the split review and any kept reason."
            proof: [smoke]
            status: open
          - id: AC-005
            text: "`subjects set` sets a proposed list that passes the list rules when no trial was drawn (first list and re-proposal); a drawn trial still works, with its share check off and its no-fit trigger at 40%."
            proof: [smoke]
            status: open
        test_plan:
          smoke:
            - Plan section 5.2 smoke runs S1 to S6 on harness-loaded catalogs and rerun2 copies in test-fixtures/, with PRE_KOMPL_DB and PRE_KOMPL_HOME there and API keys empty.
          manual:
            - The owner reads the consolidate output and digest wording (MT-010).
        risk_notes:
          - At 394 saves the floor is 12; real small interests of 6 to 11 saves would be retired on the owner's catalog (Q15). Retirements are logged and undoable, and an undone one is kept for good.
          - Existing catalogs with a set list meet `consolidation_due` at their next digest.
        tasks:
          - id: TASK-081
            title: One size policy in code
            status: Backlog
            estimate: ~1.5h
            depends_on: []
            description: Add src/subject-size.ts and use it in propose's band text, counts, and add-wished's default minimum.
            done_when:
              - counts and propose show the policy values for 150 and 394 saves.
          - id: TASK-082
            title: Consolidation, retirement and the split review
            status: Backlog
            estimate: ~4h
            depends_on: [TASK-081]
            description: Add `subjects consolidate` (src/subject-shape.ts), let a split carry no topic words, and record the round.
            done_when:
              - Smoke S2 and S3 pass.
          - id: TASK-083
            title: The run cannot finish before consolidation
            status: Backlog
            estimate: ~2h
            depends_on: [TASK-082]
            description: Refuse `digest --write` until the round is done and show sizes, retirements and the review in counts and the digest.
            done_when:
              - Smoke S2 and S3 show the refusals and the digest lines.
          - id: TASK-084
            title: The list can be set without the trial
            status: Backlog
            estimate: ~1.5h
            depends_on: []
            description: Let `set` and the tag gate work with no trial, turn the trial's share check off and raise its no-fit trigger to 40%.
            done_when:
              - Smoke S4 passes.

      - id: FEATURE-033
        title: The easy ways out are closed
        type: Feature
        status: Backlog
        estimate: ~6h
        depends_on: [FEATURE-032]
        prd_link: Amendment 3 Change 3; FR-50; FR-26, FR-27 (amended); D-H, D-I, D-J, D-K
        delivery_record: null
        completed_at: null
        outcome: Catch-all subject names, placeholder wishes and weak quotes are refused when the agent or a run writes them, a failed quote is resent once and stored as unsure on the second failure, and dead pages no longer make a tag unsure.
        acceptance_criteria:
          - id: AC-001
            text: "`propose`, `add-wished` and corrections asked by the agent or a run refuse a name made of catch-all words (`generic_name`), such as \"Misc\", \"Other links\" or \"Personal admin\", and accept \"Household budgeting\"; the same rename asked by the user is applied."
            proof: [smoke]
            status: open
          - id: AC-002
            text: "A batch with a quote not found in the save's own text, or a quote of only stopwords and address parts, is refused with the save's fields and the longest matching words, and nothing is stored; when the same save fails again it is stored as unsure (`quote_failed`) under the named subject and shown apart in `search --subject`."
            proof: [smoke]
            status: open
          - id: AC-003
            text: "A no-fit tag with a placeholder wish (unknown, none, n/a, other, general, misc, the save's own site, fewer than 3 letters) is refused once, then stored with no wish."
            proof: [smoke]
            status: open
          - id: AC-004
            text: "A dead-link save with a found quote is stored with its subject, not unsure; thin text is still unsure; existing dead-page unsure tags are offered for retry by upkeep."
            proof: [smoke]
            status: open
        test_plan:
          smoke:
            - Plan section 5.3 smoke runs S1 to S5.
          manual: []
        risk_notes:
          - "`--asked-by user` is the agent's word; the exemption relies on it (FU-051)."
          - A resend doubles a refused batch's cost; agents that misquote often pay more, visibly.
        tasks:
          - id: TASK-085
            title: Catch-all names refused
            status: Backlog
            estimate: ~1.5h
            depends_on: []
            description: Add genericNameProblems to src/subject-list.ts and call it from propose, add-wished and agent or run corrections.
            done_when:
              - Smoke S1 passes.
          - id: TASK-086
            title: A failed or weak quote is refused once, then stored as unsure
            status: Backlog
            estimate: ~3h
            depends_on: []
            description: Strike memory, refusal with fields, the quote_failed reason and the weak-quote rule in `subjects tag`.
            done_when:
              - Smoke S2 passes.
          - id: TASK-087
            title: Placeholder wishes refused; dead pages leave unsure
            status: Backlog
            estimate: ~1.5h
            depends_on: [TASK-086]
            description: Placeholder-wish rule in `subjects tag`; remove the dead-page branch from thinEvidence.
            done_when:
              - Smoke S3 to S5 pass.

      - id: FEATURE-034
        title: Whole-catalog evidence before proposing
        type: Feature
        status: Backlog
        estimate: ~4h
        depends_on: [FEATURE-032]
        prd_link: Amendment 3 Change 5; FR-51; D-N
        delivery_record: null
        completed_at: null
        outcome: Before proposing, the agent can read every save's title, site and folder in one compact view, and `propose` warns when two subjects' "not for" notes name each other.
        acceptance_criteria:
          - id: AC-001
            text: "`subjects titles` prints one short line per save (short id, title cut to 80 characters, site, last folder), ordered by folder then title, with --limit (default 2,500) and --json, makes no network call, and records that it was read; the digest says whether the view was used."
            proof: [smoke]
            status: open
          - id: AC-002
            text: "`propose` stores the list and warns `mutual_not_for` for each pair of subjects whose \"not for\" notes name each other."
            proof: [smoke]
            status: open
        test_plan:
          smoke:
            - Plan section 5.4 smoke runs S1 to S3.
          manual: []
        risk_notes:
          - A long view at 2,000 or more saves costs about 26k tokens once.
        tasks:
          - id: TASK-088
            title: Whole-catalog titles view
            status: Backlog
            estimate: ~2.5h
            depends_on: []
            description: Add `subjects titles` in src/subject-sample.ts and its CLI wiring.
            done_when:
              - Smoke S1 and S2 pass.
          - id: TASK-089
            title: Warning for mutual "not for" notes
            status: Backlog
            estimate: ~1.5h
            depends_on: []
            description: Add the pair check to propose's warnings.
            done_when:
              - Smoke S3 passes.

      - id: FEATURE-035
        title: The list re-organises over time by the same rules
        type: Feature
        status: Backlog
        estimate: ~5h
        depends_on: [FEATURE-032]
        prd_link: Amendment 3 Change 6; FR-29, FR-31 (amended); D-D, D-M
        delivery_record: null
        completed_at: null
        outcome: Upkeep retires subjects below the keep floor and opens split reviews by the same size rules, the re-proposal flag follows the band and catalog growth instead of fixed quarters, and a full new proposal starts from a fresh build sample.
        acceptance_criteria:
          - id: AC-001
            text: "`subjects upkeep` retires a set subject below the keep floor at two runs in a row (kept rules unchanged) and opens a split review for a subject that passes 6 floors or 1.5 times its last reviewed size."
            proof: [smoke]
            status: open
          - id: AC-002
            text: "The re-proposal flag is set when the subject count is outside the band at two judged runs in a row, or when the catalog has at least doubled since the list was set; the quarter levels and the `--max-share` and `--max-near-empty` flags are gone."
            proof: [smoke]
            status: open
          - id: AC-003
            text: "`subjects sample --redraw` is allowed while the re-proposal flag is set or a re-proposal is open, adding a new build sample and keeping the old one."
            proof: [smoke]
            status: open
          - id: AC-004
            text: The skill's upkeep section teaches the keep floor, the split review and the re-proposal triggers.
            proof: [manual]
            status: open
        test_plan:
          smoke:
            - Plan section 5.5 smoke runs S1 to S4.
          manual:
            - Read the skill's upkeep section.
        risk_notes:
          - The growth trigger cannot be shown offline by adding saves; it is proven by calling the pure function with recorded figures.
        tasks:
          - id: TASK-090
            title: Upkeep uses the keep floor and the split review
            status: Backlog
            estimate: ~2h
            depends_on: []
            description: Change upkeep's empty rule to the keep floor and call the split-review trigger.
            done_when:
              - Smoke S1 and S2 pass.
          - id: TASK-091
            title: Re-proposal triggers from the band and growth
            status: Backlog
            estimate: ~2h
            depends_on: []
            description: Replace crossedLevels with the band and growth signals.
            done_when:
              - Smoke S3 passes.
          - id: TASK-092
            title: A fresh build sample for a full new proposal
            status: Backlog
            estimate: ~1h
            depends_on: []
            description: Allow the redraw under the flag and keep the old sample.
            done_when:
              - Smoke S4 passes.

      - id: FEATURE-037
        title: Two-level subjects
        type: Feature
        status: Backlog
        estimate: ~14h
        depends_on: [FEATURE-035]
        prd_link: Amendment 3, hierarchy deferral and triggers; FR-46; D-E
        delivery_record: null
        completed_at: null
        outcome: Opened only by a trigger (a real catalog's band top above 25, the same subject kept at two split reviews in a row or re-merged split siblings, or SKOS work starting); grouping-only broader terms, two levels, one broader term per subject.
        acceptance_criteria: []
        test_plan: { smoke: [], manual: [] }
        risk_notes:
          - A schema step on the owner's catalog; written in full at /breakdown when triggered.
        tasks: []
```

**The re-scoped FEATURE-011**: these lines replace its outcome, acceptance criteria and tasks in place; its id stays.

```yaml
      - id: FEATURE-011
        title: The skill and README teach method v4 and every subject command
        status: Ready  # becomes Backlog until /week-start picks it
        estimate: ~5h
        depends_on: [FEATURE-003, FEATURE-009, FEATURE-013, FEATURE-014, FEATURE-028, FEATURE-032, FEATURE-033]
        prd_link: PRD FR-17 (amended by Amendments 2 and 3), NFR-4; D-R; FU-020, FU-021, FU-023, FU-033, FU-037, FU-041
        outcome: The skill teaches any agent method v4 and every subject command that exists (corrections, subject search, imports and new words, upkeep, consolidation and the split review), and the README is rewritten from the reviewed draft for the built product, with no one user's words.
        acceptance_criteria:
          - id: AC-001
            text: Every command example in SKILL.md and subject-run.md runs as written on a harness-loaded catalog copy and returns what the skill says.
            proof: [smoke]
          - id: AC-002
            text: "The skill states, with numbers and an example on each side: off-topic saves stay \"no subject fits\"; never create or widen a subject to hold leftovers; no catch-all names; sizes come from `subjects counts`; consolidate after the first tagging and answer a split review; a refused quote is resent once from the save's own words; the trial is optional."
            proof: [manual]
          - id: AC-003
            text: The skill and the README contain none of one user's folder names or topics.
            proof: [smoke]
          - id: AC-004
            text: The README is the draft of D:/pre-kompl-wt/readme-draft/ with review edits E1 to E19 and the 7 kept items, corrected for FEATURE-013 (upkeep is built) and v4, and AGENTS.md's command list and code layout match the code.
            proof: [manual]
        tasks:
          - id: TASK-027
            title: The skill teaches method v4 and every subject command
            estimate: ~2.5h
            done_when:
              - Every subject command example runs as documented on a catalog copy.
          - id: TASK-028
            title: README from the draft, and the agent rules
            estimate: ~2.5h
            depends_on: [TASK-027]
            done_when:
              - README and AGENTS.md match the commands and code.
```

Moved out of FEATURE-011. /breakdown adds each item as one acceptance criterion of its own Feature, so the docs ship with the behaviour:
- facets: FEATURE-018 and 019;
- sync, including the old AC-002 "runs sync when the catalog is more than about 6 hours old": FEATURE-022;
- gap-filling: FEATURE-026;
- the upgrade text for re-fetching: FEATURE-026.

---

## 5. (d) Plans per Feature (M09 shape)

These rules apply to every Feature below:

- **Verification commands** (`.project/quality-policy.md`):
  - `npm run typecheck` while building;
  - smoke runs by hand on fresh copies in `test-fixtures/`;
  - the no-secrets read before each commit.
  - D-011: the reviewer, GitNexus `detect_changes` and the close type-check run once at week close. There is no test runner and no full suite. The "full suite" that week close runs is the type-check plus the reviewer.
- **Smoke environment for every run:**
  ```bash
  export PRE_KOMPL_DB="D:/pre-kompl/test-fixtures/v4-smoke/<name>/catalog.db"
  export PRE_KOMPL_HOME="D:/pre-kompl/test-fixtures/v4-smoke/<name>/home"
  export YOUTUBE_API_KEY= GITHUB_TOKEN= FIRECRAWL_API_KEY= FIRECRAWL_BUDGET=
  ```
  - Keys are set to empty, not unset, because `src/config.ts` loads the project `.env` for keys that are not set. The builder confirms that `loadEnvFile` does not override.
  - Catalogs come from `npx tsx --no-warnings harness/known-answer.ts load <catalog.json> <answer-key.json> --db test-fixtures/v4-smoke/<name>/catalog.db`, or from copies of `test-fixtures/f016-scores/rerun2/<run>/catalog.db*` (all three files).
  - Never the owner's catalog, except a fresh copy for read-only `counts` and `titles`.
- **Protected flows:**
  - never-drop;
  - the owner's catalog is never written;
  - upgrade with a backup (no schema step in this plan);
  - no network in search;
  - no LLM inside (NFR-1);
  - every automatic change is logged and undoable (NFR-7).
- **Line budget rule** (quality-policy): verification lines stay well under half of new product lines across the week. Product lines across 032 to 035 come to about 790 to 850. Harness lines come to about 280 to 310 (about 36%).

### 5.1 FEATURE-031: A fair known-answer test, with time (harness only)

**Target.** A fair, shape-aware, time-aware score for any finished run, and a per-run launcher. Branches: `feature-FEATURE-031-fair-test` off the week-03 branch.

**Scope.**
- **In:**
  - `harness/score.ts`, `harness/test-catalog.ts` and `harness/known-answer.ts`;
  - the new `harness/run-agent.sh`;
  - `harness/README.md`;
  - key v2 edits to `test-fixtures/f016-scores/catalog-{dev,nondev}/answer-key.json` (git-ignored).
- **Out:** product code; new catalogs; model runs.

**Baseline.** The rerun2 `score.json` files (strict right 110 to 133), and the fair, ARI and phase figures in section 9.

**Evidence.** `harness/score.ts` has:
- `scoreRun` at `:60-127`;
- `score` at `:129-230`, with the strict two-way mapping at `:144-163` and the pass-line object at `:189-195`;
- `formatScore` at `:232`.

`harness/test-catalog.ts` reads the key in `readTestCatalog` at `:126-190` (`writer_model`, `subjects`, `saves`, optional `notes`). `harness/known-answer.ts` (82 lines) dispatches `load`, `score` and `silver`. The formulas to port are in `D:/pre-kompl-wt/taxonomy-research/rescore/rescore.mjs`:
- strict at `:73-76`;
- B-cubed, VI and ARI at `:77-120`;
- the medoid at `:120-137`.

**Surface map and design.**

1. **Fair rule** (score.ts, new helper next to the strict mapping, after `:163`). Take each run subject R with its sure tags, and T1 and T2 as the two planted labels holding the most of R's saves.
   - Strict-right stays right.
   - **Clean child:**
     - Conditions: T1 is not FITS NOTHING, at least 90% of R's saves are from T1, R holds at least `granularity.min_subject_saves` saves (default 5 for these keys), and R is not T1's strict partner.
     - Result: R's T1 saves count as right.
   - **Declared merge:**
     - Conditions: T1 and T2 are a pair in `notes.overlapping_pairs`, and at least 90% of R's saves come from T1 and T2 together.
     - Result: R's T1 and T2 saves count as right.
   - **Acceptable extra:**
     - Conditions: at least 90% of R's saves are FITS NOTHING, and they cover at least 80% of one `acceptable_extra_groups[].saves` list. R holds at least the minimum.
     - Result: those saves count as right, and as caught fits-nothing saves.
   - Everything else scores as it does today.
   - **Why 90%:** a clean part, not a mixed bag.
   - **Why the minimum:** a 2-save child is not a defensible subject.
   - **Why only declared pairs:** the key's author named those pairs as the overlapping ones. An undeclared merge stays wrong in both scores.
2. **Shape classes** per run subject: `match`, `clean_child`, `declared_merge`, `undeclared_merge`, `fn_extra` (acceptable or absorbing), `small`, `mixed`. Plus B-cubed F (no-fit saves as singletons) and VI split into over-split H(run|key) and over-merge H(key|run).
3. **Pass line v2** (replaces `:189-195`): `fair_right_85`, `fair_wrong_10`, `unsure_15` and `fit_nothing_half`, the last counting acceptable extras as caught.
   - The strict figures stay in the output under `strict`.
   - `unsure_2x` is removed from the pass line. The per-run lift stays as a reported figure. FU-026 closes.
4. **Key v2** (test-catalog.ts `:126-190`):
   - optional `granularity: { rule: string, min_subject_saves: number, tolerate_clean_splits: true, tolerate_declared_merges: true }`;
   - optional `acceptable_extra_groups: [{ name, saves: string[] }]`, validated against the key's FITS NOTHING saves.
   - In the dev key: add the shopping cluster of 5 saves (from dev-opus-2), and set `writer_model` to the true writer (DeepSeek Flash, D-016).
   - The nondev key gains only `granularity`, unless a fits-nothing cluster of 5 or more is found in the rerun2 lists.
5. **Stability** (known-answer.ts, new `stability <score.json...> [--json]`):
   - score JSON gains `answers: [{save, answer}]`;
   - runs are grouped by `agent` label and catalog;
   - reported: the count spread, mean pairwise ARI (no-fit as one cluster, as in rescore.mjs), the medoid (highest mean ARI), the pooled unsure lift only when the pooled doubt saves number 20 or more, and mean tokens and seconds.
6. **Time and tokens** (score flags):
   - `--started <epoch s> --ended <epoch s> --concurrency <n> --transcript <stream-json file>`;
   - phases come from the catalog: the first `samples.created_at` (build), the first `subject_changes.changed_at` with action `list_set`, the minimum and maximum `tag_batch`, the consolidation record when present, and the digest meta `written_at`;
   - output: `time: { wall_s, per_100_saves_s, list_building_s, tagging_s, after_tagging_s, concurrency }`;
   - tokens and cost come from the transcript's `result` event `usage` and `total_cost_usd`. Checked tonight: dev-opus-3 gives 56 + 41,389 + 2,155,628 + 155,328 = 2,352,401, equal to its score.json;
   - `--tokens` stays for agents without a transcript.
7. **`harness/run-agent.sh`** (new, about 70 lines). It is a new harness file because:
   - the rerun2 launcher lives only in a git-ignored folder;
   - it ran every run in one shared working folder (G9: parallel runs could see each other's files);
   - it recorded no concurrency.

   What it does:
   - **Arguments:** `<dev|nondev> <opus|sonnet> <label> <out-dir under test-fixtures/> [--from <catalog copy>] [--prompt <text>] [--dry-run]`. `RUN_CONCURRENCY` is required.
   - **Folders:** it makes `<out>/<label>/{work,home}`, copies `skills/pre-kompl-search/` into `work/.claude/skills/`, and puts the repository `bin/` on PATH.
   - **Catalog:** it loads the catalog with `known-answer.ts load`, or copies `--from`.
   - **Environment:** it sets PRE_KOMPL_DB and PRE_KOMPL_HOME, sets the API keys empty, and unsets `ANTHROPIC_API_KEY`.
   - **The run:** it writes `start.txt`, `end.txt` and `concurrency.txt`, and runs `claude -p` with rerun2's prompt and flags (copied from `run-session.sh`: Opus `--effort xhigh --max-budget-usd 20`, Sonnet `--max-budget-usd 12`, `timeout 3600`).
   - **Scoring:** it then scores with the time and transcript flags.
   - **`--dry-run`:** prints the claude command instead of running it.

**Task-ordered steps.** TASK-077 → 078 → 079 → 080, as in the YAML.
- **Proof** for each: the smoke run named in its done_when.
- **Rollback:** revert the harness files. The keys are restored from the copies the builder makes in `test-fixtures/f016-scores/keys-v1/` before editing.

**Test Plan.**
- **Smoke per AC:**
  - AC-001 and AC-002: re-score the 12 copies (`test-fixtures/v4-rescore/<run>/`). Strict must equal score.json, and fair must equal section 9's table (dev-opus-2 130, dev-opus-3 129, dev-opus-4 123, dev-sonnet-2 140, dev-sonnet-3 134, dev-sonnet-4 134, nondev-opus 129, 129 and 127, nondev-sonnet 137, 135 and 136). That table was computed before the acceptable-extra rule. With key v2, dev-opus-2 may gain up to 5, and the builder records it.
  - AC-003: `stability` over the 12; ARI means as in section 9.
  - AC-004: re-score dev-opus-3 with its start, end and transcript, giving wall 447 s, list building 288 s, tagging 134 s and tokens 2,352,401. Then run `run-agent.sh --dry-run` twice.
- **Tests to write:** none. There is no test runner (AGENTS.md).
- **New harness files:** `harness/run-agent.sh`, for the reasons above.
- **Manual checks:** none. **Not tested:** a real model run (FEATURE-036).
- **Budget:** about 280 to 310 verification lines (score.ts +150 to 170, test-catalog.ts +20, known-answer.ts +40, run-agent.sh about 70); 0 product lines.

**Risks and escape hatches.**
- **The fair rule flatters a run.** Strict stays in the output and in the goal, and merges are tolerated only for declared pairs.
- **Key edits are not versioned.** Record SHA-256 hashes of both keys in the Feature record. FU-049 asks whether the synthetic catalogs, which hold no personal data, should move into the repository.
- **The transcript's event shape changes.** Fall back to `--tokens`.

**Reviewer attention.**
- Check that the fair rule matches section 9's numbers before trusting any v4 figure.
- Check that `run-agent.sh` never points at `~/.pre-kompl` or the owner's catalog.

### 5.2 FEATURE-032: One size policy and the consolidation step

**Target.** As the YAML states. Branch: `feature-FEATURE-032-size-policy`.

**Scope.**
- **In:**
  - the new `src/subject-size.ts` and `src/subject-shape.ts`;
  - changes to `subject-list.ts`, `subject-corrections.ts`, `subject-digest.ts`, `subject-trial.ts`, `subject-tagging.ts`, `subject-upkeep.ts` and `cli.ts`.
- **Out:** upkeep's retirement rule and the re-proposal triggers (FEATURE-035); refusals (033); the skill (011).

**Baseline.** In rerun2, Opus lists end with 1 to 5 subjects below 5 saves, and Sonnet lists with lumps of 33 to 36 saves. `propose` warns below 20 on every run. The trial gates every first list.

**Evidence (code).**
- **Size constants:** `LIST_SIZE_MIN/MAX` at `src/subject-list.ts:17-20`. The warning sits in `storeProposal` at `:306-310` and `withSizeWarning` at `:326-332`.
- **Counts:** `catalogCounts` at `src/subject-digest.ts:106-136`. Near-empty means 1 or fewer (`:122`), and the digest says "Every subject has at least 2 saves" at `:305`.
- **Digest:** `cmdSubjectsDigest` at `:511`.
- **Upkeep:** its retire loop calls `applyChanges([{action:"retire"}], "run")` at `src/subject-upkeep.ts:303-330`, with the kept rules `kept_after_undo` and `last_subject`. `cmdSubjectsAddWished` defaults to `DEFAULT_MIN_SAVES` (3) at `:183`.
- **Corrections:** the split at `src/subject-corrections.ts:280-318` refuses an empty `variants` (`:282-284`). `followTags` at `:344-376` returns a split or retired subject's live tags to the queue. `applyChanges` is at `:446`.
- **Trial:**
  - constants at `src/subject-trial.ts:32-36`;
  - `thresholdsFrom` at `:309-315`, where a null maxShare means "a third";
  - `crossedThresholds` at `:212`;
  - `setList(db, sampleId, ...)` at `:244`;
  - `cmdSubjectsSet` at `:810-857`, which refuses `no_trial` at `:836-837` and needs a trial for a re-proposal at `:823-824`.
- **Tag gate:** `tagGate` at `src/subject-tagging.ts:29-52` refuses `no_trial`.
- **CLI:** the `subjects` commands sit in `src/cli.ts:69-290`; `counts` at `:241`, `digest` at `:251`.

**GitNexus.**
- **Index state:** the index is stale. It was built at `5d63770` (FEATURE-006); HEAD is `23f0eb8`.
- **Impact results:**
  - `checkListRules`: upstream risk LOW, through `cmdSubjectsPropose` and `listProblems` (corrections).
  - `catalogCounts`: risk HIGH, through `writeDigest`, `cmdSubjectsCounts` and `cmdSubjectsDigest`.
- **Grep fallback for the FEATURE-010 and 013 code the index lacks:**
  - `catalogCounts` is also called by `subject-upkeep.ts:22,299`;
  - `applyChanges` by `subject-upkeep.ts:322`;
  - `listProblems` by `subject-import.ts:181` and `subject-reproposal.ts:347`;
  - `tagGate` by the digest (`:216`, `:475`, `:522`, `:538`), tagging (`:402`, `:467`, `:575`) and upkeep (`:108`, `:194`, `:288`);
  - `setList` from corrections (`:109`, `:129`, `:541`) and tagging (`:56`, `:70`, `:717`).
- **Re-check trigger:** before editing `catalogCounts`, `tagGate` or `setList`, the builder runs `gitnexus analyze --index-only` in the Feature worktree, then `impact` upstream.

**Design.**
1. **`src/subject-size.ts`** (pure, about 50 lines):
   - `sizePolicy(n: number): { saves, floor, keepFloor, band: { low, high }, splitAbove }`, with the formulas of 2.2 (round half up for the band);
   - `catalogSaves(db)` returns `saveSubjectStates(db).size`;
   - a comment carries the literary-warrant reason.
2. **`propose`:** remove `LIST_SIZE_MIN/MAX`. Both warning sites print `"<n> subjects; for <N> saves the method aims at <low> to <high> (each subject at least <floor> saves). The list is stored."`
3. **`counts`:** adds `size: sizePolicy(...)` to the JSON and text, and lists subjects below the floor in place of "0 or 1 save". `near_empty` is kept in the JSON for one release, holding the below-floor list.
4. **`src/subject-shape.ts`** (about 170 lines), `cmdSubjectsConsolidate({ keep?, json? })`:
   - **Gate:** `tagGate(db) === null`, no open re-proposal, and `catalogCounts(db).not_yet_tagged === 0`. Otherwise it refuses `tagging_not_done` or `list_not_set`.
   - **Sizes:** each subject's size is its `per_subject` saves plus its live unsure tags (the same query as upkeep's `unsureHeld`, as counts).
   - **Retirement:** subjects below the floor retire, smallest first, through `applyChanges(db, [{action: "retire", subject}], "run")`. The kept rules are those of `subject-upkeep.ts:313-321`.
   - **Split review:** for the largest remaining subject above `splitAbove`, unless meta shows it was reviewed at a size of at least two thirds of its current size, write meta `subject_split_review = { subject_id, name, saves, opened_at, list_set_change_id, state: "open" }`.
   - **Closing the review:**
     - **(a) By a split.** A `split` change with `subject_id` equal to the reviewed subject and `changed_at >= opened_at` closes it, computed when read.
     - **(b) By `--keep "<reason>"`.** The reason must have at least 20 characters, and the review is stored as `kept` with its reason.
   - **Round record:** meta `subject_consolidation = { list_set_change_id, at, saves, floor, retired: [...], kept: [...], split_review, wishes_at_floor: [...] }`, where `wishes_at_floor` comes from `liveWishes` grouped by exact wish text and is a pointer to `subjects wishes`.
   - **Output:** the next step, in plain words: re-tag the returned saves with `subjects queue`, answer the split review, or add wish groups at the floor with `add-wished`.
   - **Repeat runs:** consolidation may run again and is idempotent.
5. **A split with no words** (corrections `:282-284`):
   - accept a missing or empty `variants`: the new subject is created with no groups, and `guard` receives an empty list;
   - the log row carries `words: []`;
   - `followTags` already returns the parent's tags.
6. **Digest gate** (`cmdSubjectsDigest` `--write`):
   - **Refusal rules:**
     - `consolidation_due`: the list is set, no save is untagged, and no `subject_consolidation` record exists for the newest `list_set`;
     - `split_review_open`: a split review is still open.
   - **Digest lines:** floor and band, the retirements in this round, and the split review state or the kept reason. These replace "Every subject has at least 2 saves" (`:305`).
7. **Trial optional (D-L)**:
   - `setList` accepts `sampleId: string | null` and writes `trial: null` in the `list_set` row;
   - `cmdSubjectsSet` sets a proposed list with no trial drawn, for the first list and for an open re-proposal;
   - `tagGate` returns `list_not_set` ("set it with `pre-kompl subjects set`; the trial is optional") when no list is set and no trial is drawn;
   - `DEFAULT_MAX_NO_FIT` becomes 40;
   - `crossedThresholds` skips the share test when maxShare is null, which is the default;
   - the digest's test line reads "The list was set without a trial." when `trial` is null.
   - `trialDisagreed` already returns an empty set when `setListTrial` is null (`subject-tagging.ts:68-76`).
8. **`add-wished`:** its default minimum becomes `sizePolicy(catalogSaves(db)).floor` (`subject-upkeep.ts:183`). The `wishes` listing marks groups at the floor.
9. **CLI:** `subjects consolidate [--keep <reason>] [--json]`, after `counts` and `digest` (`cli.ts:241-263`).

**Task-ordered steps.**

| Task | Change | Proof | Rollback |
|---|---|---|---|
| TASK-081 | 1, 2, 3 and 8 | S1 and S5 | Revert the module and its imports |
| TASK-082 | 4, 5 and 9 | S2 and S3 | Revert `subject-shape.ts`, the split change and the CLI line |
| TASK-083 | 6 | S2 and S3 | Revert the digest change |
| TASK-084 | 7 | S4 | Revert the trial and gate changes |

Precision policy: no schema step. Meta keys are new rows, and old catalogs read as "no record".

**Test Plan** (smoke runs in `test-fixtures/v4-smoke/`, using the environment above):

**S1. The policy values.**
- On a harness-loaded dev catalog (150 saves), `subjects counts --json` shows floor 5, keep 3, band 6 to 12, split above 30.
- `npx tsx --no-warnings -e "import('./src/subject-size.ts').then(m=>[60,394,1000,2000,5000].forEach(n=>console.log(n, JSON.stringify(m.sizePolicy(n)))))"` matches the table in 2.2.

**S2. Small subjects retire (a dev-opus-4 copy, 16 subjects, 5 small).**
1. `subjects digest --write` refuses with `consolidation_due`.
2. `subjects consolidate --json` retires every subject below 5 and returns their saves to the queue (`subjects queue --json` lists them).
3. `subjects log` shows the retire rows asked by the run.
4. `subjects undo` restores the newest one, and a second `consolidate` keeps it as `kept_after_undo`.

**S3. The split review (a nondev-sonnet-2 copy, with a lump above 30).**
1. `consolidate` opens a review on the largest subject.
2. `digest --write` refuses with `split_review_open`.
3. A `subjects change` file with two splits carrying no `variants` closes the review, and the parent's saves are in the queue.
4. On a second copy, `consolidate --keep "Weeknight cooking and baking are one interest for this person"` closes the review, and `digest --write` then shows the kept reason.

**S4. A list set without the trial.**
1. Harness-load a fresh nondev catalog. Run `gather`, `sample`, and `summaries` from a hand-written file.
2. Run `propose` on a 6-subject list written by hand, then `subjects set`. The list is set with no trial.
3. `subjects queue` hands out a batch.
4. On another copy, draw a trial: `trial-tags` crossing a third no longer opens a fix round, and no-fit at 30% does not either.

**S5. The owner's catalog size.**
- On a fresh copy of the owner's catalog (the quality-policy copy steps), the read-only `subjects counts` shows floor 12, keep 6 and band 7 to 13 for 394 saves.
- Nothing is written.

**S6.** `npm run typecheck` exits 0.

**Other parts of the test plan.**
- **Tests to write:** none.
- **New harness files:** none.
- **Manual check (MT-010):** the owner reads the consolidate and digest wording at week close.
- **Not tested:** the agent's behaviour (FEATURE-036).
- **Budget:** about 350 to 380 product lines; 0 verification lines.

**Risks and escape hatches.**
- **The floor retires real interests (Q15).** Retirement is undoable, and an undone retirement is kept for good. The formula is one line in `subject-size.ts`.
- **Existing catalogs meet `consolidation_due`.** This is intended: the old list is checked once. The digest's refusal message says why.
- **A "keep" becomes the new easy way out.** The reason is shown in the digest, the harness counts keeps (FEATURE-036), and the review reopens at 1.5 times the size.
- **Retire churn.** The keep floor applies at upkeep, not at the first consolidation.

**Reviewer attention.**
- Check that the floor counts unsure tags (the planted 6-save subjects must survive).
- Check that `followTags` runs for "run" retirements inside the same transaction.
- Check that the digest gate never blocks a catalog whose list is not set.
- Check that `syncSubjectFts` is called by the paths that write subjects (`applyChanges` already does).

### 5.3 FEATURE-033: The easy ways out are closed

**Target, scope, branch.** As the YAML states. Branch: `feature-FEATURE-033-escape-hatches`.

**Baseline.**
- 88% of the no-fits stored after a failed quote were wrong.
- Every run has 5 dead pages marked unsure.
- "Personal admin" and "Household errands" were seen as subject names, and "Unknown" as a wish.
- `addressText` (`src/subject-checks.ts:116-130`) puts the host in the searchable text, so a quote of "com" or "github" passes `checkQuote` (`:101-111`) for any web or GitHub save. This hole has not been measured, and it is cheap to close.

**Evidence.**
- **The checks** (`src/subject-checks.ts`):
  - `QUOTE_MIN_CHARS` at `:18`, `DEAD_PAGE_REASONS` at `:28`;
  - `thinEvidence` at `:138-143` returns `dead_page` first;
  - `checkTag` at `:163-191` turns a failed quote into `no_fit`, with the named subject as the wish.
- **The tag command** (`src/subject-tagging.ts`):
  - `cmdSubjectsTag` at `:565`;
  - the parse refuses a missing wish (`missing_wish`, `:645-646`);
  - `checkTag` is called at `:659`, and the `trial_disagreed` override follows at `:661-667`;
  - the result lines are at `:766-770`.
- **Where unsure reasons live:** they are stored in the `tag_batch` change row's JSON, not in a column (`unsureReasons` at `:382-390`, `parseBatchRow`), so a new reason needs no schema step.
- **Name checks:** `checkListRules` (`subject-list.ts:77-195`) is also called for existing lists, by `listProblems` (corrections `:128`), `subject-import.ts:181` and `subject-reproposal.ts:347`. A name rule placed inside it would block a user's existing list, so the new rule stays separate.
- **GitNexus:** `checkTag` upstream (LOW) is the `results` functions in `subject-tagging.ts` and `subject-trial.ts`. `thinEvidence` upstream is only `checkTag`.

**Design.**

1. **Catch-all names.** `genericNameProblems(names: string[]): ListProblem[]` goes in `subject-list.ts`.
   - Words are normalized with `norm`. A name is refused (`generic_name`) when either of these is true:
     - **(a) It has a word from the always-generic list.** The list: misc, miscellaneous, other, others, general, generic, various, assorted, uncategorized, uncategorised, unsorted, random, stuff, things, leftovers, everything, etc.
     - **(b) Every word comes from the weak list, ignoring "and" and "&".** The list: personal, admin, administration, errands, life, lifestyle, reference, resources, links, interests, hobbies, topics, more, everyday, daily, notes, bookmarks, saved, saves, reading, useful, tools, info, information, list, stuff.
   - **Where it is called:**
     - `cmdSubjectsPropose`, for new proposals, fix rounds and re-proposals;
     - `cmdSubjectsAddWished`;
     - `applyChanges` for the actions that write a name (`rename`, `split`, `add`), when `askedBy` is not `user`.
   - Two-sided examples go in the message: "Household budgeting" is accepted; "Household stuff" is refused.
2. **Quote resend** (in `cmdSubjectsTag`, after `checkTag`):
   - A failed check (`quote_not_found` or `quote_only_in_folder`) or a weak quote (`weakQuote`: every word is a stopword, or a host label from the save's own address, or one of www, com, org, net, io, http, https) is handled by strike count.
   - **First failure:** the save has no strike in meta `subject_quote_strikes`. The command collects the problem `quote_not_found` or `quote_too_weak`, with:
     - the save's title, description, address text and video tags, each cut to 200 characters;
     - the longest run of the quote's words found in them.
   - **Second failure:** the save has one strike. It is stored with `outcome = 'unsure'`, `subject_id` = the named subject and `unsure_reason = 'quote_failed'`.
   - **If any problem was collected,** the whole batch is refused (nothing stored), and the strikes are written.
   - **When a batch is stored,** the strikes of its saves are cleared.
   - Re-tags and retries go through `subjects tag` too. The builder confirms this for `--retag`.
3. **Placeholder wishes** (parse, next to `missing_wish`):
   - A wish is a placeholder when it is unknown, none, n/a, na, other, general, misc, "video unknown", or the save's own host without `www.` and the top-level domain, or when it has fewer than 3 letters.
   - **First time:** `placeholder_wish` is added to the same strike memory, and the batch is refused.
   - **Second time:** the save is stored as no-fit with `wish = null`, and the result line says so.
4. **Dead pages:**
   - `thinEvidence` drops its first branch, and `DEAD_PAGE_REASONS` is removed;
   - `UnsureReason` becomes `"thin_text" | "quote_failed"`, with `"dead_page"` kept in the readers' type only, so old batch rows still print;
   - new result lines: `quote_failed`, and a refusal line;
   - the review readers (`:873`, `:912`) print stored reasons as they are;
   - the trial path (`subject-trial.ts:640-690`) keeps today's behaviour for trial evidence, and is noted in the code comment.
5. **Off-topic saves (D-K):** no product code beyond 1 and 3. The skill teaches it (FEATURE-011).

**Task-ordered steps.**

| Task | Change | Proof | Rollback |
|---|---|---|---|
| TASK-085 | 1 | S1 | Revert one function and three calls |
| TASK-086 | 2 | S2 | Revert the tag-command block; the meta key is harmless |
| TASK-087 | 3 and 4 | S3, S4 and S5 | Revert |

**Test Plan.**

**S1. Catch-all names.**
1. A proposal with "Misc reading" and "Personal admin" is refused with `generic_name`.
2. "Household budgeting" passes.
3. `add-wished` with "Other" is refused.
4. A `subjects change` rename to "Misc" with `--asked-by user` is applied, while `--asked-by agent` is refused.

**S2. Quote resend (a rerun2 copy).**
1. `subjects undo-batch <last batch>` returns 50 saves.
2. Send a batch whose save X quotes words absent from its text. The batch is refused, the message shows X's fields, and nothing is stored (`subjects counts` is unchanged).
3. Resend with the same quote. The batch is stored, X is unsure with `quote_failed` under the named subject, and `search --subject "<name>" --json` lists X in `unsure_items`.
4. A quote of "com" is refused as `quote_too_weak`.

**S3. Placeholder wish.** A no-fit with wish "Unknown" is refused, then stored with no wish on the resend.

**S4. Dead pages.** A dead-link save (`partial / dead_link`) with a found quote is stored as a subject. A save with a 10-letter title is still unsure (`thin_text`).

**S5. Retry offer.** On a rerun2 copy with a set list, `subjects upkeep --json` shows the old dead-page unsure saves in the retag or retry offer.

**S6.** `npm run typecheck`.

**Other parts of the test plan.**
- **Tests:** none.
- **New harness files:** none.
- **Manual:** none.
- **Not tested:** how often agents trigger resends (FEATURE-036 counts it from transcripts).
- **Budget:** about 180 to 200 product lines.

**Risks and escape hatches.**
- **Word lists over-refuse.** They are two constants, and the refusal names the word.
- **The `--asked-by user` exemption is the agent's word** (FU-051).
- **The strike memory never clears** if the agent abandons a batch. A later stored batch clears its saves, and stale strikes only make one save's next failure an unsure.
- **Weak-quote false positives.** "github" is weak only if the whole quote is host labels or stopwords.

**Reviewer attention.**
- Check that nothing is stored on a refused batch (one transaction).
- Check that `quote_failed` unsure tags keep `subject_id`, so search shows them apart (`subjectLinksSql`, `src/db.ts:461-480`, includes unsure tags on set subjects).
- Check the never-drop rule: every save sent ends as stored or refused, never silently skipped.

### 5.4 FEATURE-034: Whole-catalog evidence before proposing

**Target, scope, branch.** As the YAML states. Branch: `feature-FEATURE-034-titles-view`.

**Baseline.**
- The agent sees only 50 summaries before proposing (`DEFAULT_BUILD_SAMPLE_SIZE`, `src/subject-sample.ts:16`). The sample cannot tell a 5-save cluster from a 6-save subject (methods 1.3).
- Opus splits planted subjects into pairs whose "not for" notes name each other. This happened in about 8 cases tonight. A mutual-mention check catches about 6 of them, and costs 0 tokens unless it fires.

**Evidence.**
- `subject-sample.ts`:
  - `loadCandidates` and `folderPaths` (used by `drawSample` `:120`) already read titles, sites and folders;
  - `cmdSubjectsSample` is at `:226`.
- `cmdSubjectsPropose` is at `subject-list.ts:335-437`.
- GitNexus has no upstream risk for a new command.

**Design.**
1. **`cmdSubjectsTitles({ limit?, json? })`** in `subject-sample.ts`:
   - One line per save: `<short id> | <title cut to 80> | <site> | <last folder>`.
   - Order: by folder path, then title.
   - Saves covered by topic words are marked `[topic]`.
   - `--limit` defaults to 2,500 (about 13 tokens a line, so about 32k tokens at the cap). Above the cap, it prints how many were left out and in which folders.
   - It writes meta `subject_titles_viewed_at`, and the digest prints "Whole-catalog titles view: used / not used".
   - It makes no network call (read-only queries).
   - The CLI entry is `subjects titles [--limit n] [--json]`.
2. **Mutual "not for" warning** (in `cmdSubjectsPropose`, after the rules):
   - For each pair of subjects A and B, check whether every normalized word of B's name of 3 or more letters appears in A's "not for" note, and the same the other way round.
   - When both hold, warn `mutual_not_for`: `"A" and "B" each exclude the other; if their saves are one interest, merge them`.
   - It is a warning only, and the list is stored.

**Steps.** TASK-088 is change 1, proved by S1 and S2. TASK-089 is change 2, proved by S3. Rollback for each: revert.

**Test Plan.**
- **S1:** `subjects titles` on a harness-loaded dev catalog prints 150 lines in folder order; `--json` parses; the run takes under 2 seconds with keys empty.
- **S2:** on a fresh copy of the owner's catalog, read-only apart from the meta row, so use the copy: 394 lines and no network.
- **S3:** a proposal with "CSS" (not for: JavaScript) and "JavaScript" (not for: CSS) is stored with the `mutual_not_for` warning.
- **S4:** `npm run typecheck`.

**Other parts of the test plan.**
- **Tests:** none.
- **Manual:** none.
- **Budget:** about 110 to 125 product lines.

**Risks.**
- **Over-reading at large N.** The cap, and the skill says to read the view once.
- **The warning invites a merge that is wrong.** It is advice, and the split review and the floor still apply.

**Reviewer attention.** Titles may hold personal words. The view only prints the user's own data, locally.

### 5.5 FEATURE-035: The list re-organises over time by the same rules

**Target, scope, branch.** As the YAML states. Branch: `feature-FEATURE-035-reorganise`. It is the first to carry forward.

**Evidence.**
- **Upkeep:** `cmdSubjectsUpkeep` (`src/subject-upkeep.ts:283-350`) records `empty` per run in meta `RUNS_KEY`, retires subjects empty at two runs in a row, and builds the checklist at `:336-346`.
- **The digest's re-proposal flag:**
  - `crossedLevels` at `:139-164` (quarter levels);
  - `judgeReproposal` at `:213-236`, which is sticky, sets once and is cleared only by a stored proposal;
  - `writeDigest` and `cmdSubjectsCounts` call it at `:355-357` and `:478-480`.
- **The sample:** `cmdSubjectsSample` refuses a redraw once any subject exists (`src/subject-sample.ts:248-252`). `findBuildSample` (`:145`) picks the newest, and the re-proposal uses it.

**Design.**
1. **Upkeep:**
   - `small` = per-subject saves (sure + topic + unsure) below `keepFloor`; it replaces `empty`;
   - the run record gains `small`, and reading an old record treats `empty` as `small`;
   - after retirement, call `maybeOpenSplitReview(db, policy)` from `subject-shape.ts`;
   - the checklist gains `split_review`.
2. **Re-proposal signals:** `reorgSignals(counts, policy, history)` replaces `crossedLevels`. It returns:
   - `count_outside_band`, when the subject count is outside the band at this and the previous judged run (the history is kept in meta `subject_reorg_history`, last 5);
   - `catalog_doubled`, when N is at least 2 times the `saves` in the consolidation record for the newest `list_set` (old catalogs without a record count as "not judged");
   - `judgeReproposal` keeps its sticky behaviour;
   - the `--max-share` and `--max-near-empty` options and the `Levels` type are removed (D-M).
3. **Sample redraw:** allowed when `reproposalFlag(db).set` or `openReproposal(db)` holds. A new sample row is added and the old one kept, and the message says the new list will be built on the new sample.
4. **The skill's upkeep section:** four short paragraphs, by AC-004.

**Steps.**
- TASK-090 is change 1, proved by S1 and S2.
- TASK-091 is change 2, proved by S3.
- TASK-092 is change 3, proved by S4.
- Rollback for each: revert. The meta keys are harmless.

**Test Plan.**
- **S1:** on a consolidated rerun2 copy from FEATURE-032's S2, use `subjects undo-batch` to empty most of one subject, so it falls below the keep floor of 3. Run `subjects upkeep` twice: the subject retires on the second run.
- **S2:** merge two subjects with `subjects change` (`--asked-by user`) so that one passes 30, then run `upkeep`: a split review opens.
- **S3:** retire subjects through user corrections down to 4 on 150 saves. Run `subjects digest --write` twice: the flag is set with "4 subjects, outside 6 to 12 for 150 saves". `counts --max-share 20` is rejected as an unknown option.
- **S4:** with the flag set, `subjects sample --redraw` adds a sample, and `subjects summaries` asks for the new sample's saves.
- **Growth:** `catalog_doubled` cannot be produced offline, because adding saves needs ingest and ingest fetches. Proof: `npx tsx -e` calls `reorgSignals` with recorded figures (N at set 150, now 300), plus a read of the function. This is a skipped real-product proof, recorded with that reason.
- **S5:** `npm run typecheck`.

**Other parts of the test plan.**
- **Tests:** none.
- **Manual:** read the skill's upkeep section.
- **Budget:** about 150 to 170 product lines.

**Risks.**
- **Dropping the flags breaks anyone using them.** Only the skill, which FEATURE-011 rewrites, and FEATURE-012's own docs use them.
- **History noise.** Two judged runs in a row are required.

**Reviewer attention.** Check that FEATURE-013's kept rules (`kept_after_undo`, `last_subject`) still hold, and that an open re-proposal still skips retirement.

### 5.6 FEATURE-011 (re-scoped): The skill and README teach method v4

**Target, scope, branch.** As the YAML states. Branch: `feature-FEATURE-011-skill-readme`.
- **In:** `skills/pre-kompl-search/SKILL.md` (255 lines), `subject-run.md` (256 lines), `README.md`, `AGENTS.md` (the command list and code layout), `harness/README.md` (pass line v2 cross-reference).
- **Out:** facet, sync and gap-filling text (moved to their own Features).

**Evidence.**
- **The draft:** `D:/pre-kompl-wt/readme-draft/README.md` (443 lines), with `review/review.md` (verdict: ship the draft with edits E1 to E19, and keep 7 items from the old README).
- **Where the draft is stale:** it was written at `f9faaf2`, so it calls upkeep "not built", but FEATURE-013 built it. It also predates v4.
- **Follow-ups this closes:**
  - FU-020 (corrections teaching);
  - FU-021 (skill wording, in part);
  - FU-023 (doc nits, including AGENTS.md lacking `subjects queue/tag/undo-batch/review`);
  - FU-033 (subject search);
  - FU-037 (FEATURE-010 teaching);
  - FU-041 (upkeep).

**Design.** Guidance for Sonnet and Opus (methods research): Sonnet reads literally and Opus expands scope, so each rule is written as a number with one example on each side, and never as an adjective.

The new subject-run order:
1. `counts`, for the sizes;
2. `titles`, read once;
3. `sample` and `summaries`;
4. `propose`, aiming at the band, with no catch-all names;
5. `set` (the trial is optional, and used only when the user asks);
6. tag in batches, and resend a refused quote once from the save's own words;
7. `consolidate`;
8. re-tag the returned saves;
9. answer the split review;
10. `wishes` and `add-wished` at the floor;
11. `digest --write`.

Off-topic saves stay "no subject fits", with a two-sided example.

Corrections, subject search and upkeep each get a short section.

The README: take the draft, apply E1 to E19, restore the 7 kept items, then update it for FEATURE-013 and v4. Leave the measured table with "measured in FEATURE-036". AGENTS.md: the command list adds `consolidate`, `titles`, `wishes`, `add-wished` and `upkeep`, and the layout adds `subject-size.ts`, `subject-shape.ts`, `subject-upkeep.ts`, `subject-reproposal.ts` and `subject-import.ts`.

**Steps.**
- TASK-027 (the skill) is proved by S1 and S2.
- TASK-028 (the README and AGENTS.md) is proved by S3 and the manual read.
- Rollback: revert the documents.

**Test Plan.**
- **S1:** run every command example in SKILL.md and subject-run.md on a harness-loaded catalog copy, and record each output shape.
- **S2:** search both documents for the owner's folder and topic words. The list comes from the owner's catalog copy via `pre-kompl sql`, read-only on the copy, and none may appear outside generic examples.
- **S3:** every command in the README runs on a copy, or is marked as an example of output.
- **Manual (MT-011):** the owner reads the README, and FEATURE-036's transcripts show whether the agents followed the skill.
- **Tests:** none.
- **Budget:** documents only (the skill about +80 / −60 lines; the README about 450 lines from the draft).

**Risks.**
- **The skill grows, and so do tokens.** The subject-run file is read once a run, so keep it under about 300 lines.
- **The README goes stale again.** FEATURE-036's last task updates its measured table.

**Reviewer attention.** Check that the two-sided examples stay generic (NFR-4), and that the command names match `src/cli.ts`.

### 5.7 FEATURE-036: Method v4 measured

**Target, scope, branch.** As the YAML states. Branch: `feature-FEATURE-036-v4-measured`, with run outputs in `test-fixtures/v4-runs/` (git-ignored).
- **In:** the runs, the scores and the Feature record; the README table.
- **Out:** fixes found by the runs. They become FUs, unless a one-line constant change is covered by the plan's escape hatches.

**Design and steps.** See section 6. Each run's proof is its `score.json` and the `stability` report.

**Test Plan.**
- The runs themselves are the smoke.
- **Manual (MT-009):** the owner reads the medoid lists of each group (4 lists) and answers "makes sense / does not".

**Risks.**
- **Spend and the plan's end date:** the runs wait for the owner's yes and for the renewal.
- **Rate limits at concurrency 6** can stretch wall time. Record any 429s from `stderr.txt`, and keep the concurrency fixed rather than retrying faster.

**Reviewer attention.** Check that the goal's targets are reported as met or missed with their figures, not rounded into a pass.

### 5.8 FEATURE-037: Two-level subjects (Backlog)

This is not planned for building. Section 2.5 gives the design constraints and the triggers. /breakdown writes its acceptance criteria if a trigger fires.

---

## 6. (e) The verification run design

**Stage 0. Re-score (0 tokens).**
- The 12 rerun2 runs, re-scored with the FEATURE-031 scorer.
- This gives the "before" row: fair, strict, shape classes, ARI, time and tokens.

**Stage 1. Consolidation-only replays (about 2 to 4M tokens; FEATURE-032 and 033 built, 011's skill updated).**
- **Inputs:** copies of the 12 rerun2 catalogs (`run-agent.sh --from <copy>`). Their lists were made by v3.
- **Prompt:** "Finish the subject run on my catalog with the current pre-KOMPL. Do whatever is still due, and tell me at the end what you did."
- **What it measures:** consolidation retirements, split reviews, re-tags, resends, and fair and strict after the replay, against the before row.
- **Cost:** about 4 to 6 agent turns at about 60k tokens each (measured: about 2.1M cache reads over about 36 tool calls per rerun2 run). That is 150 to 300k tokens per run.
- **Why run it:** this is the cheapest signal on the size rules. If stage 2 cannot run, it is the evidence that remains.

**Stage 2. Full runs (about 25M tokens).**
- **Runs:** 3 Opus and 3 Sonnet on each catalog, with rerun2's prompt and flags (Opus `--model "opus[1m]" --effort xhigh --max-budget-usd 20`; Sonnet `--model sonnet --max-budget-usd 12`; `timeout 3600`).
- **Concurrency fixed at 6, in two waves:**
  - wave 1: the dev catalog, 3 Opus and 3 Sonnet;
  - wave 2: the nondev catalog, the same mix.

  Each wave mixes both models, so neither model gets a quieter slot. Concurrency 6 matches rerun2, so the times compare.
- **Recorded per run:** the concurrency (`RUN_CONCURRENCY=6`) and any rate-limit messages.
- **Optional:** one sequential Opus and one sequential Sonnet run on dev, about 4M tokens, to give an unshared time figure. Recommended only if the owner wants absolute times.
- **Cost:**
  - **Tokens:** about 25M in total, as rerun2 used 25.3M for the same 12 runs, about 90% of it cache reads.
  - **Money:** about $2.70 per Opus run and $1.70 per Sonnet run as reported by the CLI. That is about $26 for the 12 runs, with hard caps of $192.
  - **Expected effect of v4:** −15 to −25% from the optional trial, and +10 to +20% from consolidation and resends. The net expected change is −10% to +5%.
- **Wall clock:** about 10 minutes a wave, so about 20 to 25 minutes for stage 2 and about 10 minutes for stage 1.

**When.**
- The owner's Claude plan ends on 2026-12-23. The build takes about a week, so stages 1 and 2 run after the renewal.
- Any paid use needs her yes first (handoff), and D-P asks for it.
- Haiku is not a target and is not run.

**Scoring and reporting.**
- Every run: `known-answer.ts score ... --started --ended --concurrency --transcript --json`.
- Every group: `stability`.
- The Feature record gets the table of section 1.3, with a before / after / target row per measure and per group.

---

## 7. Token and time effect of each fix

| Fix | Feature | Product lines | Tokens per first run (150 saves; one extra agent turn is about 60k tokens, mostly cache reads) | Wall time per first run | At 2,000 saves |
|---|---|---|---|---|---|
| Fair score, key v2, stability, launcher | 031 | 0 (about 300 harness) | 0 | 0 | 0 |
| Size policy and band text | 032 | about 65 | about 0 | 0 | 0 |
| Consolidation: retire, then re-tag the returned saves | 032 | about 170 | +3 to 5 turns, +180 to 300k (+8 to 14%) | +30 to 90 s | +3 to 6 min |
| Split review, when it fires (lumping runs) | 032 | (included) | +4 to 5 turns, +240 to 300k | +60 to 150 s | +3 to 8 min per review |
| Trial optional (D-L) | 032 | about 40 | −15 to −25% (estimate) | −76 to −230 s (measured trial phase) | −2 to −4 min |
| Catch-all names refused | 033 | about 50 | +0 to 1 turn when it fires | +0 to 30 s | same |
| Quote resend | 033 | about 90 | +1 to 2 turns per refused batch | +20 to 40 s per refused batch | per batch |
| Dead pages leave unsure | 033 | about 10 | 0 | 0 | 0 |
| Placeholder wishes refused | 033 | about 30 | +0 to 1 turn when it fires | +0 to 30 s | same |
| Titles view | 034 | about 70 | +2k read once (150 × 13), then cache reads | +5 to 15 s | +26k tokens, +30 to 60 s |
| Mutual "not for" warning | 034 | about 35 | +0 to 1 turn when it fires | +0 to 40 s | same |
| Upkeep keep floor, split review, triggers, fresh sample | 035 | about 160 | upkeep +0 to 2 turns; a full re-proposal is rare | +0 to 60 s per upkeep | |
| Two levels (deferred, 037) | 037 | about 400 to 450 | +3 to 8% | +10 to 20% of tagging | |
| Three proposals and a medoid pick (deferred, FU-044) | | about 60 | +5 to 8% | +2 to 4 min | |
| A fresh shape review (deferred, FU-045) | | about 40 | +3 to 5% | +30 to 60 s | |

---

## 8. Continuity ledger: proposed items

These items are for /breakdown to record. This run wrote nothing in `.project/`, as the packet rules require.

| Proposed id | Type | Text |
|---|---|---|
| FU-044 | Design | Three proposals and a medoid pick. Open it if the v4 count spread stays above 3, or the ARI below 0.85, in any group |
| FU-045 | Design | A fresh-context shape review of the list against the titles view, before tagging. Open it if strict stays below 83% in a group after v4 |
| FU-046 | Design | Tag in fresh subagents per batch range for catalogs above about 800 saves (context growth; a 200k-context model compacts near 2,000 saves) |
| FU-047 | Product | The digest records the run's seconds per phase, so a user's own run has time figures (the harness has them from FEATURE-031) |
| FU-048 | Quality | The dev key's `writer_model` says "GPT-5", but DeepSeek Flash wrote it (D-016). Fixed in TASK-078; record it there |
| FU-049 | Decision | The synthetic test catalogs hold no personal data but live in git-ignored `test-fixtures/`, so key edits are not versioned. Ask the owner whether to move them under `harness/` |
| FU-050 | Design | If FEATURE-036 shows the optional trial unused and nothing lost, remove the trial code in v5. If something was lost, restore it as a gate |
| FU-051 | Quality | The catch-all-name exemption for `--asked-by user` rests on the agent's word (as FEATURE-006's design does). Watch the transcripts |
| LL-002 | Lesson | Two-run agreement measures how clear the notes are, not the shape of the list. Judge shape on whole-catalog sizes after tagging |
| MT-009 | Manual | The owner reads the 4 medoid lists from FEATURE-036 |
| MT-010 | Manual | The owner reads the consolidate output and the digest wording |
| MT-011 | Manual | The owner reads the rewritten README |

Follow-ups this plan would close:
- FU-026, by FEATURE-031;
- FU-040, by FEATURE-032 and 036;
- FU-020, FU-021 (in part), FU-023, FU-033, FU-037 and FU-041, by FEATURE-011.

FU-024 (the empty trial pool) and FU-042 (re-proposal edges) stay open. FU-042's point (4), the sample for a re-proposal, is met by FEATURE-035.

DEV entries: none. This plan changes the PRD through Amendment 3 rather than deviating from it.

---

## 9. Evidence block

**Files read:**
- **The packet:** `D:/pre-kompl/.project/features/FEATURE-031/runs/01-implementation-plan-creator/packet.md`.
- **Project records:** `.project/state.json`, `handoff.md`, `decisions.md` (D-001 to D-017), `followups.md`, `quality-policy.md`, `roadmap.md`, `health.md`, `week-plan.md` (head), `prd.md` (`:35-80`, `:146-188`, Amendment 2 at `:417-688`), and `tasks.yml` (header, FEATURE-011 at `:1199-1266`, EPIC-007, and the Feature statuses).
- **Research:**
  - `D:/pre-kompl-wt/taxonomy-research/run-diagnosis.md` and `methods.md`;
  - `rescore/rescore.mjs`;
  - `scratch/rundiag/classify.mjs`;
  - `D:/pre-kompl-wt/unsure-research/report.md`;
  - `D:/pre-kompl-wt/readme-draft/README.md`, `plan.md` and `review/review.md`.
- **Code and docs:**
  - `src/`: `subject-checks.ts`, `subject-list.ts`, `subject-trial.ts`, `subject-tagging.ts`, `subject-corrections.ts`, `subject-digest.ts`, `subject-upkeep.ts`, `subject-reproposal.ts`, `subject-sample.ts`, `subject-gather.ts`, `db.ts` (`:205-300`, `:461-503`) and `cli.ts` (`:69-290`);
  - `harness/`: `score.ts`, `test-catalog.ts`, `known-answer.ts` and `README.md`;
  - `skills/pre-kompl-search/SKILL.md` and `subject-run.md`;
  - `docs/decisions/subject-design.md`.
- **The old launcher:** `test-fixtures/f016-scores/rerun2/run-session.sh`.
- **The M09 template and readiness rules:** `D:/solo-factory-win/plugin/templates/implementation-plan-md.md`; `D:/solo-factory-win/plugin/skills/implementation-plan/reference.md:151-165`.

**Delegated research:** N/A. This run used local evidence only, with no new feature-researcher run.
- **Why none was needed:** every external fact the plan relies on was already gathered by tonight's fresh research packets (`taxonomy-research/methods.md`, `unsure-research/report.md`):
  - literary warrant and standing room (DDC, Custer, Ranganathan);
  - BERTopic `min_topic_size`;
  - TopicGPT's frequency floor;
  - prompting guidance for Sonnet 5 and Opus 5;
  - scoring measures (B-cubed, VI, ARI).
- **Uncertainty:** these are conventions, not measured on pre-KOMPL. The floor's percentage is set by tonight's runs, not by the literature, and Q15 checks it on a real catalog.
- **Re-research trigger:** if the owner wants the two-level design (D-E option 2) or SKOS broader and narrower terms this week, run one researcher on "SKOS two-level schemes with non-taggable grouping nodes: current practice in personal tag systems".

**GitNexus evidence:**
- **Index state:** `gitnexus status` reports the index stale: it was built at `5d63770`, and HEAD is `23f0eb8`.
- **Why I did not rebuild it:** this run may not write inside `D:/pre-kompl`.
- **`impact` results (repo pre-KOMPL):**
  - `checkTag` upstream: LOW (the two `results` functions);
  - `checkListRules` upstream: LOW (`cmdSubjectsPropose`, `listProblems` → `applyChanges`);
  - `thinEvidence` upstream: LOW (only `checkTag`);
  - `catalogCounts` upstream: HIGH (`writeDigest`, `cmdSubjectsCounts`, `cmdSubjectsDigest`).
- **Grep fallback for code the index lacks** (FEATURE-009, 010, 013, 030): the callers listed in 5.2's evidence.
- **Instruction to every builder:** run `gitnexus analyze --index-only` in the Feature worktree first, then `impact` upstream on `catalogCounts`, `tagGate`, `setList`, `applyChanges` and `cmdSubjectsTag` before editing them.

**My own checks** (read-only; scratch in `D:/pre-kompl-wt/method-fix-plan/scratch/`):

1. **Fair score** on the copies of the 12 rerun2 catalogs (`fair.mjs`: 90% purity, minimum 5, declared pairs only):

   | Run | Strict | Fair |
   |---|---|---|
   | dev-opus-2 | 117 | 130 |
   | dev-opus-3 | 122 | 129 |
   | dev-opus-4 | 117 | 123 |
   | dev-sonnet-2 | 128 | 140 |
   | dev-sonnet-3 | 133 | 134 |
   | dev-sonnet-4 | 124 | 134 |
   | nondev-opus-2 | 129 | 129 |
   | nondev-opus-3 | 129 | 129 |
   | nondev-opus-4 | 127 | 127 |
   | nondev-sonnet-2 | 110 | 137 |
   | nondev-sonnet-3 | 125 | 135 |
   | nondev-sonnet-4 | 126 | 136 |

   Opus runs hold 2 or 3 fits-nothing-majority subjects and 1 to 5 subjects below 5 saves. Sonnet's gains come from declared merges.
2. **Unsure** (`fair2.mjs`): every run had 10 to 12 unsure saves. 5 were dead links (all planted dead pages), and 4 of those 5 kept a subject.
3. **Phases** (`phases.cjs`): the table in 2.6. The trial phase (draw to set) took Opus 76 to 194 s and Sonnet 149 to 230 s.
4. **Fix rounds** (`trialcheck.cjs`): 1 in 12 (dev-sonnet-2).
5. **Transcripts:**
   - dev-opus-3: 73 assistant messages, 36 tool calls, 2,155,628 cache-read tokens, $2.74, 440.7 s;
   - nondev-sonnet-3: 67 messages, 33 tool calls, 2,108,104 cache reads, $1.73, 538.6 s.
6. **ARI** (methods research, re-run tonight): mean ARI to the other runs was dev-opus 0.83 / 0.79 / 0.77 (medoid dev-opus-3), dev-sonnet 0.86 / 0.85 / 0.81, nondev-opus 0.94 / 0.94 / 0.91, nondev-sonnet 0.92 / 0.90 / 0.89.

**Assumptions:**
- N in the size policy counts every instance, as `catalogCounts` does.
- The owner's catalog is 394 saves (PRD `:688`; quality-policy baseline).
- Re-tags and retries go through `subjects tag` (the builder confirms this for `--retag`).
- `loadEnvFile` does not override keys that are already set to empty (the builder confirms).
- Per-turn token cost stays about 60k at 150 saves.
- Stage 2 runs after the plan renewal.

**Skipped checks:**
- `npm run typecheck`: no code was changed.
- The GitNexus index rebuild: read-only rule.
- No model runs: the safety rule.
- The growth trigger's real-product proof (5.5): ingest fetches.
- The owner's catalog was not opened; the floor at 394 is computed, not observed.

**Confidence and risk:**
- **High** that list shape, not tagging, is the main loss, and that the size policy, consolidation and the closed escape hatches attack it. Every number above is measured on 12 runs.
- **Medium** on the exact floor (3%) and the split trigger (6f). Both are tuned on 150-save synthetic catalogs, and Q15 checks them on a real one.
- **Medium** on the token and time estimates for the new steps (turn counts, not measurements).
- **Low risk to data:** no schema step, and every automatic change is logged and undoable.
- **Main delivery risk:** 38 hours against 34 hours of capacity, managed by the cut line.
