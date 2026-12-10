import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Navbar from "@/components/navbar";
import { logout } from "@/app/server-actions/auth";
import { useLanguage } from "@/context/LanguageContext";

// Mock dependencies
jest.mock("@/app/server-actions/auth", () => ({
  logout: jest.fn(),
}));

jest.mock("@/context/LanguageContext", () => ({
  useLanguage: jest.fn(),
}));

jest.mock("@/components/mode-toggle", () => ({
  ModeToggle: ({ className }: { className?: string }) => (
    <div data-testid="mode-toggle" className={className}>
      Mode Toggle
    </div>
  ),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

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

// Mock Next.js Link
jest.mock("next/link", () => {
  const MockLink = ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };
  MockLink.displayName = "Link";
  return MockLink;
});

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(() => "/"),
}));

describe("Navbar Component", () => {
  const mockSetLanguage = jest.fn();
  const mockLogout = logout as jest.Mock;

  const mockTranslations = {
    nav: {
      chat: "Chat",
      dashboard: "Dashboard",
      budget: "Budget",
      history: "History",
      logout: "Logout",
    },
    about: {
      title: "About",
    },
    settings: {
      title: "Settings",
    },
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
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useLanguage as jest.Mock).mockReturnValue({
      language: "id",
      setLanguage: mockSetLanguage,
      t: mockTranslations,
    });

    // Mock global fetch
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            id: "user-123",
            name: "Test User",
            email: "test@example.com",
          }),
      }),
    ) as jest.Mock;
  });

  test("renders all navigation links with correct text and hrefs", async () => {
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getByText("Chat")).toBeInTheDocument();
    });
    expect(screen.getByText("Chat").closest("a")).toHaveAttribute("href", "/");

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Dashboard").closest("a")).toHaveAttribute(
      "href",
      "/dashboard",
    );

    expect(screen.getByText("Budget")).toBeInTheDocument();
    expect(screen.getByText("Budget").closest("a")).toHaveAttribute(
      "href",
      "/budget",
    );

    expect(screen.getByText("History")).toBeInTheDocument();
    expect(screen.getByText("History").closest("a")).toHaveAttribute(
      "href",
      "/transactions",
    );

    // Hidden on mobile by default, but should be in the document structure
    expect(screen.getByText("About")).toBeInTheDocument();
    expect(screen.getByText("About").closest("a")).toHaveAttribute(
      "href",
      "/about",
    );
  });

  test("calls logout function when logout button is clicked", async () => {
    render(<Navbar />);

    // Wait for the component to receive user data
    await waitFor(() => {
      expect(screen.getByText("Logout")).toBeInTheDocument();
    });

    // The logout button is typically hidden on mobile in the current implementation,
    // but we can still find it in the DOM or simulate a click if it's rendered.
    // The component has `hidden md:flex` for the logout button.
    const logoutText = screen.getByText("Logout");
    const logoutButton = logoutText.closest("button");

    expect(logoutButton).toBeInTheDocument();

    fireEvent.click(logoutButton!);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
  });

  test("toggles language when language button is clicked", async () => {
    // Initial state is 'id'
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getByTitle("Switch Language")).toBeInTheDocument();
    });

    // The language button is hidden on mobile: `hidden md:flex`
    const languageButton = screen.getByTitle("Switch Language");

    fireEvent.click(languageButton);

    expect(mockSetLanguage).toHaveBeenCalledWith("en");
  });

  test("toggles language from en back to id", async () => {
    (useLanguage as jest.Mock).mockReturnValue({
      language: "en",
      setLanguage: mockSetLanguage,
      t: mockTranslations,
    });

    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getByTitle("Switch Language")).toBeInTheDocument();
    });

    const languageButton = screen.getByTitle("Switch Language");

    fireEvent.click(languageButton);

    expect(mockSetLanguage).toHaveBeenCalledWith("id");
  });

  test("render mode toggle component", async () => {
    render(<Navbar />);

    await waitFor(() => {
      expect(screen.getByTestId("mode-toggle")).toBeInTheDocument();
    });
  });

  test("renders center add transaction button", async () => {
    render(<Navbar />);

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", { name: "Add Transaction" }).length,
      ).toBeGreaterThan(0);
    });
  });

  test("opens add transaction modal when plus is clicked", async () => {
    render(<Navbar />);

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", { name: "Add Transaction" }).length,
      ).toBeGreaterThan(0);
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add Transaction" })[0],
    );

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
        screen.getAllByRole("button", { name: "Add Transaction" }).length,
      ).toBeGreaterThan(0);
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add Transaction" })[0],
    );

    const textboxes = screen.getAllByRole("textbox");
    fireEvent.change(textboxes[0], {
      target: { value: "Coffee" },
    });
    fireEvent.change(textboxes[1], {
      target: { value: "15000" },
    });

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
});
