# Weave

*Where conversations become progress.*

Weave is a real-time messaging and personal task management application that connects everyday conversations with actionable work.

Important decisions, commitments and tasks often get buried in long conversations. Weave addresses this by allowing users to categorize messages, create personal tasks directly from conversations and track their progress without switching applications.

---

## At a glance

**Real-time collaboration** · **Message-to-task workflow** · **Group permissions**

## Features

### Real-Time Messaging

- Private and group conversations
- Real-time message delivery using Socket.IO
- Message delivery and read receipts
- Message editing and deletion
- Conversation-based message filtering

### Message Categorization

Messages can be organized into four categories.

| Category | Purpose |
|----------|---------|
| General | Everyday conversations |
| Decision | Important conclusions and agreements |
| Task | Actionable commitments |
| Update | Progress reports and status updates |

### Task Management

- Create personal tasks directly from conversations
- Create standalone tasks
- Set optional deadlines
- Track pending and completed tasks
- Monitor task progress
- Maintain completed work history

### Group Management

- Create and manage group conversations
- Join groups using invitation codes
- Manage group members
- Transfer administrative privileges
- Customize group names and profile pictures

### Connections and Profiles

- Search for users
- Send, accept, reject and cancel connection requests
- View user profiles
- Customize profile pictures and bios

### Authentication and Security

- Email OTP authentication
- Google sign-in
- JWT-based authentication
- Protected routes
- Authenticated socket connections
- Role-based group permissions
- Input validation using Zod

---

## From Conversation to Completion

Weave integrates task management directly into the messaging experience.

1. Select the Task category while composing a message.
2. Add an optional deadline.
3. Send the message.
4. A personal task is automatically created for the sender.
5. Track the task through My Tasks.
6. Mark it as completed to move it into My Work.

Completed task messages are protected from further editing
or deletion to preserve work history.

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, JavaScript, Vite |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Real-Time Communication | Socket.IO |
| Authentication | JWT, Email OTP, Google OAuth |
| API Communication | Axios |
| Input Validation | Zod |
| Styling | CSS |

---

## Technical Highlights

- Event-driven real-time communication using Socket.IO
- User-specific socket rooms for targeted event delivery
- RESTful API architecture
- Relational database modeling using Prisma
- Authentication and authorization middleware
- Message ownership and group membership validation
- Integrated message-to-task creation
- Task lifecycle and completion tracking
- Protected frontend routing
- Responsive user interface

---

## Application Modules

| Module | Description |
|--------|-------------|
| Inbox | Private and group messaging |
| Connections | User discovery and connection management |
| My Tasks | Pending tasks, deadlines and progress |
| My Work | Completed tasks and work history |
| Profile | Personal information and account management |

---

## Project Structure

    Messaging_App/
    ├── frontend/          # React application
    ├── backend/           # Express server and database logic
    ├── PRODUCT.md         # Product requirements
    ├── PROGRESS.md        # Development progress
    ├── AGENTS.md          # Development guidelines
    ├── package.json
    └── ReadMe.md

---

## Run locally

Install dependencies separately in `backend/` and `frontend/`. Configure the PostgreSQL database, authentication, email and media services required by the backend before starting it. Start each application in its own terminal:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

This project is intended for local development; no public deployment is linked here.

## Project Documentation

- [Product Requirements](./PRODUCT.md)
- [Development Progress](./PROGRESS.md)

---

## Author

**Sangna Patel**

[GitHub](https://github.com/Sangna25)
