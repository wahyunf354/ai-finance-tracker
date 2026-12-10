# Global Add Transaction Button Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the add-transaction “+” control into the center of the global navbar so it opens `AddTransactionModal` on every authenticated page, and remove the transactions-page FAB.

**Architecture:** Own open/form/create state inside `components/navbar.tsx`, reuse `AddTransactionModal` + `POST /api/transactions`. Strip add-flow state from `useTransactions` and the FAB from `app/transactions/page.tsx`. Update navbar tests with TDD.

**Tech Stack:** Next.js App Router, React client components, Jest + Testing Library, sonner toasts, lucide-react `Plus`.

**Spec:** `docs/superpowers/specs/2026-12-10-global-add-transaction-button-design.md`

## Global Constraints

- Click opens modal on the **current page** (no redirect to `/transactions`).
- Nav order (mobile): Chat → Dashboard → **+** → Budget → History.
- Desktop top nav uses the same center slot between Dashboard and Budget.
- After successful create: toast + close modal; no global list sync required.
- Remove the floating FAB from the transactions page entirely.
- Reuse existing `AddTransactionModal` and `NewTransactionForm` type; do not duplicate the form UI.

---

## File map

| File | Responsibility |
| --- | --- |
| `components/navbar.tsx` | Center `+` button, modal state, create POST |
| `app/transactions/page.tsx` | Remove FAB + local add modal wiring |
| `app/transactions/_hooks/useTransactions.ts` | Remove add-only state/actions |
| `__tests__/components/navbar.test.tsx` | Cover `+` presence, open modal, create POST |

No new files required.

---

### Task 1: Navbar — failing tests for center add button

**Files:**
- Modify: `__tests__/components/navbar.test.tsx`
- Modify (later in Task 2): `components/navbar.tsx`

**Interfaces:**
- Consumes: existing `Navbar` default export; `useLanguage().t.history.add_transaction` / `t.history.add_title`
- Produces: tests that expect an add control with `aria-label` from `t.history.add_transaction` and modal title `t.history.add_title`

- [ ] **Step 1: Extend translation mock and add failing tests**

In `__tests__/components/navbar.test.tsx`, extend `mockTranslations` with:

```ts
history: {
  add_transaction: "Add Transaction",
  add_title: "Add Transaction",
  description: "Description",
  amount: "Amount",
  date: "Date",
  category: "Category",
  type: "Type",
  cancel: "Cancel",
  save: "Save",
},
common: {
  expense: "Expense",
  income: "Income",
},
```

Add these tests after the existing ones:

```ts
test("renders center add transaction button", async () => {
  render(<Navbar />);

  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: "Add Transaction" }),
    ).toBeInTheDocument();
  });
});

test("opens add transaction modal when plus is clicked", async () => {
  render(<Navbar />);

  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: "Add Transaction" }),
    ).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole("button", { name: "Add Transaction" }));

  expect(screen.getByText("Add Transaction")).toBeInTheDocument();
  // Modal heading uses the same copy; prefer role heading if present:
  expect(
    screen.getByRole("heading", { name: "Add Transaction" }),
  ).toBeInTheDocument();
});

test("posts new transaction when modal form is submitted", async () => {
  const fetchMock = global.fetch as jest.Mock;
  fetchMock.mockImplementation((url: string, init?: RequestInit) => {
    if (url === "/api/user") {
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            id: "user-123",
            name: "Test User",
            email: "test@example.com",
          }),
      });
    }
    if (url === "/api/transactions" && init?.method === "POST") {
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            id: "tx-1",
            description: "Coffee",
            amount: 15000,
            type: "expense",
          }),
      });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });

  render(<Navbar />);

  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: "Add Transaction" }),
    ).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole("button", { name: "Add Transaction" }));

  const descriptionInput = screen.getByDisplayValue("");
  // Fill required fields — description is the first empty text input in the form
  const inputs = screen.getAllByRole("textbox");
  // Description is a text input; amount/date may not have textbox role
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Coffee" },
  });

  const amountInput = document.querySelector(
    'input[type="number"]',
  ) as HTMLInputElement;
  fireEvent.change(amountInput, { target: { value: "15000" } });

  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/transactions",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
  });
});
```

If `getByRole("heading")` fails because the modal uses `<h2>` without implicit name quirks, assert `screen.getByText("Add Transaction")` inside the modal container instead — keep the test focused on open behavior.

Mock `sonner` to avoid noise:

```ts
jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));
```

Mock framer-motion lightly if AnimatePresence causes act warnings (optional; only if tests fail for that reason):

```ts
jest.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  motion: {
    div: ({
      children,
      ...props
    }: React.PropsWithChildren<Record<string, unknown>>) => (
      <div {...props}>{children}</div>
    ),
  },
}));
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --testPathPattern=navbar.test`

Expected: FAIL — no button named "Add Transaction" (or modal not found).

- [ ] **Step 3: Commit tests**

```bash
git add __tests__/components/navbar.test.tsx
git commit -m "$(cat <<'EOF'
test: cover global add-transaction button in navbar

EOF
)"
```

---

### Task 2: Implement center `+` + modal in `Navbar`

**Files:**
- Modify: `components/navbar.tsx`
- Test: `__tests__/components/navbar.test.tsx`

**Interfaces:**
- Consumes: `AddTransactionModal`, `NewTransactionForm` from `@/app/transactions/_components/AddTransactionModal`; `STANDARD_CATEGORIES` from `@/lib/categories`; `toast` from `sonner`
- Produces: center add button with `aria-label={t.history.add_transaction}`; create via `POST /api/transactions`

