# Browser acceptance

Use the running React app with the real local Laravel API and synthetic accounts. The static prototype is the visual reference, not evidence that the implementation works.

For a feature, run the affected steps below and its agreed acceptance criteria. Before submission, run the complete journey:

1. In a clean session, register a test account, sign out, then sign back in. Check that the signed-out session cannot open the task list.
2. Create a task. In the description, press Enter to add a line break and Shift+Enter to submit. Open its detail, verify its generated key and contents, and reload to confirm it persists.
3. Edit it. Confirm that undoing a change disables Save and discarding restores the saved values. Save an actual change and confirm it persists after reload.
4. Mark the task complete, then incomplete. Confirm it moves between the correct lists. Delete it and confirm it stays gone after reload.
5. Sign in as a second test user and confirm the first user's remaining tasks are not visible. Cover read and mutation authorization and key non-reuse and concurrency in backend tests, not only in the browser.

Record the scenario, expected and actual results, and any unverified step in the handoff or PR. If something fails, fix it and rerun the affected steps before calling it done. Use an existing localhost-capable browser first. Consider one Playwright regression test when a browser-only check is repeatedly needed; do not make it a startup dependency.

For account-header changes, use a synthetic user with a long surname at a narrow viewport. Verify that the page does not scroll horizontally, the menu keeps the full accessible name, and it opens and closes with the keyboard.
