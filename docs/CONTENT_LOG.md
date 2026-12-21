# Content review log

The content is reviewed every two weeks (planned: every second Monday). This file is the process and the record. Facts in content change only with the owner's "yes" (see `CLAUDE.md`); problems are reported with file, id and rule.

## Two dates on every item

- `lastVerified`: the day the item's sources were opened and compared with the text. Set it only for items whose sources were really opened in that review. A date nobody earned is worse than an old one.
- `updatedOn`: the day the text changed in substance (a number, a rule, a deadline, a link that changed the advice). Leave it out when the text never changed after the first publication. Never later than `lastVerified`: a change is checked the same day (content check 13).
- `changeNote` (optional, one English line, needs `updatedOn`): what changed, for example "Kindergeld is now €267." The app shows it under the card for 60 days after `updatedOn`.
- The card shows "Checked … on <lastVerified>. Updated <updatedOn>. <changeNote>". Without `updatedOn` it shows the check date only.
- Typo and wording fixes do not set `updatedOn`.

## Every second Monday

1. `npm run content:stale -- --ahead=14` lists what is due now or before the next review. The list comes from `reviewBy` and from the window since `lastVerified`: high volatility 14 days, medium 90 days (also when `volatility` is missing), low 180 days; `event` items only by `reviewBy`.
2. Add anything the calendar says may have changed: 1 January and 1 July changes (Kindergeld, Bürgergeld, minimum wage, Blue Card thresholds, contribution ceilings, Deutschlandticket price, broadcasting fee) and news from the sources.
3. For each item open its `sources` and compare with the text. Report to the owner: unchanged, changed (with the passage and the link) or unclear.
4. After the owner's "yes", one small pull request:
   - changed items: new text, `updatedOn` and `lastVerified` = the review day, optional `changeNote`;
   - checked and unchanged: only `lastVerified`;
   - one line per changed item in the log below.
5. `npm run lint && npm test && npm run build`. CI does the same.

Items without `volatility` (about 200 today) use the medium window until the owner sets one. Not every item is checked in every cycle: the list decides.

## Log

Newest first. One line per change of substance: date, id, what changed, source.

| Date | Id | What changed | Source |
| --- | --- | --- | --- |
| 2026-12-21 | – | Process and fields introduced. No item changed. | – |
