---
id: US-4.3.1
story: US-4.3
sprint: 4
assignee: Pavitra Vivekanandan
estimate_hours: 2
---

# Let posters require RSVPs from students

## Description
Serves US-4.3. Posters can turn on RSVPs for an event, and students RSVP with their name and student ID. Out of scope: viewing the RSVP list and canceling an RSVP.

## Specs
- The event form has a "Require RSVP" checkbox, unchecked by default.
- If RSVP is required, the event details popup shows "First name", "Last name", and "Student ID" boxes and an "RSVP" button.
- If RSVP is not required, no RSVP section is shown.
- First name and last name cannot be empty. If either is empty, the popup shows "Enter your first and last name."
- A student ID must be exactly 7 digits. Anything else shows "Enter a valid 7-digit student ID."
- After RSVPing, the popup shows "You're RSVPed!"
- The same user can only RSVP once per event.
- RSVPs are saved through `POST /api/events/[id]/rsvp`.

## Requirements
- Use the existing event form and event details popup.
- Names and student IDs are only saved on the server and never shown to other users.
- Posting events without RSVP keeps working.

## Acceptance criteria
1. The event form shows a "Require RSVP" checkbox, unchecked for new events.
2. Events with RSVP turned on show the First name, Last name, and Student ID boxes and the RSVP button.
3. Events with RSVP turned off show no RSVP section.
4. A first name, last name, and 7-digit student ID are accepted and show "You're RSVPed!"
5. An empty first or last name shows "Enter your first and last name." and is not saved.
6. A student ID that isn't 7 digits shows "Enter a valid 7-digit student ID." and is not saved.
7. RSVPing to the same event twice does not save a second RSVP.