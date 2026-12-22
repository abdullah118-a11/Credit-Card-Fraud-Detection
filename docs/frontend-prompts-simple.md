# Simple Frontend Prompts (continue after Prompt 2)

You have finished Prompts 0, 1 and 2. Run these five to finish the project. They replace old Prompts 3 to 17.

| Prompt | Builds |
|---|---|
| 3 | Smaller scope, page layout and navigation |
| 4 | Dashboard |
| 5 | Check a transaction |
| 6 | History and prediction details |
| 7 | Documentation, home page and final check |

**The finished website has 5 menu items:** Home, Dashboard, Check, History, Docs.

**Removed:** login, roles, Firebase, CSV upload, alerts, review queue, performance report, settings, export, delete, model reload, documentation search and Docker.

**How to use this file**
1. Save it as `docs/frontend-prompts-simple.md` and delete the old `docs/frontend-prompts.md`.
2. Commit your current work with Git.
3. Start the backend.
4. Run one prompt at a time. Test the page and commit before the next one. Use `/clear` between prompts.

---

## Prompt 3: Simplify the scope and build the layout

```text
Read CLAUDE.md, docs/design-language.md and the existing code in frontend/. The design system and API layer are already built. Reuse them and do not rebuild them.

The project scope is now much smaller. It is a simple website to present a final year project.

First, update CLAUDE.md:
- Add a section "CURRENT SCOPE" at the top, saying it overrides any older plan or route map.
- Pages: / (Home), /dashboard, /check, /history, /history/:id, /docs. Nothing else.
- Not included: login, roles, Firebase, CSV upload, alerts, review queue, performance report, settings page, export, delete, model reload, documentation search, Docker.
- Rule: choose the simplest solution. Do not add features, options or pages I did not ask for.
- Replace any mention of docs/frontend-prompts.md with docs/frontend-prompts-simple.md.
- Keep all existing design, honesty, API key and date rules.

Then build the layout:
1. One layout for every page: canvas background and a floating top bar.
   Left: a simple original logo (white shield in a blue circle) and a short project name.
   Centre: pill navigation with Home, Dashboard, Check, History, Docs. The active item is near-black.
   Right: a small backend status with a dot and text, Online or Offline, from /health/ready every 30 seconds.
2. A reusable page header with a large title, a subtitle and space for one button.
3. On small screens, the navigation becomes a simple menu.
4. A basic 404 page.
5. Pages that are not built yet show only their title for now.

If earlier work already created routes or files for removed features, list them and remove them. Leave unused API functions alone for now.

Finish with type-check, lint, tests and build. Stop after this module.
```

---

## Prompt 4: Dashboard

```text
Read CLAUDE.md, docs/design-language.md, and API sections 4.8 and 4.9. Build only /dashboard. This is the main page I will present, so make it look polished, using the card grid from design-language.md.

Header: title "Fraud Detection Dashboard", a short subtitle, and a primary button "New check" linking to /check.

Top row
1. Wide card "Last 7 days": the existing HighlightBarChart with the number of transactions checked per day. Make one /predictions/stats call per local day using date_from and date_to. Highlight the busiest day.
2. Three small stacked cards from /predictions/stats: Total checked, Flagged as fraud, Fraud rate.
3. Card "Recent fraud": the 4 newest predictions with is_fraud=true, as a timeline with ID or reference, probability and time.

Bottom row
4. Wide card "Latest checks": the 5 newest predictions with ID, probability, risk, decision and time. Clicking a row opens /history/:id.
5. Card "Risk levels": the existing CategoryBars for low, medium and high. Use the list endpoint's "total" with page_size=1: high = min_probability 0.7; medium = min_probability 0.3 minus high; low = overall total minus min_probability 0.3.

Refresh the data when the page opens and every 30 seconds. No filters, tabs, change percentages or period controls.

Include loading, offline and empty states. The empty state says "No transactions checked yet" with a button to /check. Never show made-up numbers.

Compare the numbers on the page with the API responses and show me the result. Finish with type-check, lint, tests and build.
```

---

## Prompt 5: Check a transaction

