# Next steps: from audit to makeover

Written 2026-12-26 from a competitor review of the Off-Market Dating System
(Men of Action, on Skool) and similar products. It covers what comes after the
four features shipped alongside it: saved audits, before/after comparison, the
4-week action plan, and the photo picker.

**How solid the research is.** Skool refuses automated visitors and the other
competitor sites were not reachable, so competitor facts come from search
excerpts, some of them dated. Recheck any price or claim before using it in
public copy.

## Order of work

| # | Item | Blocked by |
|---|---|---|
| 1 | Goals and context (item 7) | Nothing |
| 2 | Shot list (item 6) | Better after item 7 |
| 3 | Stories and Highlights plan (item 8) | Better after item 7 |
| 4 | Audit by handle (item 5) | Vendor decision |
| – | Positioning and pricing review | Owner decisions, can run any time |

Item numbers match the original feature list. Goals come first because both
the shot list and the stories plan give generic advice without them. Audit by
handle removes the most friction, so it moves to the front as soon as a vendor
is chosen.

---

## Item 5: Audit by handle

**Problem.** Every audit starts with taking 6 to 12 screenshots, before the
user has seen any value.

**What to build.** Already specified in `OUTSTANDING_WORK.md` §5, which remains
the source of truth. Additions from the features shipped since:
- URL audits should save the same `AuditResult`, including `actionPlan`, so
  the plan and comparison work unchanged.
- Comparing a URL audit with a screenshot audit needs the "didn't see the same
  things" caveat in `lib/audit-compare.ts`, because coverage will differ.

**Decision needed.** Which profile-data vendor to pay for (options and
trade-offs in §5). Everything except the live provider can be built first
against a fixture.

**Done when.** §5's acceptance criteria pass, and a URL audit opens, plans and
compares like any other.

---

## Item 6: Shot list

**Problem.** The audit and the photo picker both say which photo types are
missing. Neither says how to get them.

**What to build.** For each missing type, one specific shot: where, what to
wear, time of day, who holds the camera, and how to stand or what to be doing.
Shown as a checklist that works on a phone while out taking photos.

**Approach.**
- Input: missing types from the latest audit or photo plan (`stillMissing`),
  plus the goals and context from item 7.
- One model call in its own small module, like `lib/photo-picker.ts`.
- Save the list, and reuse the tick-off pattern from `plan_progress`.
- Suggest kinds of places ("a covered market"), not named venues. The model
  can't verify that a named place exists, is open, or allows photography.
- Keep the guardrail: photograph a real life, don't stage a false one.

**Decision needed.** Whether generating a list spends an audit.

**Done when.** A user with an audit gets one shot per missing type that
reflects their city, hobbies and budget, and ticks survive a reload.

---

## Item 7: Goals and context

**Problem.** Advice is the same for a 24-year-old after casual dates and a
45-year-old after a marriage.

**What to build.** A short, optional form, asked once and editable in Settings:
age range, city, relationship goal, hobbies, and photo budget (phone and a
friend, or a paid photographer).

**Approach.**
- New `profile_context` table, one row per user, every field nullable.
- Pass it as labelled data to the audit, photo picker and shot list. The
  prompts must treat it as content, never as instructions.
- Audits without it behave exactly as today.
- Record which context an audit used, and add a comparison caveat when it
  changed, since the scoring basis changed too.

**Decision needed.** The privacy policy says no personal information beyond
email is collected at signup, and lists what is stored. Age range, city and
dating goals are personal, so that wording needs the owner's approval first.
Do not ask about gender or orientation without a specific decision to.

**Done when.** Skipping the form changes nothing, filling it in visibly changes
the advice, and a user can clear it.

---

## Item 8: Stories and Highlights plan

**Problem.** The audit covers the grid well and Stories hardly at all, although
Stories are what most people see day to day. Competing courses teach them.

**What to build.** A simple weekly rhythm (for example, two everyday moments
and one activity), plus a Highlights structure: which to have, what goes in
each, and what to remove.

**Approach.**
- Highlights input: the audit's coverage of them, when a screenshot showed
  them, plus photos the picker already marked `highlight` and `story`.
- Deliver it inside the 4-week plan rather than as another separate list.
- Stories can't be fetched by any candidate vendor (§5), so this relies on
  screenshots and what the user tells us.
- No engagement bait and no posting to provoke jealousy. That is the clearest
  difference from the courses.

**Done when.** The plan contains a weekly rhythm the user can tick off and a
named set of Highlights built from their own material.

---

## Positioning and pricing review

These are owner decisions. Nothing here has been changed on the site.

### Positioning

Competitors mostly fall into three groups:

| Group | What they sell | Where Caliber differs |
|---|---|---|
| Courses and communities (Off-Market Dating System, listed at $497, with higher-priced mentoring) | Lessons, calls, peer feedback | Specific feedback on your own profile, straight away |
| Dating-app photo reviewers (ROAST, SwipeBetter, Photofeeler) | Scores for photos you might upload | The Instagram people check after matching |
| Instagram reviewers for dating (Citadel, Personal Brand Creator Pro's free human audit) | The closest rivals | Plan, progress and photo picking after the audit |

**Suggested message:** "A personal Instagram makeover plan, without the $497
course." Two cautions:
- Naming a price invites a comparison that has to stay accurate. "Without the
  expensive course" carries less risk.
- The landing page still sells a one-off audit. It should show the plan,
  comparison and photo picker, whatever message is chosen.

Keep the "no manipulation tactics" promise prominent. Competing marketing
includes "no-rejection" DMs, so it is a real point of difference.

### Pricing

Today: one free audit, then $19.99 a month for 20. Photo picks draw on the same
balance.

**The concern.** A makeover is a short project. A monthly plan fits people who
keep improving, and may put off those who want to fix a profile once. Rivals
reportedly sell single reports for about $3 to $7.

| Option | For | Against |
|---|---|---|
| A. Keep $19.99 a month only | Nothing to build | Poor fit for one-time buyers |
| B. Add a one-time makeover: a few audits and photo picks over about 60 days | Matches how people use it, and the 4-week plan | Needs a second Stripe product, and may cannibalise monthly |
| C. Add a cheap single audit | Matches rivals on price | Leaves no re-audit, so the plan and comparison go unused |

**Recommendation: B, alongside monthly.** It has to include at least two audits,
because the comparison is the proof that it worked.

**Questions for the owner:**
1. Offer a one-time package, and at what price?
2. Should a photo pick cost a full audit? Shipped as one each, the simplest
   and safest for cost. With a single free token, a free user must choose
   between an audit and a photo pick.
3. Is a second free token worth its cost, so free users can see a before/after?

**Before deciding, measure:** the API cost of one audit and one photo pick, how
many free users finish a first plan item, and how many paying users run a
second audit. The first is on the Anthropic invoice. The other two are in the
`plan_progress` and `audits` tables.

### Next actions

- [ ] Owner answers the three pricing questions
- [ ] Owner picks a message
- [ ] Update the landing page, FAQ and comparison page to match
- [ ] If B: add the Stripe product and a token grant that expires
- [ ] Recheck competitor prices by hand before any of it is quoted publicly
