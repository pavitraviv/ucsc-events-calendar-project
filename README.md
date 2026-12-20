# UCSC Events Calendar

A collaborative web application built to help UC Santa Cruz students discover, post, and manage campus events.

Developed as a team project for **CSE 115A – Introduction to Software Engineering** at UC Santa Cruz.

## Features

- **Event Discovery:** Browse events posted for the UCSC community.
- **Event Creation:** Create events and upload event flyers through an event posting form.
- **Event Management:** Edit and delete events, with ownership checks to ensure users can only modify their own posts.
- **RSVP System:** Allow event organizers to enable RSVPs, collect student information, and optionally set attendance limits.
- **Feedback and Event Requests:** Embedded Google Forms allow students to submit feedback and request that events be listed.

## My Contributions

Worked on the following features as part of the development team:

- **Feedback and Event Request Forms:** Added navigation tabs and integrated embedded Google Forms for user feedback and event listing requests.
- **Event Posting:** Implemented `EventForm.tsx`, allowing users to create events and upload event flyers.
- **Event Editing and Deletion:** Implemented event modification and deletion functionality. Added `created_by` ownership checks in PATCH and DELETE API routes to ensure users can only modify or remove their own events.
- **RSVP Functionality (US-4.3.1):** Implemented optional event RSVPs, collecting students' first names, last names, and 7-digit student IDs. Added configurable attendance limits for event organizers.
- **Automated Testing:** Added Vitest tests covering both RSVP user stories in a separate pull request, while preserving the team's existing `vitest.config.mts` configuration.

## Technologies

- **Frontend:** Next.js, React, TypeScript
- **Backend:** Next.js API Routes
- **Database:** Supabase / PostgreSQL
- **Testing:** Vitest
- **Version Control:** Git, GitHub

## AI Tools

Claude was used throughout the development process as an AI-assisted development tool during the project for brainstorming, planning, implementation, debugging, code explanations, and testing. AI-generated suggestions and outputs were reviewed and incorporated as appropriate during development.

## Development Process

Developed using Agile/Scrum practices as part of a collaborative software engineering team.

- Sprint planning and task estimation using Planning Poker.
- Collaborative feature development and code reviews.
- User stories and incremental feature implementation.

## Team Contributions

This application was developed collaboratively. My contributions focused on event management, RSVP functionality, feedback integration, and automated testing. Other team members contributed major components including user roles, posting modes, Google authentication restricted to UCSC email addresses, and the Supabase/PostgreSQL migration.
