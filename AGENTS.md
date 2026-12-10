<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Campaign dice architecture
- Create campaigns with a client-generated UUID and an insert without RETURNING; the owner membership trigger must finish before subsequent member-scoped reads.
- Generate campaign dice through the database RPC, with cryptographic randomness and membership/character checks; never generate or accept results from the browser.
- Keep dice history append-only for application users and snapshot roller/character names with typed groups so later edits cannot change recorded rolls.
- Keep selection validation in `src/lib/dice.ts` and render recorded groups through `DiceResults` so the latest result and history agree.

## Custom sheets architecture
- Store campaign templates, linked skills and per-member type quotas separately; validate sheet data and limits in database triggers so browser requests cannot bypass master settings.
- Keep template field IDs stable across renames and store character values by those IDs; template deletion is restricted while sheets use it.
- Free skill tests use owned-character request RPCs and GM-only resolution with a row lock, idempotency and a single pending request per character/skill; snapshot results in existing dice history, retaining deprecated definitions without exposing advance registration.
- Use `src/lib/sheets.ts` for sheet parsing, `src/lib/skill-tests.ts` for request queries/selection, and `useSheetUpdates` for scoped live request/history refresh; separate all pending requests from bounded resolved history so actionable requests remain visible.

## Items and combat architecture
- Items, sheet assignments and combats are validated by database triggers and security-definer RPCs (combat_attack, combat_set_defense, combat_defend, combat_reroll_attack, combat_damage, combat_cancel); the browser never decides outcomes.
- Damage formulas are parsed by parse_damage_formula (SQL) mirrored in src/lib/combat.ts — a restricted dice-expression parser, never eval.
- Combat rolls reuse roll_dice_combined and are tagged roll_mode='combat' with a combat_data snapshot in dice_rolls, so the public history stays the single source of truth.
- Players cannot read other characters; combat target selection uses the combat_roster RPC (id/name/owner only).

## Audit access boundaries
- Require active campaign membership for character and inventory reads and writes, including former owners, so removal revokes every related access path.
- Clear query caches on sign-out and periodically revalidate campaign membership; scoped realtime subscriptions avoid unrelated campaign refreshes.
- Keep public invite pages public with an inline sign-in action and return confirmation links to the public auth page before protected navigation.

## Maintenance validation
- Keep numeric draft validation in `src/lib/validation.ts` and sheet-specific checks in `src/lib/sheets.ts`; invalid drafts must not serialize NaN into backend writes.
- Fetch active combats separately from bounded completed history so newer fights cannot hide actionable combat states.
- Use one independently cleaned-up realtime channel per sheet table; filter campaign rows in callbacks, accept primary-key-only DELETE events and refresh on subscription to recover missed changes.

## Shared presentation patterns
- Use Feedback components for loading, empty and retryable query errors so unavailable data is never presented as a successful empty list.
- Use ConfirmProvider's promise-based AlertDialog for destructive actions; preserve existing mutation handlers and restore focus to the invoking control on cancellation.
- Keep campaign tools in the existing campaign room with named in-page anchors; campaign resources remain distinct existing routes.
- Use PageLoadingState only for an existing whole-page content wait and LoadingState for local lists; this preserves non-blocking skeletons without adding asynchronous states.
- Use the existing success variant for saves and positive confirmations, not neutral creation/navigation or destructive actions; this keeps semantic color hierarchy consistent.
- Use app-panel for independent areas and section-group/list dividers for related content, avoiding redundant nested cards; native details keeps secondary template editors mounted and discoverable while reducing page density.
- Campaign routes use the hybrid-terminal direction (route-local CSS, IBM Plex Mono loaded in the campaign layout head); character sections are tabs whose panels stay mounted via `hidden` so one controlled draft survives tab switches.
- Terminal styling lives in styles.css utilities (app-panel flat module with mono uppercase title, section-group hairline, section-nav, cx-label) and fonts in __root.tsx: Chakra Petch (--font-display, titles and panel titles), IBM Plex Sans (--font-sans, body, nav, labels, buttons), IBM Plex Mono (--cx-mono/--font-mono, technical and numeric data only); components keep semantic tokens so the identity changes in one place.

## Items
- Item category/damage type are labels only; deals_damage gates damage_formula (items_guard). Consumables use the locked, idempotent use_consumable RPC (roll_mode item_use); last unit deletes the link. Helpers in `src/lib/items.ts`.
- Weapon crits: items.crit_threshold/crit_multiplier (arma + damage only, cleared by items_guard) are snapshotted into combats at attack; combat_defend sets is_critical from attack_highest; combat_damage multiplies dice counts only. Mirrors in src/lib/combat.ts.
