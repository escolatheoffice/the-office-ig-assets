"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", rotulo: "Painel", icone: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10" },
  { href: "/clientes", rotulo: "Clientes", icone: "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0" },
  { href: "/clientes/novo", rotulo: "Novo", icone: "M12 5v14M5 12h14" },
  { href: "/modelos", rotulo: "Mensagens", icone: "M4 5h16v11H8l-4 4V5z" },
];

function ativo(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/clientes") return path === "/clientes" || (path.startsWith("/clientes/") && path !== "/clientes/novo");
  return path.startsWith(href);
}

export default function MenuInferior() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {itens.map((i) => {
          const on = ativo(path, i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-medium ${on ? "text-emerald-700" : "text-slate-500"}`}
                aria-current={on ? "page" : undefined}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={i.icone} />
                </svg>
                {i.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
