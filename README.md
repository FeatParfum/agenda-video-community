# Agenda Video — Community Edition

**An independent, open-source scheduling and production workflow platform for creative teams.**

Each installation uses its own database and owner account. This community edition contains no organizational data, credentials, private calendars or branded assets. It is not connected to any existing deployment.

Agenda Video brings video recording requests, production briefs, scheduling, and post-recording follow-up into a single workspace. Built from the perspective of a creative professional in Brazil, it addresses a familiar operational problem: coordinating multiple stakeholders, limited recording time, and production requirements without losing information across spreadsheets and messages.

The project aims to make structured audiovisual workflows more accessible to small creative teams, educational institutions, agencies, and independent production groups.

## What it does today

| Workflow | Implemented functionality |
| --- | --- |
| Recording calendar | Monthly view of recording dates, booking availability, and scheduled time. |
| Booking requests | Reserve recording time, manage personal reservations, edit or cancel requests subject to booking rules. |
| Production briefing | Six-step guided form covering recording requirements, content, visual identity, soundtrack and tone, notes, and script links. |
| Schedule management | Administrative drag-and-drop ordering, sequential time calculation, gaps between recordings, and schedule recalculation. |
| Exceptions | Block recording weeks with a reason and manage exceptional bookings within role-based deadlines. |
| Team management | Protected owner, delegated administrators, ordinary members, account management, and activation/deactivation. |
| Post-recording follow-up | Submit recording outcomes, record missing or additional video work, and attach video links. |
| Reporting | Export recording schedules and briefing details as CSV. |

The default workflow is tailored to Brazilian Portuguese-speaking teams, with Monday recording sessions and deadlines based on Brasília time. Making these rules configurable is a key next step.

## How the workflow works

1. **Plan:** a team member selects a recording date and requests a time allocation.
2. **Brief:** the requester completes a guided production brief and adds the script link.
3. **Organize:** an administrator arranges bookings, allocates time, and handles exceptions.
4. **Record:** the team uses the resulting schedule to coordinate the recording session.
5. **Follow up:** recording outcomes and video links are documented, and the schedule can be exported for reporting.

## Technical stack

- **Application:** Next.js 16, React 19, TypeScript
- **Styling:** Tailwind CSS 4
- **Data:** PostgreSQL through the Neon serverless driver
- **Scheduling:** date-fns and a dedicated time-allocation module
- **Interactions:** dnd-kit for sortable booking lists
- **Tooling:** Node.js 22, npm, ESLint

## Repository structure

```text
src/
  app/           Application routes, administrative views and server actions
  components/    Briefing wizard, sortable lists, reporting and shared UI
  lib/           Database access, scheduling rules and session helpers
  types/         Type declarations
tests/           Automated unit tests
```

## Local development

> Development-stage software. Use an isolated test database and synthetic data only. The authentication changes require deliberate activation and an administrator bootstrap. Review and test deployment separately from any live database.

### Prerequisites

- Node.js 22.x and npm
- An isolated PostgreSQL database compatible with the Neon serverless driver

```sh
git clone https://github.com/FeatParfum/agenda-video-community.git
cd agenda-video-community
npm ci
```

Create an untracked `.env.local` file with the connection string for your **test** database:

```dotenv
DATABASE_URL=your_test_database_connection_string
AGENDA_SECURE_AUTH=1
AGENDA_BOOTSTRAP_ADMIN_NAME=Demo owner
AGENDA_BOOTSTRAP_ADMIN_PASSWORD=replace_with_a_unique_strong_password
# Optional: enable name selection only behind a trusted internal access boundary.
# AGENDA_TRUSTED_MEMBER_ACCESS=1
```

The application also recognizes `POSTGRES_URL` and `POSTGRES_PRISMA_URL`. Database tables are initialized by the application. Never connect a local evaluation to a live organizational database or commit environment files. Choose a unique password of at least 12 characters and remove both bootstrap variables after the owner has been provisioned.

