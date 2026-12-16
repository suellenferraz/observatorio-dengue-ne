import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const origem = resolve(process.argv[2] ?? "../Dengue-clustering-northeast-brazil")
const csv = (arquivo) =>
  readFileSync(resolve(origem, arquivo), "utf8")
    .trim()
    .split(/\r?\n/)
    .map((linha) => linha.split(","))

const grupos = new Map(
  csv("reports/tables/kmeans_grupos_municipios.csv").slice(1)
)
const [cabecalho, ...registros] = csv(
  "data/processed/features_municipios.csv"
)
const colunas = [
  "populacao_media",
  "inc_media",
  "inc_cv",
  "sazon_R",
  "tendencia_inc",
]

const valores = registros.map((campos) => {
  const r = Object.fromEntries(cabecalho.map((c, i) => [c, campos[i]]))
  const grupo = Number(grupos.get(r.cod_mun7))
  const numeros = colunas.map((c) => Number(r[c]))
  if (
    campos.length !== cabecalho.length ||
    !/^\d{7}$/.test(r.cod_mun7) ||
    ![1, 2].includes(grupo) ||
    !numeros.every(Number.isFinite)
  ) {
    throw new Error(`linha inesperada: ${campos.join(",")}`)
  }
  return `  ('${r.cod_mun7}', ${grupo}, ${numeros.join(", ")})`
})

writeFileSync(
  new URL("./sql/perfil_municipio.sql", import.meta.url),
  `-- Perfil de cada município no agrupamento K-Means (2000-2025).
-- Gerado por scripts/gerar-perfis.mjs. Pode ser executado mais de uma vez.
begin;

create table if not exists perfil_municipio (
  cod_mun7 char(7) primary key references municipio (cod_mun7),
  grupo smallint not null check (grupo in (1, 2)),
  populacao_media double precision not null,
  inc_media double precision not null,
  inc_cv double precision not null,
  sazon_r double precision not null,
  tendencia_inc double precision not null
);

delete from perfil_municipio;

insert into perfil_municipio
  (cod_mun7, grupo, populacao_media, inc_media, inc_cv, sazon_r, tendencia_inc)
values
${valores.join(",\n")};

commit;
`
)
console.log(`${valores.length} municípios`)
