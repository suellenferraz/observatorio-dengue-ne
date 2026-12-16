import { Label, Pie, PieChart } from "recharts"

import { Ajuda } from "@/components/painel/ajuda"
import { EstadoCarregamento } from "@/components/painel/estado-carregamento"
import { formatadorTooltip } from "@/components/painel/tooltip-valor"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatarDecimal, formatarInteiro } from "@/lib/dengue"
import {
  contarPerfis,
  GRUPOS,
  medianasPorGrupo,
  PERFIS,
  usePerfis,
} from "@/lib/perfis"

const chartConfig = {
  1: { label: PERFIS[1].nome, color: PERFIS[1].cor },
  2: { label: PERFIS[2].nome, color: PERFIS[2].cor },
} satisfies ChartConfig

const decimais = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function comSinal(valor: number) {
  return `${valor > 0 ? "+" : ""}${formatarInteiro(valor)}`
}

const variaveis = [
  { chave: "incidencia", nome: "Incidência média", formatar: formatarInteiro },
  {
    chave: "variacao",
    nome: "Variação entre anos",
    formatar: (v: number) => decimais.format(v),
  },
  {
    chave: "sazonal",
    nome: "Concentração sazonal",
    formatar: (v: number) => decimais.format(v),
  },
  { chave: "tendencia", nome: "Tendência", formatar: comSinal },
] as const

export function ChartPerfis({ uf, recorte }: { uf: string; recorte: string }) {
  const { dados, erro } = usePerfis()
  if (!dados) return <EstadoCarregamento erro={erro} className="h-105" />
  const contagem = contarPerfis(dados, uf)
  const serie = GRUPOS.map((grupo) => ({
    grupo: String(grupo),
    municipios: contagem[grupo],
    fill: PERFIS[grupo].cor,
  }))
  const percentual = (n: number) =>
    contagem.total ? (n / contagem.total) * 100 : 0

  return (
    <Card className="@container/perfis flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <span>Perfis dos municípios, {recorte}, 2000–2025</span>
          <Ajuda
            rotulo="Sobre os perfis"
            texto="Os 1.794 municípios foram agrupados com K-Means a partir de quatro variáveis: incidência média, variação entre os anos, concentração dos casos ao longo do ano e tendência. Cada fatia é municípios do perfil ÷ municípios do recorte."
          />
        </CardTitle>
        <CardDescription>
          Municípios de cada perfil ÷ municípios do recorte. O filtro de ano não
          altera os perfis.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 items-center">
        <div className="flex w-full flex-col items-center gap-6 @md/perfis:flex-row @md/perfis:justify-center">
          <ChartContainer
            config={chartConfig}
            className="aspect-square h-55 w-55 shrink-0"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    hideLabel
                    nameKey="grupo"
                    formatter={formatadorTooltip(
                      chartConfig,
                      (v) =>
                        `${formatarInteiro(v)} (${formatarDecimal(percentual(v))}%)`
                    )}
                  />
                }
              />
              <Pie
                data={serie}
                dataKey="municipios"
                nameKey="grupo"
                innerRadius={68}
                outerRadius={104}
                strokeWidth={2}
                stroke="var(--card)"
              >
                <Label
                  content={({ viewBox }) => {
                    if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox))
                      return null
                    const cx = viewBox.cx ?? 0
                    const cy = viewBox.cy ?? 0
                    return (
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        <tspan
                          x={cx}
                          y={cy - 6}
                          className="fill-foreground text-xl font-bold"
                        >
                          {formatarInteiro(contagem.total)}
                        </tspan>
                        <tspan
                          x={cx}
                          y={cy + 16}
                          className="fill-muted-foreground text-xs"
                        >
                          municípios
                        </tspan>
                      </text>
                    )
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
          <ul className="grid w-full max-w-sm gap-2.5 text-sm">
            {GRUPOS.map((grupo) => (
              <li key={grupo} className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-xs"
                  style={{ background: PERFIS[grupo].cor }}
                />
                <span className="text-muted-foreground">
                  {PERFIS[grupo].nome}
                </span>
                <span className="ml-auto font-medium tabular-nums">
                  {formatarDecimal(percentual(contagem[grupo]))}%
                </span>
                <span className="w-12 text-right text-muted-foreground tabular-nums">
                  {formatarInteiro(contagem[grupo])}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start gap-1 text-sm">
        <div className="font-medium">
          {formatarDecimal(percentual(contagem[2]))}% dos municípios estão no
          perfil em alta e concentrada
        </div>
        <div className="text-muted-foreground">
          São perfis predominantes: a separação entre os grupos é limitada
          (silhueta de 0,25).
        </div>
      </CardFooter>
    </Card>
  )
}

export function TabelaPerfis() {
  const { dados, erro } = usePerfis()
  if (!dados) return <EstadoCarregamento erro={erro} className="h-105" />
  const medianas = medianasPorGrupo(dados)
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <span>O que diferencia os perfis, Nordeste</span>
          <Ajuda
            rotulo="Sobre as variáveis"
            texto="Incidência média: casos por 100 mil habitantes por ano. Variação entre anos: coeficiente de variação das incidências anuais. Concentração sazonal: de 0 (casos espalhados no ano) a 1 (casos nos mesmos meses). Tendência: incidência média de 2013–2025 menos a de 2000–2012."
          />
        </CardTitle>
        <CardDescription>
          Mediana dos municípios de cada perfil nas quatro variáveis do
          agrupamento.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Variável</TableHead>
                {GRUPOS.map((grupo) => (
                  <TableHead
                    key={grupo}
                    className="h-auto py-2 text-right whitespace-normal"
                  >
                    {PERFIS[grupo].nome}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {variaveis.map((v) => (
                <TableRow key={v.chave}>
                  <TableCell className="font-medium whitespace-normal">
                    {v.nome}
                  </TableCell>
                  {GRUPOS.map((grupo) => (
                    <TableCell key={grupo} className="text-right tabular-nums">
                      {v.formatar(medianas[grupo][v.chave])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start gap-1 text-sm">
        <div className="font-medium">
          O perfil em alta cresceu e concentra os casos em menos meses
        </div>
        <div className="text-muted-foreground">
          “Em alta” se refere à tendência de crescimento, e não à faixa de
          incidência alta.
        </div>
      </CardFooter>
    </Card>
  )
}
