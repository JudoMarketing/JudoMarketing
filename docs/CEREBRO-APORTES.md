# Aportes al cerebro

La bandeja de entrada del cerebro (`CEREBRO.md`). Cada proyecto de la casa
(JuditoADS, los websites de clientes, los Juditos) agrega aquí lo que
aprendió, **al final del archivo, sin tocar lo de los demás**. Después, desde
el chat de Judo Marketing, se curan estos aportes: los buenos pasan al
cerebro, cada uno en su sección, y la bandeja vuelve a quedar vacía.

> **Antes de aportar, lee la sección 0 del cerebro.** Judo Marketing es una
> empresa de **Florida, Estados Unidos** (Miami). Eso fija la ley aplicable de
> los contratos y políticas que escribas (Florida, tribunales de Miami-Dade),
> la regla de notificación de brechas (FIPA, no GDPR por defecto), la zona
> horaria de horarios y cron jobs (Eastern, `America/New_York`), la moneda
> (USD) y el mercado base de SEO local (Miami / South Florida).

## Cómo aportar (desde el chat de cualquier proyecto)

1. Conecta este repo a tu sesión: `add_repo JudoMarketing/JudoMarketing` y
   clónalo (es de la misma organización).
2. Agrega tu entrada **al final** de este archivo con el formato de abajo.
3. Commit y push a **`master`**, desde cualquier proyecto. Compruébalo con
   `git ls-remote --heads origin`. Si el push choca porque otro proyecto
   aportó al mismo tiempo: `git pull --rebase` y reintenta.

Qué vale la pena aportar: un patrón que funcionó, un error que costó caro y
cómo se arregló, una decisión de diseño con su porqué, un texto que convirtió
mejor que otro. Qué no: pasos rutinarios, cosas específicas de un solo
cliente que no enseñan nada general.

Lo que ya se curó no se vuelve a aportar: antes de escribir, busca en
`CEREBRO.md` si ya está.

## Formato

```
---
### AAAA-MM-DD · Proyecto · rubro
**Qué aprendimos:** una a tres líneas, directo.
**Evidencia:** qué pasó que lo demuestra (opcional pero vale doble).
```

---

*(Vacía desde el 31 de diciembre de 2026: todo lo anterior pasó a `CEREBRO.md`.
Los aportes nuevos van debajo de esta línea.)*
