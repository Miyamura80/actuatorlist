# Map outlines

TopoJSON for the map kit (`frontend/src/components/maps/`). Each file is under
300 KB; `tests/supply-chain/map-kit.test.ts` checks the sizes and properties.

| File | Content | Source scale | Properties |
|------|---------|--------------|------------|
| `world-110m.json` | Countries, Antarctica dropped | 1:110m admin-0 | `iso` (ISO 3166-1 alpha-2), `name` |
| `world-50m.json` | Countries, simplified to 30% | 1:50m admin-0 | `iso`, `name` |
| `jp-admin1.json` | Japan, 47 prefectures | 1:10m admin-1, 15% | `code` (ISO 3166-2), `name` |
| `cn-admin1.json` | China, provinces | 1:10m admin-1, 15% | `code`, `name` |
| `kr-admin1.json` | South Korea, 17 provinces and cities | 1:10m admin-1, 15% | `code`, `name` |
| `us-admin1.json` | United States, 50 states and DC | 1:10m admin-1, 15% | `code`, `name` |
| `de-admin1.json` | Germany, 16 states, English names | 1:10m admin-1, 15% | `code`, `name` |
| `ch-admin1.json` | Switzerland, 26 cantons | 1:10m admin-1, 30% | `code`, `name` |
| `gb-admin1.json` | United Kingdom, 9 English regions, Scotland, Wales and Northern Ireland, merged from counties | 1:10m admin-1, 10% | `code`, `name` |
| `it-admin1.json` | Italy, 20 regions merged from provinces, English names | 1:10m admin-1, 12% | `code`, `name` |

English regions have no ISO 3166-2 code, so theirs is `GB-` plus the ONS code
(`GB-E12000005`).

## Licence

Made with [Natural Earth](https://www.naturalearthdata.com/), free vector and
raster map data, which is in the public domain. The GeoJSON came from the
[natural-earth-vector](https://github.com/nvkelso/natural-earth-vector)
repository (`geojson/ne_110m_admin_0_countries`, `ne_50m_admin_0_countries`,
`ne_10m_admin_1_states_provinces`). Natural Earth draws boundaries as they are
administered on the ground; the atlas shows them without endorsing any claim.

## Rebuilding

With [mapshaper](https://github.com/mbloch/mapshaper) (`bunx mapshaper`):

```bash
# world: iso from ISO_A2_EH ("-99" becomes empty), Antarctica dropped
mapshaper -i ne_110m_admin_0_countries.geojson -filter 'ISO_A2_EH != "AQ"' \
  -each 'iso=ISO_A2_EH=="-99"?"":ISO_A2_EH, name=NAME' -filter-fields iso,name \
  -rename-layers countries -o world-110m.json format=topojson quantization=1e5
# the 50m file adds: -simplify 30% keep-shapes
# admin-1, per country (JP, CN, KR, US):
mapshaper -i ne_10m_admin_1_states_provinces.geojson -filter "iso_a2 == 'JP'" \
  -simplify 15% keep-shapes -each 'code=iso_3166_2, name=name' \
  -filter-fields code,name -rename-layers admin1 \
  -o jp-admin1.json format=topojson quantization=1e5
# Germany and Switzerland take English names; the UK merges counties into regions
mapshaper -i ne_10m_admin_1_states_provinces.geojson -filter "iso_a2 == 'DE'" \
  -simplify 15% keep-shapes \
  -each 'code=iso_3166_2, name=({"DE-MV":"Mecklenburg-Western Pomerania","DE-HB":"Bremen"})[iso_3166_2]||name_en' \
  -filter-fields code,name -rename-layers admin1 \
  -o de-admin1.json format=topojson quantization=1e5
mapshaper -i ne_10m_admin_1_states_provinces.geojson -filter "iso_a2 == 'CH'" \
  -simplify 30% keep-shapes \
  -each 'code=iso_3166_2, name=({"CH-ZH":"Zurich","CH-SG":"St. Gallen","CH-GE":"Geneva"})[iso_3166_2]||name' \
  -filter-fields code,name -rename-layers admin1 \
  -o ch-admin1.json format=topojson quantization=1e5
mapshaper -i ne_10m_admin_1_states_provinces.geojson -filter "iso_a2 == 'GB'" \
  -each 'nm=geonunit!="England"?geonunit:({"Greater London":"London","East":"East of England"})[region]||region' \
  -dissolve nm \
  -simplify 10% keep-shapes \
  -each 'name=nm, code=({"Scotland":"GB-SCT","Wales":"GB-WLS","Northern Ireland":"GB-NIR","North East":"GB-E12000001","North West":"GB-E12000002","Yorkshire and the Humber":"GB-E12000003","East Midlands":"GB-E12000004","West Midlands":"GB-E12000005","East of England":"GB-E12000006","London":"GB-E12000007","South East":"GB-E12000008","South West":"GB-E12000009"})[nm]' \
  -filter-fields code,name -rename-layers admin1 \
  -o gb-admin1.json format=topojson quantization=1e5
# Italy merges its provinces into regions
mapshaper -i ne_10m_admin_1_states_provinces.geojson -filter "iso_a2 == 'IT'" \
  -dissolve region_cod \
  -simplify 12% keep-shapes \
  -each 'code=region_cod, name=({"IT-21":"Piedmont","IT-23":"Aosta Valley","IT-25":"Lombardy","IT-32":"Trentino-South Tyrol","IT-34":"Veneto","IT-36":"Friuli-Venezia Giulia","IT-42":"Liguria","IT-45":"Emilia-Romagna","IT-52":"Tuscany","IT-55":"Umbria","IT-57":"Marche","IT-62":"Lazio","IT-65":"Abruzzo","IT-67":"Molise","IT-72":"Campania","IT-75":"Apulia","IT-77":"Basilicata","IT-78":"Calabria","IT-82":"Sicily","IT-88":"Sardinia"})[region_cod]' \
  -filter-fields code,name -rename-layers admin1 \
  -o it-admin1.json format=topojson quantization=1e5
```
