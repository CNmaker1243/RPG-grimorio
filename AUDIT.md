# RPG application audit — 2026-11-12

## Corrected and verified
- Active membership now gates all character read/update/delete and inventory read paths. Removing the test player's membership hid characters, items and assignments and rejected further rolls. Existing data is preserved.
- Internal trigger helpers are no longer exposed as callable anonymous/authenticated RPCs. Required authenticated application RPCs remain available and enforce their own authorization.
- Sign-out clears cached private queries; campaign membership is revalidated periodically. Realtime campaign filters avoid unrelated campaign refreshes.
- Redirect validation rejects backslashes/control characters. Invalid invites offer a working return to the panel; signed-out invites offer an inline sign-in action.
- Confirmation redirects return to the public auth page. Google failures are caught and duplicate requests blocked. Delivery and OAuth completion remain unverified below.
- Damage is labelled as rolled, not applied to HP; no automatic bonus or HP mechanics were introduced.

## Observed tests
- 25 automated tests pass, covering permitted dice, quantities, sums, success pools, success counting, damage parsing, highest-die comparison, both attribute tie outcomes, full-tie reroll decisions, campaign insertion and redirect regressions.
- 36 authenticated browser/Data API assertions passed using the requesting account as a player in an isolated test campaign: other sheets hidden/unmodifiable, cross-campaign reads empty, administrative writes blocked, skill maxima and per-template quotas enforced, all seven dice types and combined sums correct, direct roll insert/update/delete blocked, five-d10 pool derived from Intelligence 3 + Investigation 2, and three-d20 attack derived from Strength 3.
- 16 additional authenticated assertions passed: skill/difficulty/role/assignment/item modifications blocked for a player, invalid d2 and excessive dice rejected, GM item customization and quantity updates persisted, multiple templates and sheets supported, used template deletion rejected, and cross-campaign item assignments/combats blocked.
- GM UI flow tested: create template/attribute/skill/test, create two sheets, save values, create/assign weapon, attack, choose defense, roll defense and damage. Observed attack [20,3,17], defense [4,8], damage 1d6+2 = 5; result read back from persisted combat rows.
- Campaign creation/deletion, invitation code entry, invitation link entry and invalid-link recovery exercised through the UI.
- Sheet changes and dice results survived reload and sign-out followed by restoration of a valid session. This is not a password-login test.
- Two browser pages with the same authenticated account received live dice history without reload. Independent user identities are not yet verified.
- At 384×682, panel, global sheets, campaign room, campaign sheets, items and GM panel had no horizontal overflow. Desktop sheet, room, mobile GM panel, invite and final combat screenshots inspected. No page runtime exceptions in the central player flow.
- Basic scan recheck found no issues. Deep scan identified three access-revocation findings; each was fixed and verified as the authenticated caller. Database linter anonymous helper warnings were removed; 16 authenticated SECURITY DEFINER notices remain for deliberately authenticated application RPCs/policy helpers, not proof of an exploit.

## Not certified / follow-up requirements
- New-account email delivery/confirmation, password login/recovery and full Google OAuth completion require a real account/provider flow; no hosted auth settings were changed or certified.
- Realtime between two distinct signed-in people requires a second authorized account/session. The same-account two-page test does not establish this.
- Attribute/full ties and reroll selection pass unit tests; a forced full-tie database duel was not performed. Random combat UI test was a non-tie.
- Not every delete/edit control or failure/retry state has been individually exercised. Long-page pointer selection in the GM test encountered an offscreen menu; keyboard selection completed the flow. This pointer-placement case remains unverified and must not be claimed fixed.
- A complete audit is not a guarantee against every vulnerability or concurrency race. Remaining verification gaps prevent claiming universal production readiness.

All audit campaigns and their rows were removed after testing; real campaign data and the existing visual identity were retained.

## Functional maintenance follow-up

