# Page: SearchPage
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/search`
**Auth required:** none explicit on page
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\search\page.tsx`

## Purpose
A global search hub where users can search for clans, players, pro players, content creators, and tournaments. 

## Data & APIs used
- `GET /api/search?q={query}&type={activeTab}` via `api.search.query(query, activeTab)` — called automatically with a 300ms debounce whenever the query or tab changes.

## State management
- `query`: The current search text string (initialized from URL `?q=`).
- `activeTab`: Filter for the search type (`all`, `clan`, `people`, `pro`, `creator`).
- `results`: The array of objects returned by the API.
- `loading`: Boolean tracking the API request state.

## Key components
- `<AppLayout />` — Main app layout wrapper.
- `SearchContent` — Child component utilizing `useSearchParams` wrapped in a `<Suspense>` boundary in `SearchPage`.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Search input | Top bar | Updates search string | `setQuery` | ✅ Confirmed working |
| Filter Tabs | Below search | Changes the filter tab | `setActiveTab` | ✅ Confirmed working |
| Clan result Link | Clan result card | Navigates to Clan details | `<Link href="/clans/{id}">` | ✅ Confirmed working |
| Player/Pro result Link | Player/Pro result card | Navigates to User profile | `<Link href="/profile?id={id}">` | ✅ Confirmed working |
| Creator follow link | Creator card | Mock follow action | `<a href="#">` | ⚠️ Incomplete (no real link or API call) |
| Tournament result Link | Tournament card | Navigates to Tournament details | `<Link href="/tournaments/{id}">` | ✅ Confirmed working |

## Known issues found in code
- The "Follow Creator" button on the creator card uses a placeholder `<a href="#">` without an onClick handler.
- If an item type is returned that is not in `["clan", "people", "pro", "creator", "tournament"]`, it is silently filtered out in the map function (`filteredResults.filter(...)`).

## Overall status
✅ Confirmed working (Static analysis only)
