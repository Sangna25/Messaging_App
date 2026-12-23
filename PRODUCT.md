# PRODUCT.md

## Product
**Weave** is a real-time messaging application for private and group conversations, where messages can become actionable personal tasks.

Suggested tagline: “Where conversations become progress.”

## Verified features and rules
- Email OTP and Google sign-in; protected app routes and guest-only login/registration.
- Private and group conversations; group invite codes, membership, admin transfer, group details, and group photo/name management.
- Message categories: General, Decision, Task, and Update. Task-category messages create a task for the sender, optionally with a deadline.
- Message edits/deletes are sender-only; completed task messages cannot be edited or deleted. Delivery and read receipts update over Socket.IO.
- User profiles, profile photo and bio editing, user search, connection requests, and account soft deletion.
- My Tasks shows pending work; My Work shows completed work. Task status and task details can be managed.

## Stack and architecture
- Frontend: React 19, React Router 7, Axios, Socket.IO client, Lucide React, Vite; styling is in `frontend/src/index.css`.
- Backend: Node.js, Express 5, Socket.IO, Prisma 7, PostgreSQL, JWT, Zod, Google auth, Nodemailer, Cloudinary, and Multer.
- React routes are declared in `frontend/src/Routes.jsx`; the authenticated shell uses shared navigation, a routed page outlet, and footer.
- Express mounts `/auth`, `/users`, `/conversations`, `/messages`, and `/tasks`. Authenticated APIs use JWT middleware; Socket.IO authenticates its connection with an access token. Prisma models users, conversations/members, messages/receipts, tasks/task groups, OTP verification, refresh tokens, and connection requests.
- Pages: `/login`, `/register`, `/` (Inbox), `/connections`, `/tasks`, `/work`, `/profile`, and `/users/:id`.

## Approved design direction
- Deep plum navigation `#493345`; softer Inbox surface `#F1EBF0`; warm ivory workspace `#FAF9F6`; rich plum actions `#76546E`; pistachio accent `#DDE9CB`; primary text `#493C45`; secondary text `#655760`; olive accent `#657A4D`.
- Parisienne is reserved for the lowercase `weave.` wordmark; Sora is used for major headings; Plus Jakarta Sans is used for interface text and messaging. Fonts load with suitable fallbacks.
- The authenticated shell uses three separated panels with restrained radii and 10–12px spacing. The Inbox includes the state-driven segmented category control, responsive conversation list, chat workspace, message categories and integrated composer.
- The approved authenticated shell and Inbox follow the supplied messaging-app reference. Other pages are not yet approved for redesign.
