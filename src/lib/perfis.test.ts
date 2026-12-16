import { describe, expect, it } from "vitest"

import type { LinhaPerfilMunicipio } from "@/lib/api"
import { NORDESTE } from "@/lib/dengue"
import { contarPerfis, emAltaPorEstado, medianasPorGrupo } from "@/lib/perfis"

function m(
  sigla: string,
  grupo: 1 | 2,
  incidencia: number
): LinhaPerfilMunicipio {
  return {
    codigo: `${sigla}-${incidencia}`,
    nome: sigla,
    sigla,
    estado: sigla === "BA" ? "Bahia" : "Alagoas",
    grupo,
    populacao: 1000,
    incidencia,
    variacao: 1,
    sazonal: 0.5,
    tendencia: 0,
  }
}

const linhas = [
  m("BA", 2, 100),
  m("BA", 2, 300),
  m("BA", 1, 50),
  m("AL", 1, 70),
  m("AL", 1, 90),
]

describe("perfis do agrupamento", () => {
  it("conta os municípios de cada perfil no recorte", () => {
    expect(contarPerfis(linhas, NORDESTE)).toEqual({ 1: 3, 2: 2, total: 5 })
    expect(contarPerfis(linhas, "AL")).toEqual({ 1: 2, 2: 0, total: 2 })
  })

  it("ordena os estados pelo percentual em alta", () => {
    expect(
      emAltaPorEstado(linhas).map((e) => [e.nome, e.emAlta, e.municipios])
    ).toEqual([
      ["Bahia", 2, 3],
      ["Alagoas", 0, 2],
    ])
  })

  it("calcula a mediana com quantidade par e ímpar", () => {
    const medianas = medianasPorGrupo(linhas)
    expect(medianas[1].incidencia).toBe(70)
    expect(medianas[2].incidencia).toBe(200)
  })
})
