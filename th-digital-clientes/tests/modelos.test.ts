import { describe, expect, it } from "vitest";
import { MODELOS_PADRAO, linkWhatsapp, modeloPorSituacao, preencherModelo } from "@/lib/modelos";

describe("modelos de mensagem", () => {
  it("escolhe o modelo pela situação", () => {
    expect(modeloPorSituacao(-3, "MENSAL")).toBe("VENCIDO");
    expect(modeloPorSituacao(0, "MENSAL")).toBe("NO_DIA");
    expect(modeloPorSituacao(3, "MENSAL")).toBe("TRES_DIAS_ANTES");
    expect(modeloPorSituacao(3, "ANUAL")).toBe("ANUAL");
    expect(modeloPorSituacao(20, "ANUAL")).toBe("ANUAL");
    expect(modeloPorSituacao(20, "MENSAL")).toBe("INDICACAO");
  });

  it("preenche as variáveis", () => {
    const t = preencherModelo("{nome}: {plano} vence {data} - {valor} ({nome})", {
      nome: "Ana", plano: "Pro", data: "05/01/2027", valor: "R$ 49,90",
    });
    expect(t).toBe("Ana: Pro vence 05/01/2027 - R$ 49,90 (Ana)");
  });

  it("monta o link wa.me com 55, só dígitos e texto codificado", () => {
    expect(linkWhatsapp("(11) 98765-4321", "Oi, Ana! R$ 49,90 & ok?")).toBe(
      "https://wa.me/5511987654321?text=Oi%2C%20Ana!%20R%24%2049%2C90%20%26%20ok%3F",
    );
  });

  it("modelo de indicação tem o marcador do benefício", () => {
    expect(MODELOS_PADRAO.INDICACAO).toContain("[defina o benefício]");
  });
});
