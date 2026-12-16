import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import { formatadorTooltip } from "@/components/painel/tooltip-valor"
import { Ajuda } from "@/components/painel/ajuda"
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
import type { LinhaUfAno } from "@/lib/api"
import {
  LIMITE_ALTA,
  NORDESTE,
  type Periodo,
  formatarDecimal,
  formatarInteiro,
  incidencia,
  noPeriodo,
  rotuloPeriodo,
} from "@/lib/dengue"

const chartConfig = {
  incidencia: { label: "Incidência por 100 mil", color: "var(--chart-1)" },
} satisfies ChartConfig

export function ChartRankingEstados({
  linhas,
  ano,
  uf,
  onUf,
}: {
  linhas: LinhaUfAno[]
  ano: Periodo
  uf: string
  onUf: (uf: string) => void
}) {
  const porEstado = new Map<
    string,
    { sigla: string; nome: string; casos: number; populacao: number }
  >()
  for (const l of linhas.filter((l) => noPeriodo(l.ano, ano))) {
    const e = porEstado.get(l.sigla) ?? {
      sigla: l.sigla,
      nome: l.nome,
      casos: 0,
      populacao: 0,
    }
    e.casos += l.casos
    e.populacao += l.populacao
    porEstado.set(l.sigla, e)
  }
  const dados = [...porEstado.values()]
    .map((e) => ({
      sigla: e.sigla,
      nome: e.nome,
      incidencia: Math.round(incidencia(e.casos, e.populacao) * 10) / 10,
    }))
    .sort((a, b) => b.incidencia - a.incidencia)
  const maior = dados[0]
  const menor = dados[dados.length - 1]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <span>
            {typeof ano === "number"
              ? `Incidência por estado em ${ano}`
              : `Incidência média anual por estado, ${rotuloPeriodo(ano)}`}
          </span>
          <Ajuda
            rotulo="Sobre a incidência por estado"
            texto="Cada barra é casos do período × 100 mil ÷ soma da população de cada ano. No período completo, isso é a média anual. A barra maior é a maior taxa, não o estado com mais casos. A linha tracejada marca 300 por 100 mil, início do nível alto."
          />
        </CardTitle>
        <CardDescription>
          Casos × 100 mil ÷ soma da população de cada ano. Clique num estado
          para filtrar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-75 w-full"
        >
          <BarChart
            data={dados}
            layout="vertical"
            margin={{ left: 0, right: 48 }}
          >
            <YAxis
              dataKey="sigla"
              type="category"
              tickLine={false}
              axisLine={false}
              width={32}
            />
            <XAxis type="number" dataKey="incidencia" hide />
            <ReferenceLine
              x={LIMITE_ALTA}
              strokeDasharray="4 4"
              className="stroke-muted-foreground/50"
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.nome}
                  formatter={formatadorTooltip(chartConfig, formatarDecimal)}
                />
              }
            />
            <Bar
              dataKey="incidencia"
              fill="var(--color-incidencia)"
              radius={4}
              className="cursor-pointer"
              onClick={(item) => {
                const sigla = (item?.payload as { sigla?: string } | undefined)
                  ?.sigla
                if (sigla) onUf(sigla === uf ? NORDESTE : sigla)
              }}
            >
              {dados.map((d) => (
                <Cell
                  key={d.sigla}
                  fillOpacity={uf === NORDESTE || uf === d.sigla ? 1 : 0.35}
                />
              ))}
              <LabelList
                dataKey="incidencia"
                position="right"
                offset={8}
                className="fill-foreground"
                fontSize={12}
                formatter={(v) => formatarInteiro(Number(v))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
      {maior && menor && (
        <CardFooter className="flex-col items-start gap-1 text-sm">
          <div className="font-medium">
            {maior.incidencia > menor.incidencia * 50
              ? `${maior.nome} registrou ${formatarDecimal(maior.incidencia)} por 100 mil e ${menor.nome}, ${formatarDecimal(menor.incidencia)}`
              : `${maior.nome} tem ${formatarDecimal(maior.incidencia / Math.max(menor.incidencia, 0.1))}× a incidência de ${menor.nome}`}
          </div>
          <div className="text-muted-foreground">
            A linha tracejada marca 300 por 100 mil, início do nível alto. A
            ordem é a taxa, não o total de casos.
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
