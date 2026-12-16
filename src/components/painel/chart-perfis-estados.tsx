import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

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
import { NORDESTE, formatarDecimal, formatarInteiro } from "@/lib/dengue"
import { contarPerfis, emAltaPorEstado, PERFIS, usePerfis } from "@/lib/perfis"

const chartConfig = {
  percentual: { label: "% dos municípios", color: PERFIS[2].cor },
} satisfies ChartConfig

export function ChartPerfisEstados({
  uf,
  onUf,
}: {
  uf: string
  onUf: (uf: string) => void
}) {
  const { dados: linhas, erro } = usePerfis()
  if (!linhas) return <EstadoCarregamento erro={erro} className="h-75" />
  const dados = emAltaPorEstado(linhas)
  const nordeste = contarPerfis(linhas, NORDESTE)
  const media = (nordeste[2] / nordeste.total) * 100

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <span>Municípios “{PERFIS[2].nome}”, por estado</span>
          <Ajuda
            rotulo="Sobre os perfis por estado"
            texto="Cada barra é municípios do estado no perfil em alta e concentrada ÷ municípios do estado × 100. A barra maior é a maior proporção, não o estado com mais municípios. O perfil foi calculado com 2000–2025 inteiro, então o filtro de ano não altera o gráfico. A linha tracejada marca o percentual do Nordeste."
          />
        </CardTitle>
        <CardDescription>
          Percentual dos municípios de cada estado nesse perfil, 2000–2025.
          Clique num estado para filtrar.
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
              interval={0}
            />
            <XAxis type="number" dataKey="percentual" hide />
            <ReferenceLine
              x={media}
              strokeDasharray="4 4"
              className="stroke-muted-foreground/50"
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const e = payload?.[0]?.payload as
                      (typeof dados)[number] | undefined
                    return e
                      ? `${e.nome}: ${formatarInteiro(e.emAlta)} de ${formatarInteiro(e.municipios)} municípios`
                      : null
                  }}
                  formatter={formatadorTooltip(
                    chartConfig,
                    (v) => `${formatarDecimal(v)}%`
                  )}
                />
              }
            />
            <Bar
              dataKey="percentual"
              fill="var(--color-percentual)"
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
                dataKey="percentual"
                position="right"
                offset={8}
                className="fill-foreground"
                fontSize={12}
                formatter={(v) => `${formatarInteiro(Number(v))}%`}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="text-sm text-muted-foreground">
        A linha tracejada marca o Nordeste inteiro: {formatarInteiro(media)}%.
        Os dois perfis aparecem nos nove estados.
      </CardFooter>
    </Card>
  )
}
