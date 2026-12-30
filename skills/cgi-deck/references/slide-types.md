# Slide types (JSON schema, as rendered by assets/template.html)
Common fields: `type`, `eyebrow` ("Chapter / Sub" split on " / "), `title`, `body` (lead), `callout` {kicker,title,body,tone:"light"}, `note` (small grey source line). Text supports `<br>` and `code` in backticks; "[À compléter ...]" is highlighted red as a TODO.
Theme: hero = dark, metrics = accent gradient (purple to red), everything else light. Override with `theme`.
Auto-fit shrinks overflowing slides; keep slides light anyway. `deck.fontScale` 1.12 default.

- **hero**: first slide = cover (logo, title with gradient on last word or `highlight`, `body`, `chips[]`, `fine`). With `block`>=1 = full-screen chapter divider with big number. With `closing:true` = closing cover. Optional `image` (data URI).
- **metrics**: `metrics[{value,label,sub,percent?(ring),spark?}]`, 2-4 big counting numbers. Values like "5,3 k€" animate (keep unit short, 4 metrics = short values). Renders `callout` and `note` (patched in this template).
- **flow**: `steps[{icon,title,body,value,valueLabel,tag,key}]` horizontal timeline nodes; `callout`.
- **pairs**: `heads{bad,good}`, `rows[{bad,good}]`: red-to-green rows (before/after, risk/safeguard).
- **cards**: `columns`, `cards[{icon,title,body,items}]`.
- **table**: `columns[{label,width}]`, `rows[{cells:[ "text" | {text,strong,muted,tags} ]}]`.
- **compare**: `chartLabel`, `unit`, `bars[{label,value,display}]` (horizontal bars; use short `display`), optional `panels`.
- **chevrons**: `steps[{title,sub,body}]` + `figures[{value,label,sub}]`.
- **split**: `panels[{kicker,icon,tone(go|review|stop|good|bad|purple|magenta),items[]}]`, `panelsLabel`, `three:true`.
- **quad**: `xAxis/yAxis{label,low,high}`, `cells{tl,tr,bl,br:{kicker,tone,title,example}}`.
- **timeline**, **stack**, **converge**, **balance**, **funnel**, **hub**, **tree**, **wheel**, **goals**, **families**, **spotlight**, **inject**, **costcalc**, **recap**: see assets/template.html renderer functions with the same names (search `function <name>(`).
- Icons: cost revenue code process people data law shield brain gauge loop deal layers maze network clock check truck camera forecast sensor server file coin search key tag queue window bolt play settings home chat.
Example: references/example-deck-fr.json (18 slides, full pitch deck).
