# Dice system
- [x] Diagnose and fix campaign creation failure reported by the user.
- [x] Add secure combined rolls and immutable history, preserving existing campaign permissions.
- [x] Add individual/combined selection, character selection, results, and live campaign history.
- [x] Test rules and authenticated desktop/mobile campaign flow.

# Custom sheets and success tests
- [x] Add template, skill, quota and success-test storage with server-enforced rules.
- [x] Add master editors and customizable character sheets.
- [x] Integrate d10 tests with public immutable dice history.
- [x] Verify rules and authenticated desktop/mobile flows.

# Items and combat
- [x] Add GM-only items (categories, bonuses, custom attributes/properties, safe damage formulas) with server validation.
- [x] Let the mestra assign items to character sheets and players view them.
- [x] Add d20 attack/defense duels with highest-die comparison, attribute tiebreak, reroll on full tie, and item damage on attacker win.
- [x] Record attack, defense and damage in the public immutable history with full combat details.
- [x] Verify rules, permissions and authenticated desktop/mobile flows.

# Full application audit
- [x] Review modules and correct confirmed access-revocation and invitation defects.
- [x] Exercise backend permissions as a real authenticated player and campaign owner.
- [x] Verify persisted rolls, same-account live updates and desktop/mobile navigation.
- [x] Record tested outcomes and explicit verification limits in AUDIT.md.
- [ ] Verify signup/email/password/Google completion — needs a real account/provider flow.
- [x] Verify live updates across distinct users — temporary player and requesting owner's sessions exercised bidirectional rolls and live inventory changes.
- [ ] Certify forced database tie/reroll and all pointer-selection states — unverified execution paths, not a readiness claim.

# Functional maintenance
- [x] Inspect current policies, RPCs, realtime, authentication and numeric inputs; preserve correct implementations.
- [x] Fix confirmed defects only and add focused regression tests.
- [x] Exercise changed flows and existing automated tests; document evidence and manual verification gaps.
- [ ] Verify three simultaneous identities (two players plus GM), forced RPC ties/rerolls and all deletion/editor controls — requires extended controlled flow tests; not certified.
- [x] Password recovery: request on /auth and public /reset-password page.
- [ ] Verify a real recovery e-mail arrives and the link opens /reset-password — needs a real inbox.

# Usability maintenance
- [x] Review existing navigation, sheets, editors and reusable controls without changing RPG rules or identity.
- [x] Improve campaign hierarchy, character sheets, combat/test feedback, inventory and shared loading/empty/error/confirmation states.
- [x] Verify GM/player flows and desktop/tablet/mobile layouts; run regression tests and document remaining manual checks in UX-AUDIT.md.
# Complementary brand audit
- [x] Inspect accessible internal screens at mobile, tablet and desktop without creating data.
- [x] Apply semantic positive colors and reuse the logo for existing page-level loading.
- [x] Run regression tests and validation; document screen-by-screen evidence and blocked checks in BRAND-AUDIT.md.

# Free skill tests
- [x] Replace advance-test UI with owned-character skill requests and GM resolution.
- [x] Add secure, idempotent request RPCs and live request/history refresh; preserve legacy history.
- [x] Validate both authorized roles using the existing Gerson Pastelão player and requester GM, without new characters or campaigns.
- [x] Run available tests and authorized browser checks; record limits in SKILL-TEST-AUDIT.md.
- [ ] Certify direct GM tests and simultaneous distinct-character/skill requests — requires authorized real sheets with suitable skills; no demonstration data.

# UI organization refinement
- [x] Inspect real campaign, GM and character screens and identify remaining density problems.
- [x] Refine main areas, secondary editors and sheet groups without changing logic or data.
- [x] Run regression tests and multi-width visual checks; record evidence and limitations in UI-ORGANIZATION-AUDIT.md.

# UX and onboarding
- [x] Setup checklist from real data, sheet/test/item hints, combat step flow, unified "Testes de perícia" naming.
