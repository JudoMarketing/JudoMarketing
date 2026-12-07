# Judo Marketing

Judo Marketing es una agencia de Miami (Florida) que hace websites y apps
para negocios pequeños y medianos, con estrategias para crecer rápido y
asesoría de negocio. La puerta de entrada es el **Full Diagnostic**: un
informe en PDF del website y de la presencia en internet, con su plan.
Los precios viven en un solo lugar: `src/content/pricing.json`.

Este repositorio tiene tres cosas:

1. **judomarketing.net**: el sitio bilingüe (servicios, diagnóstico, salud
   mental, showcase, pago con Stripe, política) y el **portal de admin**, desde
   donde se supervisan los sitios de los clientes, se mandan los contratos y
   se lleva el cobro.
2. **El kit de los sitios de clientes** (`kit/`): lo que cada website nuevo
   copia para conectarse al panel central. Cómo se arranca uno:
   `kit/NUEVO-SITIO.md` y `docs/PROMPT-WEBSITE-NUEVO.md`.
3. **El sistema de marketing y la memoria de la casa:** Vendito (el socio de
   ventas), las fábricas de videos y carruseles, las auditorías y las reglas
   que aprendimos.

JuditoADS y Juditos son negocios aparte que Judo Marketing administra. En
judomarketing.net viven solo en el menú de arriba; su código está en sus
propios repos.

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| El mapa completo del sistema | `.claude/skills/vendito/references/mapa.md` |
| Las reglas de la casa y los errores que no se repiten | [docs/CEREBRO.md](docs/CEREBRO.md) (la sección 10 antes de tocar git, Vercel, dependencias, claves o videos) |
| Lo que Junior ya decidió | [docs/vendito/decisiones.md](docs/vendito/decisiones.md) |
| La estrategia y la meta | [docs/ESTRATEGIA.md](docs/ESTRATEGIA.md) |
| La marca (colores, letra, logos originales en `assets/brand/`) | [docs/BRAND.md](docs/BRAND.md) |
| Google, Bing, la IA y las palabras clave | [docs/BUSCADORES.md](docs/BUSCADORES.md) |
| Seguridad (los 23 ataques, inventario de sitios) | [docs/SEGURIDAD.md](docs/SEGURIDAD.md) |
| La política y los contratos | [docs/legal/](docs/legal/README.md) |
| La Biblioteca Judo (videos, carruseles y herramientas terminadas) | [docs/BIBLIOTECA.md](docs/BIBLIOTECA.md) |
| Las auditorías (semanal de los sitios y de presencia para clientes) | [docs/AUDITORIA-RUTINA.md](docs/AUDITORIA-RUTINA.md), [docs/AUDITORIA-CLIENTES.md](docs/AUDITORIA-CLIENTES.md) |
| La prospección por correo (en pausa, con su tarea diaria) | [docs/LEADS.md](docs/LEADS.md) |
| Las skills (Vendito, videos, carruseles, auditoría) | `.claude/skills/` |

## Stack

- Next.js (App Router) + Tailwind CSS 4, en Vercel.
- next-intl: inglés en `/` y español en `/es`.
- Supabase: Postgres, Auth y Storage (`supabase/migrations/`).
- Stripe para los cobros; correo con nodemailer.

## Desarrollo

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # build de producción; antes y después corre la revisión de seguridad
```

Todo cambio se prueba también en el teléfono (390 y 360 px):
`node scripts/auditoria/movil.mjs <sitio>`. Y todo sitio pasa
`node scripts/auditoria/buscadores.mjs <sitio>`.

## Ramas del repositorio

| Rama | Para qué |
| --- | --- |
| `master` | La rama de producción: lo que está aquí es judomarketing.net (Vercel → Settings → Git → Production Branch). También es donde vive el cerebro y donde llegan los aportes de otros proyectos. |
| `claude/judo-marketing-redesign-ci2rj5` | La rama de trabajo de Vendito. Lo que se termina aquí se une a `master` para publicarlo. |

Reglas:

- Antes de empujar, `git pull --rebase` por si otra sesión empujó primero.
- El chat de otro proyecto (JuditoADS, Juditos) que cambia algo de este
  repositorio trabaja en una rama propia y temporal; se une a `master` desde
  el chat de Judo Marketing y después se borra. Los aportes al cerebro
  (`docs/CEREBRO-APORTES.md`) van directo a `master`.
- Antes de concluir que una rama se movió, se comprueba con
  `git ls-remote --heads origin`.
- Las ramas de archivo que no se unieron (`archivo/kit-cerebro`,
  `archivo/judiwebs`) quedan solo para consultar; no se trabaja sobre ellas.
  El cerebro profundo del kit se trae con
  `git checkout origin/archivo/kit-cerebro -- kit/cerebro`.

## Deploy (Vercel)

1. `master` es la rama de producción; las demás ramas salen como preview.
2. Framework: Next.js, sin configuración extra. Los crons están en
   `vercel.json`.
3. Variables de entorno: ver `.env.example`. Todas van en Production. En
   Preview van solo `NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (sin ellas el build de una vista previa
   falla con "supabaseUrl is required"). La service role key y las llaves de
   Stripe y Google nunca van en Preview: una vista previa tendría acceso
   total a la base de producción.
4. La base: las migraciones de `supabase/migrations/` se aplican en orden en
   el SQL Editor de Supabase.
