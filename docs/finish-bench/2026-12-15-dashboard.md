# Arcane live dashboard Finish Bench

Reviewed the signed-in dashboard on the MacBook Air at `127.0.0.1:3552/dashboard`. The running revision was `db536a28`. The existing Arcane design was the baseline. This was a read-only review.

## Findings and resolutions

1. [x] **PASS · Alert severity.** Each alert displays its localized severity before its title. The live label fit at 320 and 1280 CSS px. On December 15 the listener confirmed hearing “Critical” with the alert title in VoiceOver.
2. [x] **PASS · Agents table scroll discovery.** On December 15 the listener confirmed hearing “Agents table” and the left and right arrow instructions. The visible hint names the keyboard-focusable scroll region. At 768 px, Tab reached it with a 2 px outline. Right Arrow moved the table from 0 to 40 px, Left Arrow returned to 0, and Tab continued to docker-desktop. The table was 985 px wide in a 609 px area. At 1600 px it fit and the extra tab stop disappeared. At 375 px the layout used cards. With VoiceOver on, the focused native element read “Agents table. Use left and right arrow keys to scroll.” VoiceOver was turned off after the pass.
3. [x] **PASS · Alert wording.** On December 15 the live dashboard showed “8 in the past 24 hours” and “Image update check completed: 44 checked, 1 error.” The badge fit at 320 and 1280 CSS px. The dashboard corrects the wording of older summaries at display time. New image-check summaries use singular or plural wording when recorded.
4. [x] **PASS · Metric animations.** The CPU, memory and disk meter fills and markers now transition only their transforms. The live dashboard reported 700 ms with normal motion and no transition with Reduce Motion enabled. At 375 and 1280 CSS px, all markers stayed aligned with their fills and page width matched the viewport. The component’s two Hallmark motion failures cleared. The Mac’s original motion preference and the Agents table view were restored.

## Gate evidence

| Check | Result and scope |
| --- | --- |
| Authenticated workflow and factual metrics | PASS. The dashboard showed the local agent online and 5 of 13 containers running, matching Docker. Activity Center opened by keyboard and showed recent successful image checks. |
| Focus and sorting | PASS on the sampled path. Tab reached the agent link and alert controls with a visible 2 px outline. Enter selected Newest. Escape closed Activity Center and returned focus to its trigger with a 2 px ring. Impact and the original viewport were restored. |
| Reflow | PASS for page width at 320, 375, 768 and 1280 CSS px. Document width equaled viewport width at every sample. At 375 px the alert text wrapped and the View action remained visible. The tablet scroll issue is item 2. |
| Contrast | PASS for the sampled light-theme alert text. The heading and title measured about 19.79:1 and the detail 5.51:1 against white. The earlier review covered meaningful dashboard and container text in both themes. A whole-page contrast retest in both themes was not run on this revision. |
| Edge cases | PASS in isolated tests. All four tests passed for the 24-hour cutoff, out-of-memory events arriving in either order, a later exit after restart, and matching container IDs in separate environments. Empty, loading, refresh failure and offline states passed the earlier isolated component review. No live outage or container termination was induced. |
| Spoken output | The earlier listener-confirmed results apply to the Containers table. Live inspection of the dashboard accessibility tree established the missing row severity and Agents scroll hint. A new VoiceOver listening pass was not run. |
| Hallmark | Scanned 24 dashboard files. Eight floor failures, three reflex findings and four warnings. The independent renderer reached the signed-out entry screen, so its field-edge and input-size results apply only there. Static flags for focus and reduced motion have global CSS equivalents. Punctuation and separator style flags were retained as upstream design conventions. Item 4 remains actionable. The authenticated workflow and layout were tested separately on the live page. |
| Service and inventory | PASS. Docker reported Arcane healthy. All 13 containers had identical IDs, image IDs, states, start times and restart counts before and after this review. |

All four findings from this dashboard review are closed. The gate evidence above records the original audit. The numbered resolutions and deployment checks record the subsequent retests.

## Item 1 deployment

The local build `db536a28-severity-0b66f4f3fb` passed formatting, lint, four alert tests and the production build. Arcane reported healthy on its original data volume. All 12 sibling containers retained their IDs, image IDs, states, start times and restart counts. The previous image remains tagged `arcane-air:dashboard-db536a2` and its Compose configuration is saved in `compose.before-alert-severity.yaml` in the staging directory.

## Item 2 deployment

The local build `db536a28-agents-c648e94e78` passed formatting, lint, four alert tests and the production build. The Arcane container is healthy on the original data volume. Its previous image and `compose.before-agents-scroll.yaml` are available for rollback. The inventory comparison covered the 12 other containers, including IDs, states, image IDs, start times and restart counts.

## Item 3 deployment

The local build `db536a28-wording-9a43b61fdc` passed formatting, lint, the production build, four dashboard tests and the backend image-check test. Docker reported Arcane healthy on its original data volume at 127.0.0.1:3552. All 12 other containers retained their IDs, images, states, start times and restart counts. The previous image is retained with `compose.before-alert-wording.yaml`.

## Item 4 deployment

Build `db536a28-meter-8febccbdac` passed formatting, lint, four dashboard tests and the production build. Docker reported Arcane healthy on its original data volume, bound to 127.0.0.1:3552. All 12 other containers retained their IDs, images, states, start times and restart counts. The previous image remains available through `compose.before-metric-motion.yaml`.
