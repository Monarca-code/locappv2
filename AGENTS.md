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

## Project rules (Locapp)

- Public catalog reads go through `src/lib/catalog.functions.ts` server functions with the publishable-key client (RLS as anon); owner writes happen in the browser client under RLS. Why: SSR loaders need public data without a session, and RLS is the single ownership check.
- Product/vendor images live in the private `locapp-media` bucket under `{userId}/…`; the DB stores storage paths and readers get signed URLs (server returns `/storage/v1/...` relative paths resolved by `mediaUrl`). Why: the workspace blocks public buckets.
- AI search runs server-side in `src/lib/ai-search.server.ts` via the Lovable AI Gateway, grounded only on Cloud records (vendors, products, contents). Why: no invented prices/stock; keys stay on the server.
- Leaflet is imported only inside `src/components/map/LeafletMap.tsx`, loaded lazily behind `<ClientOnly>` via `MapView`. Why: Leaflet touches `window` at import time and breaks SSR.
- Demo rows are flagged with `is_demo` and must always render a demo badge. Why: fictional data must never look real.
- Appwrite-imported rows keep their old IDs only in the private `legacy_records` table (service-role only, keyed by source table + legacy ID, with the old owner ID for vendors). Why: lets owners be re-linked after user import without exposing old IDs.
- Visual effects (surfaces, shadows, accent text) come only from the shared utilities and tokens in `src/styles.css`; components never hand-write glows, blurs, gradients or looping animations. Why: keeps one sober look that can be tuned in one place.
- One account may own several establishments (`vendors.owner_id` is not unique); the dashboard manages one selected establishment at a time and scopes its product queries by `vendor_id`. Why: owners asked for a separate dashboard per establishment.
- Per-establishment-type dashboard wording, fields, categories and price/stock rules live only in `src/lib/business-profiles.ts`, and the type accent colour comes from the `data-business` attribute (`--type` token). Why: one place to adapt every business type.
- Light/dark appearance is a `.dark` class on `<html>`: tokens are overridden in the `.dark` block of `src/styles.css`, the choice is saved in localStorage and applied before paint by the boot script from `src/lib/theme.ts`; components switch logos with `dark:` variants, never by reading the theme during render. Why: no white flash and no hydration mismatch.
- Homepage product density uses the optional ProductCard compact variant; listing maps open through FullscreenMap instead of occupying the results layout. Why: keep density changes local and maps from interrupting browsing.
- Verified platform knowledge lives in site-knowledge.ts and supplements the existing AI instructions; complete platform-help questions have local answers, while commercial and mixed questions retain live search. Why: explain the site without inventing catalog data or depending on catalog availability.
- Map rotation uses leaflet-rotate only in the lazy LeafletMap module, with two-finger gestures and icon controls; the GPS marker uses the consented coordinates and a persistent label. Why: rotate tiles and routes together while keeping pins aligned and location opt-in.
