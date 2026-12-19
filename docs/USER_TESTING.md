# User testing kit

For short sessions with international students (January, Circle U. week).
Goal: learn which of the four parts people need, where they get stuck, and what they would pay for.

## Who
- Non-EU international students who arrived in the last 6 months, or arrive next semester.
- 15–20 people. Five sessions already show the biggest problems.
- Best in a pilot city (Berlin, Dresden, Düsseldorf, Köln, Leipzig, München). Elsewhere, testers pick a pilot city or "my town is not listed".

## Before the session
- The tester uses **their own phone**. Send the link, or show the QR code from the desktop site.
- If they used the app before, ask them to open Me → "Delete my data" first, so onboarding starts fresh.
- Say this, in your own words:
  > "We're testing the app, not you. Please think aloud. You can stop at any time. I write down what happens, not your name. The app gives guidance, not legal advice."
- Don't help unless they are stuck for 30 seconds. If you help, write it down.
- If they ask about their own case (visa, permit, money), don't advise. Point to the official link in the task, or a migration counselling service.

## Tasks (about 5 minutes)
Read each task aloud. Don't name buttons or tabs.

1. **Get your plan.** "Set up the app for your own situation." (onboarding, 1–2 min)
2. **Next three steps.** "What are the next three things you need to do? By when?"
3. **Money or discounts.** "Find one thing you may be entitled to, and how you would get it."
4. **Pick one:**
   - *Discover:* "Find something to do or eat this weekend."
   - *People:* "Would you meet people who arrived around the same time? Show me how."

## Three questions after (2–3 min)
1. "What was the most useful thing you saw? What was useless?"
2. "What did you look for and not find?"
3. "If you could pay for one thing in here, what would it be? How much would feel fair?"

Ask the tester to come back on their own in a week. Week-2 return is one of the three first metrics.

## Notes sheet (one row per session)
No names. Use a number.

| # | City | Status | Task 1 | Task 2 | Task 3 | Task 4 | Stuck where | Most useful | Missing | Would pay for / price |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | | | ok / help / fail | | | | | | | |

`ok` = done alone · `help` = done after a hint · `fail` = gave up.

## After the sessions
- **Numbers:** run `supabase/queries/metrics.sql`. Queries 13–16 were added for testing: the three first metrics, use per part, feedback and installs.
- **Feedback from the app:** query 15 (no IDs, day only).
- **Which parts to keep:** a part that fewer than 1 in 3 testers used, and nobody named as most useful, is a candidate to cut or hide.
- **Write down** the five most common "stuck where" and "missing" answers. Those are the next fixes.
