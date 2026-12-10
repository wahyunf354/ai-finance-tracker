"use client";

import Link from "next/link";
import {
  MessageSquare,
  LayoutDashboard,
  History,
  LogOut,
  Info,
  Languages,
  Calculator,
  Settings,
  Plus,
} from "lucide-react";
import { logout } from "@/app/server-actions/auth";
import { useLanguage } from "@/context/LanguageContext";
import { ModeToggle } from "@/components/mode-toggle";
import { useState, useEffect, type FormEvent, type ComponentType } from "react";
import { UserProfile } from "@/types";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  AddTransactionModal,
  type NewTransactionForm,
} from "@/app/transactions/_components/AddTransactionModal";
import { STANDARD_CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";

const emptyTransactionForm = (): NewTransactionForm => ({
  description: "",
  amount: "",
  date: new Date().toISOString().split("T")[0],
  category: STANDARD_CATEGORIES[0],
  type: "expense",
});

type NavIcon = ComponentType<{ className?: string }>;

function NavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: NavIcon;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center gap-0.5 transition-colors duration-200 hover:scale-110 active:scale-95",
        active ? "text-foreground" : "text-muted-foreground hover:text-primary",
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full transition-colors md:h-auto md:w-auto md:rounded-none md:bg-transparent",
          active && "bg-primary/15 md:bg-transparent",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span
        className={cn(
          "text-[10px] font-medium",
          active && "font-semibold md:font-medium",
        )}
      >
        {label}
      </span>
    </Link>
  );
}

export default function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);
  const pathname = usePathname();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTransaction, setNewTransaction] = useState<NewTransactionForm>(
    emptyTransactionForm(),
  );

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/user");
        const data = await res.json();
        if (res.ok) {
          setUser(data);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        setUser(null);
      }
    };
    fetchUser();
  }, [pathname]);

  const openAdd = () => {
    setNewTransaction(emptyTransactionForm());
    setIsAddOpen(true);
  };

  const closeAdd = () => {
    setIsAddOpen(false);
  };

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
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

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
  };

  const toggleLanguage = () => {
    setLanguage(language === "id" ? "en" : "id");
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const desktopItemClass =
    "hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200";

  return (
    <>
      <nav
        className={cn(
          "fixed z-50",
          // Mobile dock — overflow visible so the + can sit in the notch
          "bottom-3 left-3 right-3 h-16 overflow-visible",
          // Desktop top bar
          "md:bottom-auto md:left-0 md:right-0 md:top-0 md:h-auto md:overflow-visible md:border-b md:border-border md:bg-background/80 md:backdrop-blur-lg",
        )}
      >
        {/* Mobile pill + U-notch background */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.22)] md:hidden"
          viewBox="0 0 400 64"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path
            fill="var(--card)"
            stroke="var(--border)"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
            d="
              M 22 0
              H 146
              C 158 0 166 12 172 20
              C 182 36 190 40 200 40
              C 210 40 218 36 228 20
              C 234 12 242 0 254 0
              H 378
              C 390 0 400 10 400 22
              V 42
              C 400 54 390 64 378 64
              H 22
              C 10 64 0 54 0 42
              V 22
              C 0 10 10 0 22 0
              Z
            "
          />
        </svg>

        {/*
          Mobile +: direct child of nav. Center of the circle sits on the bar's
          top edge so the lower half drops into the U-notch.
        */}
        <button
          type="button"
          onClick={openAdd}
          aria-label={t.history.add_transaction}
          className="btn-plus absolute left-1/2 top-0 z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-[0_6px_18px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 active:scale-95 md:hidden"
        >
          <Plus className="h-6 w-6" strokeWidth={2.25} />
        </button>

        <div
          className={cn(
            "relative z-10 grid h-full grid-cols-5 items-center px-1 pt-1",
            "md:flex md:h-auto md:justify-center md:gap-8 md:p-4 md:pt-4",
          )}
        >
          <div className="flex justify-center">
            <NavLink
              href="/"
              label={t.nav.chat}
              icon={MessageSquare}
              active={isActive("/")}
            />
          </div>
          <div className="flex justify-center">
            <NavLink
              href="/dashboard"
              label={t.nav.dashboard}
              icon={LayoutDashboard}
              active={isActive("/dashboard")}
            />
          </div>

          {/* Center slot: spacer on mobile, inline add on desktop */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={openAdd}
              aria-label={t.history.add_transaction}
              className={cn(desktopItemClass)}
            >
              <Plus className="h-5 w-5" />
              <span className="text-[10px] font-medium">
                {t.history.add_transaction}
              </span>
            </button>
          </div>

          <div className="flex justify-center">
            <NavLink
              href="/budget"
              label={t.nav.budget}
              icon={Calculator}
              active={isActive("/budget")}
            />
          </div>
          <div className="flex justify-center">
            <NavLink
              href="/transactions"
              label={t.nav.history}
              icon={History}
              active={isActive("/transactions")}
            />
          </div>

          <Link href="/about" className={desktopItemClass}>
            <Info className="h-5 w-5" />
            <span className="text-[10px] font-medium">{t.about.title}</span>
          </Link>

          <Link href="/settings" className={desktopItemClass}>
            <Settings className="h-5 w-5" />
            <span className="text-[10px] font-medium">{t.settings.title}</span>
          </Link>

          <button
            onClick={toggleLanguage}
            className={desktopItemClass}
            title="Switch Language"
          >
            <Languages className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase">{language}</span>
          </button>

          <div
            className={cn(desktopItemClass, "active:scale-105 hover:scale-100")}
          >
            <ModeToggle
              className="border-none p-0 h-5 w-5 hover:bg-transparent text-muted-foreground/80 hover:text-primary"
              align="center"
            />
            <span className="text-[10px] font-medium">THEME</span>
          </div>

          <button
            onClick={handleLogout}
            className={cn(desktopItemClass, "hover:text-destructive")}
          >
            <LogOut className="h-5 w-5" />
            <span className="text-[10px] font-medium">{t.nav.logout}</span>
          </button>
        </div>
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
}
