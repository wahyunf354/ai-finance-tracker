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
import { useState, useEffect, type FormEvent } from "react";
import { UserProfile } from "@/types";
import { usePathname } from "next/navigation";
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

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-border bg-background/80 p-4 backdrop-blur-lg md:top-0 md:bottom-auto md:justify-center md:gap-8 md:border-b md:border-t-0">
        <Link
          href="/"
          className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <MessageSquare className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.nav.chat}</span>
        </Link>

        <Link
          href="/dashboard"
          className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.nav.dashboard}</span>
        </Link>

        <Button
          type="button"
          size="icon"
          onClick={openAdd}
          aria-label={t.history.add_transaction}
          className="btn-plus h-12 w-12 -mt-6 rounded-full shadow-lg md:mt-0 md:h-10 md:w-10"
        >
          <Plus className="h-6 w-6" />
        </Button>

        <Link
          href="/budget"
          className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <Calculator className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.nav.budget}</span>
        </Link>

        <Link
          href="/transactions"
          className="flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <History className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.nav.history}</span>
        </Link>

        <Link
          href="/about"
          className="hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <Info className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.about.title}</span>
        </Link>

        <Link
          href="/settings"
          className="hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <Settings className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.settings.title}</span>
        </Link>

        <button
          onClick={toggleLanguage}
          className="hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-all active:scale-110"
          title="Switch Language"
        >
          <Languages className="h-5 w-5" />
          <span className="text-[10px] font-bold uppercase">{language}</span>
        </button>

        <div className="hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-primary transition-all active:scale-105">
          <ModeToggle
            className="border-none p-0 h-5 w-5 hover:bg-transparent text-muted-foreground/80 hover:text-primary"
            align="center"
          />
          <span className="text-[10px] font-medium">THEME</span>
        </div>

        <button
          onClick={handleLogout}
          className="hidden md:flex flex-col items-center gap-1 text-muted-foreground hover:text-destructive transition-colors hover:scale-110 active:scale-95 duration-200"
        >
          <LogOut className="h-5 w-5" />
          <span className="text-[10px] font-medium">{t.nav.logout}</span>
        </button>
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
