"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import type { ReactNode } from "react";
import { SchemaOptionsDocument } from "@/graphql/operations/schema";

const SETUP_LINKS = [
  { href: "/setup/schemas", label: "Object Manager" },
  { href: "/setup/enum-types", label: "Picklists" },
  { href: "/setup/associations", label: "Relationships" },
  { href: "/setup/webhooks", label: "Webhooks" },
];

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`block truncate rounded-md px-3 py-2 text-sm font-medium ${
        active
          ? "bg-brand-100 text-brand-800"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {label}
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data } = useQuery(SchemaOptionsDocument);
  const schemas = data?.schemas.content ?? [];

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6">
        <Link
          href="/data"
          className="mb-6 block px-3 text-lg font-bold text-brand-700"
        >
          CRM
        </Link>
        <nav className="space-y-6 text-sm">
          <div>
            <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">
              Objects
            </p>
            <div className="space-y-1">
              <NavLink href="/data" label="All Objects" active={pathname === "/data"} />
              {schemas.map((s) => (
                <NavLink
                  key={s.internalName}
                  href={`/data/${s.internalName}`}
                  label={s.displayName}
                  active={pathname.startsWith(`/data/${s.internalName}`)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-slate-400 uppercase">
              Setup
            </p>
            <div className="space-y-1">
              {SETUP_LINKS.map((link) => (
                <NavLink
                  key={link.href}
                  href={link.href}
                  label={link.label}
                  active={pathname.startsWith(link.href)}
                />
              ))}
            </div>
          </div>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto px-8 py-8">{children}</main>
    </div>
  );
}
