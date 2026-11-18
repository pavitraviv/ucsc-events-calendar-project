---
id: US-3.3.1
story: US-3
sprint: 3
assignee: Angelica
estimate_hours: 2
---

# Adding Flyers to a Post, Editing View, and Calendar View

## Description
Serves US-3.3. This task covers adding an option to upload/remove a flyer to an event posting. 

## Specs
- Posters are able to upload/remove a flyer to/from an event posting.
- Viewers are able to see a flyer upon clicking on an event posting.
- Flyer size complies with the Vercel requirements (4 MB max upload).
- Flyer gets uploaded to a Supabase bucket and its URL is saved with the event.

## Requirements
- Only users with the poster role can upload or remove flyers.
- Accepted file types: PNG, JPG, WebP, GIF. Files over 4 MB are rejected with an error message.
- Flyer is visible to both posters (edit form preview) and viewers (event details popup).
- Removing/replacing a flyer, or deleting the event, also deletes the image file from Supabase.

## Acceptance criteria
1. A poster can attach a flyer when posting an event, and a preview is shown before posting.
2. After posting, clicking the event shows the flyer in the event details popup.
3. A poster can open the edit form for their event and see the saved flyer.
4. A poster can replace the flyer or remove it, and the change is visible after saving.
5. Files over 4 MB or of a non-image type are rejected with a clear message.
6. Removing a flyer, replacing it, or deleting the event removes the old file from Supabase Storage.
7. A user who is not a poster cannot upload a flyer.
