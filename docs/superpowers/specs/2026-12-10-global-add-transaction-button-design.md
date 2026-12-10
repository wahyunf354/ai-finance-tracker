# Global Add Transaction Button (Tab Bar Center)

**Date:** 2026-12-10  
**Status:** Approved for implementation  
**Branch:** `feat-create-button-add-on-tab-bar` (or current feature branch)

## Goal

Move the floating “+” (add transaction) button from the transactions page into the center of the global navbar/tab bar so it is available on every authenticated page. Clicking it opens the existing add-transaction modal on the current page (no redirect).

## Background

- Today the FAB lives only in `app/transactions/page.tsx` and opens `AddTransactionModal` via state in `useTransactions`.
- The bottom nav (`components/navbar.tsx`) is already global via `app/layout.tsx`.
- Desired mobile layout (center slot): Chat → Dashboard → **+** → Anggaran → Riwayat.

## Decisions

| Topic | Decision |
| --- | --- |
| Placement | Center of navbar, between Dashboard and Budget |
| Click behavior | Open `AddTransactionModal` on the current page |
| Architecture | Put button + modal + create state in `Navbar` |
| Desktop | Same center slot in the top nav (between Dashboard and Budget) |
| After create | Toast success; close modal. Transactions list refreshes on next visit/fetch to `/transactions` (no global list sync required) |
| FAB on transactions | Remove entirely |

## Architecture

### `components/navbar.tsx`

When user is logged in:

1. Render nav links with **+** inserted between Dashboard and Budget.
2. Own local state:
   - `isAddOpen: boolean`
   - `form: NewTransactionForm` (reuse type from `AddTransactionModal`)
3. On **+** click: reset form to empty defaults, set `isAddOpen = true`.
4. Render `AddTransactionModal` with open/close/submit/change handlers.
5. On submit: `POST /api/transactions` with JSON body; on success toast + close; on failure toast error.

Button styling: keep circular emphasis (reuse `btn-plus` / similar to current FAB: rounded-full, shadow, icon-only `Plus`). Slightly larger / more prominent than sibling tab icons so it reads as the primary action.

### `app/transactions/page.tsx`

- Remove the fixed FAB button.
- Stop wiring `AddTransactionModal` from this page.

### `app/transactions/_hooks/useTransactions.ts`

Remove add-only API surface no longer used by the page:

- State: `isAddOpen`, `newTransaction`
- Actions: `openAdd`, `closeAdd`, `handleCreate`, `setNewTransaction`
- Related imports / helpers used only for create (e.g. `emptyTransactionForm` if unused afterward)

Keep edit/delete/export/list behavior unchanged.

### Tests

Update `__tests__/components/navbar.test.tsx`:

- Assert **+** / add control is present (aria-label or role).
- Assert click opens modal (heading / form fields from translations).
- Mock `fetch` for create success path if covered.

Extend translation mock with `history.add_transaction` / `history.add_title` as needed.

## Out of scope

- Deep-linking (`?add=1`) or opening modal from other entry points
- Refreshing dashboard/budget data immediately after create without navigation
- Changing chat AI flow for creating transactions
- Redesigning the full tab bar beyond inserting the center action

## Success criteria

1. **+** appears in the navbar center on Chat, Dashboard, Budget, Transactions, and other pages where Navbar renders.
2. Click opens the existing add modal without navigating away.
3. Successful submit creates a transaction via the existing API and shows a toast.
4. No floating **+** remains on the transactions page.
5. Existing navbar tests updated and passing; no regressions to edit/delete on transactions.
