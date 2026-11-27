---
id: US-4.2.3
story: US-4.2
sprint: 4
assignee: Cody
estimate_hours: 1
---

# Let posters open an Event Requests page from the side menu

## Description
Serves US-4.2. Posters need a place to see requests for events. This adds an "Event Requests" link to the side menu that only posters can see, and a page at `/posterRequests` for it to open. Out of scope: listing real requests on the page, approving or denying requests, and restricting who can open the page by typing its address.

## Specs
- The side menu has an "Event Requests" link that goes to `/posterRequests`.
- The link only shows when the signed-in user's role is `poster`. It does not show for attendees or for signed-out visitors.
- `SideMenu` takes an optional `isPoster` prop that defaults to `false`. Links marked `po   sterOnly` are hidden unless it is true. This filtering is done in `src/app/SideMenu.tsx`.
- The calendar page passes `isPoster` (true when `session.user.role === 'poster'`) to `SideMenu`.
- Clicking the link closes the menu and opens `/posterRequests`.
- The `/posterRequests` page shows the shared page header and a content area. For now the content area is a placeholder embedded frame titled "Temp". The page is in `src/app/posterRequests/page.tsx`.

## Requirements
- Use the existing `SideMenu`, `PageHeader`, and session check (`authClient.useSession()`).
- The Calendar, Request an Event, and Feedback links keep working unchanged for everyone.
- Closing the menu with the Escape key, the backdrop, or the 'x' button keeps working.
- Hiding the link is not access control. Restricting the page itself, and any API behind it, is handled separately.

## Acceptance criteria
1. When signed in as a poster, opening the menu shows an "Event Requests" link that points to `/posterRequests`.
2. When signed in as an attendee, the menu does not show "Event Requests".
3. When signed out, the menu does not show "Event Requests".
4. Clicking "Event Requests" closes the menu and opens `/posterRequests`.
5. The Calendar, Request an Event, and Feedback links still appear for everyone and point to `/`, `/request`, and `/feedback`.
6. Pressing Escape or clicking the backdrop closes the menu.
7. `/posterRequests` shows the page header and the content area.