- [ ] **Step 1: Add imports and helper in `components/navbar.tsx`**

```tsx
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AddTransactionModal,
  type NewTransactionForm,
} from "@/app/transactions/_components/AddTransactionModal";
import { STANDARD_CATEGORIES } from "@/lib/categories";

const emptyTransactionForm = (): NewTransactionForm => ({
  description: "",
  amount: "",
  date: new Date().toISOString().split("T")[0],
  category: STANDARD_CATEGORIES[0],
  type: "expense",
});
```

Also add `Plus` to the existing lucide import list instead of a second import if preferred.

- [ ] **Step 2: Add state + handlers inside `Navbar`**

After `const pathname = usePathname();`:

```tsx
const [isAddOpen, setIsAddOpen] = useState(false);
const [newTransaction, setNewTransaction] = useState<NewTransactionForm>(
  emptyTransactionForm(),
);

const openAdd = () => {
  setNewTransaction(emptyTransactionForm());
  setIsAddOpen(true);
};

const closeAdd = () => {
  setIsAddOpen(false);
};

const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  try {
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTransaction),
    });

    if (res.ok) {
      setIsAddOpen(false);
      toast.success("Transaction added successfully");
    } else {
      const data = await res.json();
      toast.error(data.error || "Failed to add transaction");
    }
  } catch (error) {
    console.error("Error creating transaction:", error);
    toast.error("An unexpected error occurred");
  }
};
```

Import `React` type for `FormEvent` via `import type { FormEvent } from "react"` and use `FormEvent<HTMLFormElement>` if the file does not already import React namespace.

- [ ] **Step 3: Insert the `+` button between Dashboard and Budget links**

Between the Dashboard `<Link>` and Budget `<Link>`:

```tsx
<Button
  type="button"
  size="icon"
  onClick={openAdd}
  aria-label={t.history.add_transaction}
  className="btn-plus h-12 w-12 -mt-6 rounded-full shadow-lg md:mt-0 md:h-10 md:w-10"
>
  <Plus className="h-6 w-6" />
</Button>
```

Keep surrounding link classes unchanged. On mobile, slight `-mt-6` lifts the button to match a raised center tab action; on `md+` keep it flush with the top nav.

- [ ] **Step 4: Render `AddTransactionModal` at the end of the nav JSX (before closing `</nav>` or as a sibling after `</nav>`)**

Prefer sibling after `</nav>` so `fixed` modal is not clipped:

```tsx
return (
  <>
    <nav className="...existing classes...">
      {/* links + plus + desktop extras */}
    </nav>
    <AddTransactionModal
      isOpen={isAddOpen}
      form={newTransaction}
      onClose={closeAdd}
      onSubmit={handleCreate}
      onChange={setNewTransaction}
    />
  </>
);
```

- [ ] **Step 5: Run navbar tests**

Run: `npm test -- --testPathPattern=navbar.test`

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add components/navbar.tsx __tests__/components/navbar.test.tsx
git commit -m "$(cat <<'EOF'
feat: add global plus button to navbar center

EOF
)"
```

---

### Task 3: Remove transactions-page FAB and add-flow from hook

**Files:**
- Modify: `app/transactions/page.tsx`
- Modify: `app/transactions/_hooks/useTransactions.ts`
- Test: `npm test -- --testPathPattern=navbar.test` (sanity) + any transactions tests if present

**Interfaces:**
- Consumes: remaining `useTransactions` API without add fields
- Produces: transactions page without FAB / `AddTransactionModal`

- [ ] **Step 1: Strip add wiring from `app/transactions/page.tsx`**

Remove:

- Imports: `Plus`, `AddTransactionModal` (keep `Button` if still used for load-more)
- Destructured values: `isAddOpen`, `newTransaction`, `setNewTransaction`, `openAdd`, `closeAdd`, `handleCreate`
- The fixed FAB `<Button ... className="btn-plus fixed ...">...</Button>`
- The `<AddTransactionModal ... />` block

Leave edit/delete modals unchanged.

- [ ] **Step 2: Remove add-only API from `useTransactions.ts`**

Delete:

- `emptyTransactionForm` helper (if unused)
- `NewTransactionForm` import (if unused)
- State: `isAddOpen`, `newTransaction`
- Functions: `openAdd`, `closeAdd`, `handleCreate`
- Return keys: `isAddOpen`, `newTransaction`, `setNewTransaction`, `openAdd`, `closeAdd`, `handleCreate`

- [ ] **Step 3: Verify TypeScript and tests**

Run:

```bash
./node_modules/.bin/tsc --noEmit -p tsconfig.json
npm test -- --testPathPattern=navbar.test
```

Expected: `tsc` exit 0; navbar tests PASS.

- [ ] **Step 4: Commit**

```bash
git add app/transactions/page.tsx app/transactions/_hooks/useTransactions.ts
git commit -m "$(cat <<'EOF'
refactor: remove local add FAB from transactions page

EOF
)"
```

---

## Spec coverage check

| Spec requirement | Task |
| --- | --- |
| Center `+` between Dashboard and Budget | Task 2 |
| Modal on current page (no redirect) | Task 2 |
| Logic in Navbar | Task 2 |
| Desktop same center slot | Task 2 |
| Toast + close on success | Task 2 |
| Remove FAB from transactions | Task 3 |
| Clean add state from `useTransactions` | Task 3 |
| Navbar tests updated | Task 1–2 |