```text
Read CLAUDE.md, docs/design-language.md, and API sections 1, 4.5, 5 and 8. Build only /check. Use two columns on desktop: input on the left, result on the right.

Input card
1. Two buttons at the top: "Load genuine sample" and "Load fraud sample", with the exact data from API section 8.
2. Fields for Time and Amount. Below them, a collapsible "Advanced: V1 to V28" section with a compact grid and one line explaining that these are anonymised values.
3. A threshold slider from 0 to 1, default 0.5, with one line explaining it: "Transactions at or above this probability are marked as fraud."
4. A primary button "Check transaction".

Validation: all 30 values are required numbers, and Time and Amount cannot be negative. If any are missing, show "Fill all required fields", open the advanced section if needed, and focus the first problem. Do not treat an empty field as 0. Show server errors in plain language.

Result card
- Before the first check: a friendly empty state.
- After a check: a large probability with a simple gauge, the Fraud or Genuine decision, the risk level, the threshold used and the model time in ms.
- One sentence explaining the result, for example "The probability is 94.4%, which is above the 50% threshold, so it is marked as fraud."
- A link "View details" to /history/:id.

Disable the button while the request is running so one click saves one record.

Test both samples against the live backend and show me the actual scores. The genuine sample may score about 0.62 and be marked as fraud at 0.5. Show the real result. Do not special-case it or change the default threshold to hide it.

Finish with type-check, lint, tests and build.
```

---

## Prompt 6: History and details

```text
Read CLAUDE.md, docs/design-language.md, and API sections 4.8, 4.11 and 4.12. Build only /history and /history/:id.

/history
1. A table with ID, reference, probability, risk, decision and time. Show 20 rows per page with simple Previous and Next buttons and the total count.
2. One tab control: All, Fraud, Genuine. Changing it returns to page 1.
3. Keep the tab and page number in the URL so the back button works.
4. Clicking a row opens the detail page. On small screens, show rows as compact cards.
5. No other filters, sorting, export or delete.

/history/:id
1. Summary card: probability gauge, decision, risk level, threshold, model version and time.
2. "Input values" card: Time and Amount first, then V1 to V28 in a tidy grid.
3. "Was this prediction correct?" card: two buttons, "It was fraud" and "It was genuine", which save through the feedback endpoint. No note field. After saving, show the choice and allow it to be changed.
4. A back link to history that keeps the earlier tab and page.
5. A clear message if the ID does not exist.

Include loading, empty and offline states. Test everything against the live backend. Finish with type-check, lint, tests and build.
```

---

## Prompt 7: Documentation, home page and final check

```text
Read CLAUDE.md, docs/design-language.md, docs/API_DOCUMENTATION.md and the whole of docs/SRS.docx, including its tables and 4 diagrams. Build /docs and / and then do a final check.

PART A: /docs
One page with three tabs, a section menu at the side and readable text. Keep the selected tab in the URL.

1. "SRS": the full SRS content, with its tables and the 4 original diagrams in clean white cards. Clicking a diagram enlarges it. Keep the author's wording, requirement IDs and numbers exactly. Leave out only the university template instructions that were never replaced, such as "List each system interface..." and "Microsoft SQL Server 7", and unfilled placeholders. List what you left out in your reply to me.
2. "API": the overview, input format, all 13 endpoints with method, path, purpose and example, and the error table. Never show a real API key.
3. "Project status": 
   - A short description and simple diagram of what is really built: React, FastAPI, the neural network and SQLite.
   - Model details from /model/info: version, architecture, training metrics and notes, with a normal error message if the backend is offline.
   - A table "Planned in the SRS" and "Current version" covering login, roles, Firestore, retraining, email alerts, Docker, Azure and the ROC curve report. Check the project files before writing each status. Mark unbuilt items as "Future work".

Store the content in separate files, not inside the components.

PART B: / (Home)
1. Hero: project name, one clear sentence about it, and two buttons: "Open dashboard" and "Try a check". Beside it, a preview built from our own components using the documented fraud sample, captioned "Example result".
2. "How it works" in 4 steps: enter transaction, prepare data, neural network score, view result.
3. Three short feature cards: Fraud check, Dashboard, History.
4. A short about section with the author and supervisor names exactly as written in the SRS.
5. A simple footer.
No invented statistics, testimonials or logos.

PART C: Final check
1. Take screenshots of every page at 375, 1280 and 1440px. Compare them with design-language.md and fix spacing, overflow and alignment problems.
2. Add subtle entrance animations and respect reduced motion.
3. Check keyboard use, visible focus and text contrast.
4. Remove code, components and packages that nothing uses, including unused API functions. Keep the styleguide out of the production build.
5. Confirm the API key does not appear in dist/.
6. Write frontend/README.md with setup, how to start both servers on Windows and common problems.
7. Write docs-notes/demo-script.md: a 5-minute presentation plan with exact clicks, and short honest answers to likely questions, including why SQLite was used, why there is no login and why the genuine sample may be flagged.

Finish with type-check, lint, tests and build. Tell me the real results, including anything that failed.
```

---

## If something breaks

```text
Something is wrong on the <page name> page.
What I did: <steps>
What I expected: <expected>
What happened: <error text or screenshot>

Reproduce it, tell me the cause in one or two sentences, and make the smallest fix. Do not redesign anything or add features. Then run type-check, lint, tests and build.
```
