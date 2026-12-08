# Approval Engine — Web UI

React front end for the [Approval Engine API](../../projects/ApprovalSystem): multi-level, rule-routed approvals for Finance, Purchase, HR and Medical requests.

## Run it

```bash
cp .env.example .env          # VITE_API_URL points at the API, including /api
npm install
npm run dev
```

The API must be running (`dotnet run --project ApprovalSystem.Api -- --seed` in the backend repo for demo data). The API's CORS policy allows any `localhost` port and `*.vercel.app`.

In development the sign-in page lists the seeded demo accounts (password `Demo@12345`). Set `VITE_SHOW_DEMO_ACCOUNTS=true` to show them in a production build, for example on a demo deployment.

| Script | Does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and production build |
| `npm run lint` | oxlint |

## What's where

```
src/
  shared/
    api/        http client (problem+json errors, 401 handling), typed endpoints, React Query hooks
    auth/       session (token, profile, roles) and useAuth
    layout/     app shell: sidebar (role-aware), top bar, notification bell
    routes/     routes (all lazy-loaded) and guards (RequireAuth, RequireAdmin, GuestOnly)
    ui/         component kit: Button, Card, Badge/StatusBadge, Modal, form fields, DataTable, charts
  features/
    landing/    public landing page
    auth/       sign in, registration
    dashboard/  personal and organisation overview
    requests/   list, create/edit (draft or submit), detail with approval path and timeline
    approvals/  approval queue and the approve / reject / return / escalate dialog
    workflows/  workflow list, detail editor (levels, rules), template builder
    users/      users, role assignment          (admin)
    directory/  departments, roles              (admin)
    audit-log/  audit trail                     (admin)
    notifications/, reports/, documents/
```

## How the UI follows the API's rules

- **Identity.** The approver is always the signed-in user. The UI never sends `approverId`.
- **Concurrency.** Every action sends the `rowVersion` it last read. On a **409** the UI reloads the record and asks the user to review and retry.
- **Errors.** `application/problem+json` responses are shown to the user as their `detail`. 401 signs the user out (except on the sign-in form), and 403/404/422 are not retried.
- **Admin.** A role named Admin, Administrator, SuperAdmin or System Administrator unlocks the Administration section and the configuration actions, matching the API's `Admin` policy. The API still enforces every permission. Hiding a control in the UI is only a convenience.
- **Request lifecycle.** Draft → Pending → In progress / Escalated → Approved, Rejected or Cancelled. Returned for revision lets the requester edit and resubmit, which starts a new cycle at level 1. Only the requester can edit, and only while the request is a Draft or Returned.
