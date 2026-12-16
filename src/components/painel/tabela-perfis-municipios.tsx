import { useState } from "react"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

import { Ajuda } from "@/components/painel/ajuda"
import { EstadoCarregamento } from "@/components/painel/estado-carregamento"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { doRecorte, formatarInteiro } from "@/lib/dengue"
import { GRUPOS, PERFIS, usePerfis } from "@/lib/perfis"

type Filtro = "todos" | "1" | "2"
type Coluna = "populacao" | "incidencia" | "variacao" | "sazonal" | "tendencia"

const LIMITE_LINHAS = 15

const decimais = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const comDecimais = (v: number) => decimais.format(v)
const comSinal = (v: number) =>
  `${Math.round(v) > 0 ? "+" : ""}${formatarInteiro(Math.round(v) || 0)}`

const colunas: {
  chave: Coluna
  titulo: string
  explicacao: string
  formatar: (v: number) => string
}[] = [
  {
    chave: "populacao",
    titulo: "População",
    explicacao: "Média de habitantes de 2000 a 2025. Não entra no agrupamento.",
    formatar: formatarInteiro,
  },
  {
    chave: "incidencia",
    titulo: "Incidência",
    explicacao:
      "Média das incidências anuais do município, em casos por 100 mil habitantes, de 2000 a 2025.",
    formatar: formatarInteiro,
  },
  {
    chave: "variacao",
    titulo: "Variação",
    explicacao:
      "Coeficiente de variação das incidências anuais. Quanto maior, mais o município alterna anos tranquilos e surtos.",
    formatar: comDecimais,
  },
  {
    chave: "sazonal",
    titulo: "Concentração",
    explicacao:
      "De 0 a 1. Perto de 0, os casos se espalham pelo ano. Perto de 1, se concentram nos mesmos meses.",
    formatar: comDecimais,
  },
  {
    chave: "tendencia",
    titulo: "Tendência",
    explicacao:
      "Incidência média de 2013–2025 menos a de 2000–2012, por 100 mil. Positivo indica crescimento.",
    formatar: comSinal,
  },
]

function semAcento(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

export function TabelaPerfisMunicipios({
  uf,
  recorte,
}: {
  uf: string
  recorte: string
}) {
  const { dados, erro } = usePerfis()
  const [busca, setBusca] = useState("")
  const [perfil, setPerfil] = useState<Filtro>("todos")
  const [ordem, setOrdem] = useState<{ coluna: Coluna; desc: boolean }>({
    coluna: "populacao",
    desc: true,
  })

  if (!dados) return <EstadoCarregamento erro={erro} className="h-96" />

  const termo = semAcento(busca.trim())
  const encontrados = doRecorte(dados, uf)
    .filter((m) => perfil === "todos" || String(m.grupo) === perfil)
    .filter((m) => !termo || semAcento(m.nome).includes(termo))
    .sort((a, b) => (a[ordem.coluna] - b[ordem.coluna]) * (ordem.desc ? -1 : 1))
  const linhas = termo ? encontrados : encontrados.slice(0, LIMITE_LINHAS)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <span>Perfil de cada município, {recorte}, 2000–2025</span>
          <Ajuda
            rotulo="Sobre o perfil de cada município"
            texto="O perfil vem do agrupamento com K-Means, feito com as quatro variáveis da tabela: incidência média, variação entre anos, concentração sazonal e tendência. O filtro de ano não altera esta tabela."
          />
        </CardTitle>
        <CardDescription>
          {encontrados.length === 0
            ? "Nenhum município encontrado"
            : `${formatarInteiro(linhas.length)} de ${formatarInteiro(encontrados.length)} municípios. Clique numa coluna para ordenar.`}
        </CardDescription>
        <CardAction className="col-start-1 row-span-1 row-start-3 mt-2 justify-self-start">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Buscar município"
              aria-label="Buscar município por nome"
              className="w-40"
            />
            <ToggleGroup
              multiple={false}
              value={[perfil]}
              onValueChange={(valor) =>
                valor[0] && setPerfil(valor[0] as Filtro)
              }
              variant="outline"
              size="sm"
              aria-label="Filtrar por perfil"
              className="flex-wrap"
            >
              <ToggleGroupItem value="todos">Todos os perfis</ToggleGroupItem>
              {GRUPOS.map((g) => (
                <ToggleGroupItem key={g} value={String(g)}>
                  {PERFIS[g].nome}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Município</TableHead>
                <TableHead>UF</TableHead>
                <TableHead>Perfil</TableHead>
                {colunas.map((c) => {
                  const ativa = ordem.coluna === c.chave
                  const Seta = ordem.desc ? ArrowDownIcon : ArrowUpIcon
                  return (
                    <TableHead
                      key={c.chave}
                      className="text-right"
                      aria-sort={
                        ativa
                          ? ordem.desc
                            ? "descending"
                            : "ascending"
                          : undefined
                      }
                    >
                      <span className="inline-flex w-full items-center justify-end gap-1">
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center gap-1"
                          onClick={() =>
                            setOrdem({
                              coluna: c.chave,
                              desc: ativa ? !ordem.desc : true,
                            })
                          }
                        >
                          {c.titulo}
                          {ativa && <Seta className="size-3.5" />}
                        </button>
                        <Ajuda
                          rotulo={`Sobre ${c.titulo}`}
                          texto={c.explicacao}
                        />
                      </span>
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((m) => (
                <TableRow key={m.codigo}>
                  <TableCell className="font-medium">{m.nome}</TableCell>
                  <TableCell>{m.sigla}</TableCell>
                  <TableCell>
                    {
                      <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-xs"
                          style={{ background: PERFIS[m.grupo].cor }}
                        />
                        {PERFIS[m.grupo].nome}
                      </span>
                    }
                  </TableCell>
                  {colunas.map((c) => (
                    <TableCell
                      key={c.chave}
                      className={
                        ordem.coluna === c.chave
                          ? "text-right font-medium tabular-nums"
                          : "text-right tabular-nums"
                      }
                    >
                      {c.formatar(m[c.chave])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="text-sm text-muted-foreground">
        Em municípios pequenos, poucos casos já mudam bastante a incidência, a
        variação e a tendência. Leia esses valores com cautela.
      </CardFooter>
    </Card>
  )
}
