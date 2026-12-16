import { useApi, type LinhaPerfilMunicipio } from "@/lib/api"
import { NORDESTE, doRecorte } from "@/lib/dengue"

export type Grupo = 1 | 2

export const PERFIS = {
  1: { nome: "Estável, sem crescimento", cor: "var(--chart-1)" },
  2: { nome: "Em alta e concentrada", cor: "var(--chart-2)" },
} as const

export const GRUPOS: Grupo[] = [1, 2]

export function usePerfis() {
  return useApi<LinhaPerfilMunicipio[]>("/api/perfis")
}

export function contarPerfis(linhas: LinhaPerfilMunicipio[], uf: string) {
  const contagem = { 1: 0, 2: 0, total: 0 }
  for (const l of doRecorte(linhas, uf)) {
    contagem[l.grupo] += 1
    contagem.total += 1
  }
  return contagem
}

export function emAltaPorEstado(linhas: LinhaPerfilMunicipio[]) {
  const estados = new Map(linhas.map((l) => [l.sigla, l.estado]))
  return [...estados]
    .map(([sigla, nome]) => {
      const c = contarPerfis(linhas, sigla)
      return {
        sigla,
        nome,
        emAlta: c[2],
        municipios: c.total,
        percentual: (c[2] / c.total) * 100,
      }
    })
    .sort((a, b) => b.percentual - a.percentual)
}

function mediana(valores: number[]) {
  const v = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(v.length / 2)
  if (!v.length) return 0
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2
}

export function medianasPorGrupo(linhas: LinhaPerfilMunicipio[]) {
  const doGrupo = (grupo: Grupo) => {
    const g = doRecorte(linhas, NORDESTE).filter((l) => l.grupo === grupo)
    return {
      incidencia: mediana(g.map((l) => l.incidencia)),
      variacao: mediana(g.map((l) => l.variacao)),
      sazonal: mediana(g.map((l) => l.sazonal)),
      tendencia: mediana(g.map((l) => l.tendencia)),
    }
  }
  return { 1: doGrupo(1), 2: doGrupo(2) }
}
