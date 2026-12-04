"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarCheck,
  LayoutGrid,
  ChartNoAxesCombined,
  LogOut,
  Menu,
  Settings,
  Users,
  WalletCards,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Sheet } from "@/components/ui/sheet";
import { signOut } from "@/app/auth-actions";

const navigation = [
  { href: "/", label: "Tableau de bord", icon: ChartNoAxesCombined },
  { href: "/aujourdhui", label: "Aujourd'hui", icon: CalendarCheck },
  { href: "/projets", label: "Projets", icon: BriefcaseBusiness },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/modeles", label: "Modèles", icon: LayoutGrid },
  { href: "/finances", label: "Finances", icon: WalletCards },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/parametres", label: "Paramètres", icon: Settings },
];

const mobileNavigation = navigation.filter((item) =>
  ["/", "/aujourdhui", "/projets", "/finances"].includes(item.href),
);

export function AppShell({
  children,
  pendingRecurringCount,
  showSignOut,
}: {
  children: ReactNode;
  pendingRecurringCount: number;
  showSignOut: boolean;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-4">
          <Link
            href="/"
            className="flex min-h-11 items-center text-lg font-semibold"
          >
            POF
          </Link>
        </div>
        <nav className="flex-1 p-2" aria-label="Navigation principale">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 px-3 text-sm ${
                  active
                    ? "border-l-2 border-accent bg-background font-medium"
                    : "text-muted hover:bg-background hover:text-foreground"
                }`}
              >
                <Icon size={20} aria-hidden="true" />
                {item.label}
                {item.href === "/finances" && pendingRecurringCount > 0 ? (
                  <span
                    className="ml-auto min-w-5 rounded-sm bg-warning px-1 text-center text-xs text-foreground"
                    aria-label={`${pendingRecurringCount} échéances à traiter`}
                  >
                    {pendingRecurringCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        {showSignOut ? (
          <form action={signOut} className="border-t border-border p-3">
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-3 px-3 text-sm text-muted hover:bg-background hover:text-foreground"
            >
              <LogOut size={18} aria-hidden="true" />
              Déconnexion
            </button>
          </form>
        ) : null}
      </aside>

      <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
        <Link href="/" className="flex min-h-11 items-center font-semibold">
          POF
        </Link>
        <button
          type="button"
          className="flex size-11 items-center justify-center"
          onClick={() => setMenuOpen(true)}
          aria-label="Ouvrir le menu"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="pb-20 pt-14 lg:ml-64 lg:pb-0 lg:pt-0">{children}</div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(64px+env(safe-area-inset-bottom))] grid-cols-5 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Navigation mobile"
      >
        {mobileNavigation.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${
                active ? "font-medium text-accent" : "text-muted"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
              {item.href === "/finances" && pendingRecurringCount > 0 ? (
                <span
                  className="absolute right-2 top-1 min-w-4 rounded-sm bg-warning px-1 text-center text-[10px] leading-4 text-foreground"
                  aria-label={`${pendingRecurringCount} échéances à traiter`}
                >
                  {pendingRecurringCount}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs text-muted"
          onClick={() => setMenuOpen(true)}
          aria-label="Plus"
        >
          <Menu size={20} aria-hidden="true" />
          <span>Plus</span>
        </button>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen} title="Navigation">
        <nav className="mt-2 grid" aria-label="Tous les écrans">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center gap-3 border-b border-border px-2 text-sm"
              >
                <Icon size={20} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {showSignOut ? (
          <form action={signOut} className="mt-4 border-t border-border pt-3">
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-3 px-2 text-sm text-muted"
            >
              <LogOut size={18} aria-hidden="true" />
              Déconnexion
            </button>
          </form>
        ) : null}
      </Sheet>
    </div>
  );
}