```sh
npm run dev
```

Open http://localhost:3000 in a browser. Sign in with the exact bootstrap owner name and password. The owner may grant or revoke delegated administrator roles and generate a personal invitation for each delegated administrator. The recipient chooses their own password on the first-access page using the invitation. Ordinary members are created without passwords and can select their names when trusted member access is enabled.

### Authentication and deployment

Administrative accounts use salted scrypt password hashes, random expiring server-side sessions, role-based access checks, and an account-level login attempt limit.

- **Owner:** immutable through the application; manages delegated administrators and the team.
- **Delegated administrator:** manages scheduling, reports, and ordinary member accounts, but cannot disable, demote, or reset the owner or change administrative roles. Owner-issued activation invitations expire after 24 hours, are single use, and are stored only as token digests. Each administrator chooses their own password.
- **Ordinary member:** has no individual password. If `AGENDA_TRUSTED_MEMBER_ACCESS=1` is set, members select their names and enter the booking workflow without individual identity verification. This opt-in mode allows impersonation among ordinary members and must only be used inside an independently access-controlled internal environment (such as an authenticated organizational gateway). It is not appropriate for an internet-facing public deployment. The setting defaults to off; administrative accounts can never use this path, and sessions issued through it become invalid when the setting is turned off.

The activation flag is intentionally required before database access. For an existing installation, plan a maintenance window, back up the database, disable obsolete deployments, specify the existing active owner's exact name and a fresh password for bootstrap, issue one-time invitations for delegated administrators, and verify access in an isolated staging environment before production. Do not reuse legacy credentials. The application preserves existing team and booking records.

Other available scripts:

```sh
npm test
npm run lint
npm run build
npm start
```

## Proposed six-month roadmap

The following milestones represent planned work, not features already implemented or a guaranteed release schedule.

| Period | Milestone |
| --- | --- |
| Month 1 | Validate the authentication and session changes with end-to-end database tests; introduce a safe demo dataset and documented setup. |
| Month 2 | Add automated tests for allocation, booking deadlines, permissions, and edge cases; establish continuous integration. |
| Month 3 | Make recording days, time windows, time zones, and booking policies configurable. |
| Month 4 | Improve mobile usability, keyboard navigation, accessible forms, error handling, and internationalization foundations. |
| Month 5 | Strengthen reporting, database reliability, and the workflow for recording and delivery status. |
| Month 6 | Prepare a documented release, gather feedback from potential users, and establish contribution guidance and maintenance practices. |

## Why this project matters

Creative teams often have limited recording capacity and many requests competing for the same resources. A shared calendar alone cannot capture the creative, logistical, and editorial context behind each recording.

Agenda Video combines time allocation with structured briefs and follow-up. Its intended impact is to reduce coordination friction, improve production readiness, and make recurring video workflows easier to manage.

The longer-term ambition is to turn a workflow built around a specific team into an adaptable tool for other creative teams, especially those that cannot justify expensive enterprise production software.

## Project status and contributing

This repository contains an early implementation. The current interface is in Brazilian Portuguese, and some scheduling assumptions are specific to the default workflow. Adoption metrics, production readiness, and accessibility conformance have not yet been independently verified.

Feedback and reproducible bug reports are valuable. When reporting an issue, include expected behavior, actual behavior, and steps to reproduce with synthetic data. Do not include credentials, personal information, client scripts, or private production materials.

The original project source code and documentation are released under the [MIT License](LICENSE). Third-party dependencies, fonts, trademarks, institutional branding and other third-party assets remain subject to their respective rights and licenses; they are not relicensed by this project. Do not include private production materials or personal data in contributions.

## Author

Created by Matheus Tuzuki, a Brazilian creative professional working at the intersection of design, audiovisual production, workflow management, and software development.

Repository: https://github.com/FeatParfum/agenda-video-community