### Confirmed defects and targeted changes
- A defensive attribute of zero was accepted by `combat_set_defense`, advancing to `awaiting_defense`; `combat_defend` then rejected the roll. The RPC now rejects that selection before changing state, and the UI excludes zero-valued options. An authenticated test confirmed the rejected selection retains `awaiting_defense_attribute`, followed by a successful selection and defense roll after correcting the sheet value.
- Clearing a numeric sheet field left Save enabled and serialized an invalid value; negative combined quantities were silently omitted. Draft guards now reject empty/NaN/fractional/out-of-range values, with seven added unit/hook regressions covering sheet values, skill maxima, combined quantities, inventory quantities and realtime lifecycle.
- The multi-table realtime channel failed to update a player's inventory even though the same player could read the assignment and a separate diagnostic subscription received its event. Independently cleaned-up channels per table corrected the observed dispatch failure. Campaign routing is checked in callbacks; primary-key-only delete events invalidate caches. No read policy was loosened.
- Campaign settings were subscribed to but `campaigns` was absent from the live publication. The existing publication now includes it; a campaign rename appeared automatically to the player.
- The latest-20 combat query could hide older actionable combats. Active states are fetched independently of the capped completed list. Deleted attackers no longer expose a damage button to the GM, and a pending-damage win now exposes the existing cancel action. These query/control changes were source-reviewed but their long-history/deletion edge cases are not yet end-to-end certified.
- Item property inputs now match existing backend length limits, inventory quantities reject invalid writes and refresh displayed values, and sheet/skill/test/campaign numeric inputs no longer send obviously invalid values.

### Verification performed during maintenance
- 32 automated tests passed in eight files; existing dice, success-test, combat and campaign tests were preserved.
- Two distinct authenticated identities (requesting account as GM and a disposable player) received each other's free rolls through the UI without reload or navigation. This replaces the earlier same-account-only verification limit, but does not certify three simultaneous identities.
- In the same two-user flow, item delivery, quantity update to three and removal appeared automatically on the player's inventory screen. Campaign rename appeared automatically as well.
- Authenticated Data API checks exercised all seven allowed dice with two results each, result ranges/sums, combined 2d6+3d8+2, character identity, persisted results, rejection of d2, immutable history, private GM sheet visibility and blocked player item creation.
- Success-test RPC used attribute 3 plus skill 2 to produce five d10, counted each result >=6, compared against difficulty two and blocked player difficulty changes. Item deletion, skill deletion with dependent-test cascade, used-template deletion rejection and final disposable campaign deletion succeeded.
- Valid sheet changes saved through the UI; empty, negative and oversized numeric attributes disabled Save. Negative combined quantity disabled rolling. A 390×844 screen had no horizontal overflow; desktop/mobile screenshots were inspected. No page runtime exceptions occurred in the final flow.
- The automatic preview build/type validation ended with `build OK`; no manual build/typecheck was run because the platform performs them.
- Full lint was executed and failed with existing/project-wide formatting findings (1519 findings at that checkpoint, mostly formatting). Functional lint with formatting disabled still reported the existing intentional redirect control-character regex and seven refresh warnings. Focused lint of the added tests and changed realtime hook passed with formatting disabled. No broad formatting rewrite or protection removal was performed.
- Current hosted redirect allow-list and Site URL were read successfully; no auth configuration was changed. These values do not certify signup, email delivery, password or Google completion.

### Remaining issues and manual verification
- Password recovery has no existing request/reset UI or recovery event handling. It is absent, not certified working; this maintenance did not add a replacement authentication system.
- Signup/confirmation email delivery, password login, logout/re-login via actual credentials and complete Google OAuth remain untested provider flows. Restored authorized sessions are not password-login evidence.
- Test two players plus a GM simultaneously, network interruption/reconnect, live template/skill/character edits, removed-player revocation on an already-open screen and all editor controls individually.
- Force an actual backend full tie/reroll, exercise damage/win/cancel after character deletion and more than twenty recent fights, and verify every delete control through the UI. Unit tie tests are not a forced RPC-tie certification.
- Audit-only campaigns were deleted after every browser run. RLS, existing tables/relations, random generation, rules, palette and visual organization were preserved.