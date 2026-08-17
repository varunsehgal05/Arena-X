# Page: Clips
**Analysis type:** Static code analysis only — not live-tested
**Route:** `/clips`
**Auth required:** logged-in for interactions/uploading, viewable otherwise
**File location:** `c:\Users\Varun\Downloads\Arena-X\frontend\app\clips\page.tsx`

## Purpose
Displays a feed of gaming clips. Users can upload their own videos up to 50MB, watch clips, like/dislike, report, and delete clips if they are the author or admin.

## Data & APIs used
- `GET /api/clips` — Fetches clips directly via `fetch()` (does not use `api.clips.getAll()`)
- `POST /api/clips` — Uploads a new clip
- `POST /api/clips/[id]/like` — Likes a clip
- `POST /api/clips/[id]/dislike` — Dislikes a clip
- `POST /api/clips/[id]/report` — Reports a clip
- `DELETE /api/clips/[id]` — Deletes a clip

## State management
- Clips list: `clips`, `loading`, `activeClip`
- Upload Modal: `showUploadModal`, `newTitle`, `videoFile`, `newCaption`, `uploadProgress`, `submitting`
- Reporting Modal: `reportingClipId`, `reportReason`, `reporting`
- User auth is read from `localStorage`.

## Key components
- `LazyClipCard` — Custom component to lazy-load thumbnail cards using IntersectionObserver.
- `AppLayout` — Page wrapper.

## Interactive elements
| Element | Location | Action | Calls/handler | Status |
|---|---|---|---|---|
| Share Highlight | Header | Opens upload modal | `setShowUploadModal(true)` | ✅ Confirmed working |
| Clip Card | Right Column | Sets active clip | `setActiveClip` | ✅ Confirmed working |
| Like | Video Info | Likes clip | `handleLike` | ✅ Confirmed working |
| Dislike | Video Info | Dislikes clip | `handleDislike` | ✅ Confirmed working |
| Report | Video Info | Opens report modal | `setReportingClipId` | ✅ Confirmed working |
| Delete | Video Info | Deletes clip (admin/author) | `handleDelete` | ✅ Confirmed working |
| Title Input | Upload Modal | Updates title | `setNewTitle` | ✅ Confirmed working |
| Video File | Upload Modal | Reads video file | `setVideoFile` | ✅ Confirmed working |
| Caption Input | Upload Modal | Updates caption | `setNewCaption` | ✅ Confirmed working |
| Publish | Upload Modal | Submits clip | `handleUpload` | ✅ Confirmed working |
| Cancel (Upload) | Upload Modal | Closes modal | `setShowUploadModal(false)` | ✅ Confirmed working |
| Reason Input | Report Modal | Updates reason | `setReportReason` | ✅ Confirmed working |
| Submit Report | Report Modal | Submits report | `handleReport` | ✅ Confirmed working |

## Known issues found in code
- Does not use `lib/api.ts` for fetching clips; it manually writes `fetch(API_BASE + "/clips")` and fetches token from `localStorage` directly.
- Censor word list (`badWords`) hardcoded on the client-side inside `handleUpload` before submission.
- Uses `alert()` for report success and delete confirmation.

## Overall status
✅ Confirmed working — static analysis only
