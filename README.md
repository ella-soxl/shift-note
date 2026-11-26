# Shift Note

Shift Note turns a rough shift log into a handoff for the next person on duty. Each item carries an exact quote from the original log. Owners and deadlines must occur in the associated quote or appear as unconfirmed. The review panel brings unquoted log lines back into view and lets workers add an overlooked line. Edit an item against its original quote and review it again. Before copying, resolve unquoted excerpts and confirm explicitly changed instructions. Scan the remaining draft and confirm it with the copy action. The manual workflow handles the same review without making an AI request.

## Run locally

Use Node.js 22.12 or later. Run `npm ci`, then `npm run dev`. Choose **Load example** to view a prewritten checklist without a Firebase account. Run `npm test` for parser tests and `npm run build` for a production bundle.

## Enable live generation

1. Create a Firebase Spark project and register a Web app. Enable AI Logic with the Gemini Developer API backend. Use the free tier.
2. Register the Web app in Firebase App Check with reCAPTCHA Enterprise and authorize the intended app domain. For local testing, set `VITE_APP_CHECK_DEBUG=true` in `.env.local`, trigger a cloud request on localhost, and register the token shown in the browser console in Firebase App Check. Keep the token private. This switch works only in the development server on localhost.
3. Copy `.env.example` to `.env.local`. Enter the Web app configuration and the reCAPTCHA site key. Restart Vite after saving the configuration.
4. Use a compatible desktop version of Chrome. Check the on-device requirements in the Firebase guide and allow the model to download. Use a synthetic shift log for testing.

The default mode uses Firebase AI Logic's `ONLY_ON_DEVICE`. Selecting cloud processing for one request switches to `PREFER_ON_DEVICE`, allowing the SDK to fall back to the Gemini Developer API when applicable. Each generated draft labels the inference source when the SDK reports it. The app keeps the note and draft in page memory and supports copying to the system clipboard. The parser checks that quotes occur in the source. A quoted line can still contain several details, so reviewers check the action against the quote before export. The coverage panel checks exact excerpts. It splits lines at semicolons and certain explicit English and Korean task boundaries. An AI item quoting across multiple excerpts is omitted from the draft so those excerpts can be reviewed independently. Other compound sentences may still need manual review.

[Firebase hybrid Web setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) · [App Check debug provider](https://firebase.google.com/docs/app-check/web/debug-provider)

## Evaluate the review workflow

Run `node evaluate-handoff.js` to reproduce four fixed synthetic cases, including one in Korean. Each case simulates a draft with one omitted log line, a valid owner/deadline pair, and an unsupported owner/deadline pair. This checks the local review and validation logic. Model accuracy, user performance and comparative advantage require separate live measurement.

## Development disclosure

The project was implemented with OpenAI Codex. The unconfigured app displays a prewritten example. End-to-end tests against Gemini require a configured Firebase project and supported Chrome installation.

For a live, controlled comparison, open `/comparison.html` on the configured Firebase Hosting deployment and select **Run four comparisons**. The evaluation sends eight synthetic requests using one cloud model. Save the JSON and score each output against the reference actions for omissions and unsupported or incorrect owner/deadline values. Score flagged excerpts separately from generated actions. The browser captures model time, not human review time.

### Demonstrate a last-minute instruction change

The example changes the west-door lock check from Riley at 08:30 to Jun at 09:15. Expand **Replaced** to see the earlier source. The review list and copied handoff use the current instruction. This behavior requires an explicit English `Update:` or `Correction:` prefix, a matching task phrase, a clock deadline and one unambiguous preceding instruction. Other wording and ambiguous matches remain available for review.

The main app defaults to English. Select Korean in the header without leaving the current draft. Add `?lang=ko` or `?lang=en` to choose explicitly. The Korean UI includes a Korean example and Korean labels in both copy formats. A Korean update can be paired when it begins with `변경:` or `정정:`, uses the same task wording and gives a clock deadline in the form `09:15까지`.

The workspace opens ready for a new shift note. Choose **Load example** or open `?demo=1` for the prewritten walkthrough. The example and language options can be combined as `?demo=1&lang=ko`.
