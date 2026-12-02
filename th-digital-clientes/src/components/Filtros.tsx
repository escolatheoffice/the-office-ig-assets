"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

type Chave = "q" | "situacao" | "tipo" | "ordem";

export default function Filtros() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [, iniciar] = useTransition();
  const [f, setF] = useState<Record<Chave, string>>({
    q: sp.get("q") ?? "",
    situacao: sp.get("situacao") ?? "",
    tipo: sp.get("tipo") ?? "",
    ordem: sp.get("ordem") ?? "",
  });
  const primeira = useRef(true);

  // Atualiza a URL sempre que um filtro muda (busca com pequeno atraso).
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (f.q.trim()) p.set("q", f.q.trim());
      if (f.situacao) p.set("situacao", f.situacao);
      if (f.tipo) p.set("tipo", f.tipo);
      if (f.ordem && f.ordem !== "venc_asc") p.set("ordem", f.ordem);
      iniciar(() => router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false }));
    }, 250);
    return () => clearTimeout(t);
  }, [f, path, router]);

  const mudar = (k: Chave) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={f.q}
        onChange={mudar("q")}
        placeholder="Buscar por nome ou WhatsApp"
        aria-label="Buscar por nome ou WhatsApp"
        className="campo"
      />
      <div className="grid grid-cols-3 gap-2">
        <select aria-label="Situação" className="campo px-2 text-[15px]" value={f.situacao} onChange={mudar("situacao")}>
          <option value="">Situação</option>
          <option value="VENCIDO">Vencidos</option>
          <option value="HOJE">Vence hoje</option>
          <option value="ATE_3">Até 3 dias</option>
          <option value="ATE_7">Até 7 dias</option>
          <option value="EM_DIA">Em dia</option>
        </select>
        <select aria-label="Tipo" className="campo px-2 text-[15px]" value={f.tipo} onChange={mudar("tipo")}>
          <option value="">Tipo</option>
          <option value="MENSAL">Mensal</option>
          <option value="ANUAL">Anual</option>
        </select>
        <select aria-label="Ordenar" className="campo px-2 text-[15px]" value={f.ordem || "venc_asc"} onChange={mudar("ordem")}>
          <option value="venc_asc">Vence antes</option>
          <option value="venc_desc">Vence depois</option>
          <option value="nome">Nome A-Z</option>
        </select>
      </div>
    </div>
  );
}
