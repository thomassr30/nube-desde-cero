---
titulo: Migración y adopción de la nube
minutos: 8
---
Pasar a la nube es un cambio de la organización, no solo de servidores. AWS ofrece un marco para ordenar ese cambio y un vocabulario para clasificar cómo se mueve cada aplicación.

## El marco de adopción

El ==AWS Cloud Adoption Framework==, o AWS CAF, agrupa las capacidades que una organización necesita en seis perspectivas.

| Perspectiva | Se ocupa de | A quién le habla |
|---|---|---|
| Negocio | Que la inversión en nube produzca resultados de negocio | Dirección, finanzas |
| Personas | Cultura, estructura y capacitación | Recursos humanos, liderazgo |
| Gobernanza | Coordinar iniciativas, gestionar riesgos y costos | Dirección de TI, riesgo, finanzas |
| Plataforma | Construir una plataforma de nube escalable | Arquitectos e ingenieros |
| Seguridad | Confidencialidad, integridad y disponibilidad | Seguridad y cumplimiento |
| Operaciones | Entregar los servicios al nivel que el negocio necesita | Operaciones e infraestructura |

Las tres primeras son de negocio y las tres últimas son técnicas.

AWS describe los beneficios de seguir el marco como cuatro resultados de negocio:

| Resultado | Qué significa |
|---|---|
| Menor riesgo de negocio | Más fiabilidad, disponibilidad y seguridad que en la infraestructura propia |
| Mejor desempeño ambiental, social y de gobernanza | Menos consumo de energía y una huella de carbono menor, conocido como desempeño ESG |
| Más ingresos | Lanzar productos y entrar a mercados nuevos más rápido |
| Mayor eficiencia operativa | Menos costo de operación y más productividad de los equipos |

::: examen
Una pregunta frecuente pide la perspectiva según la preocupación. Capacitar al personal es Personas. Controlar el gasto y el riesgo es Gobernanza. Diseñar la arquitectura es Plataforma.
:::

## Estrategias de migración

Cada aplicación puede moverse de una forma distinta. Se conocen como las siete erres.

| Estrategia | Qué significa |
|---|---|
| Retirar | Apagar lo que ya no se necesita |
| Retener | Dejarla donde está, por ahora |
| Realojar | Moverla tal cual a la nube, sin cambios. En inglés, *lift and shift* |
| Reubicar | Mover la plataforma completa a la nube sin cambiar su operación |
| Recomprar | Reemplazarla por un producto SaaS |
| Replataformar | Moverla con algunos ajustes, como pasar la base de datos a un servicio administrado |
| Refactorizar | Rediseñarla para aprovechar la nube |

De arriba hacia abajo aumenta el esfuerzo y también el beneficio que se obtiene de la nube.

## Servicios que ayudan a migrar

Una migración tiene tres momentos y cada uno tiene sus herramientas.

| Momento | Necesidad | Servicio |
|---|---|---|
| Evaluar | Estimar cuánto costaría la carga actual en AWS, para armar el caso de negocio | ==Migration Evaluator== |
| Evaluar | Descubrir qué servidores hay, cómo están configurados y de qué dependen | ==AWS Application Discovery Service== |
| Mover | Mover servidores completos a AWS | ==AWS Application Migration Service== |
| Mover | Mover bases de datos con poca interrupción, manteniendo el origen en funcionamiento | ==AWS Database Migration Service== |
| Mover | Convertir el esquema de una base de datos a otro motor, por ejemplo de Oracle a PostgreSQL | ==AWS Schema Conversion Tool== |
| Seguir | Ver el avance de toda la migración en un solo lugar | ==AWS Migration Hub== |

::: real
La guía del examen todavía nombra Application Discovery Service y Migration Hub, aunque dejaron de aceptar clientes nuevos en noviembre de 2025 y Migration Hub se retira el 31 de marzo de 2027. AWS recomienda ahora AWS Transform para descubrir, evaluar y seguir migraciones. En el examen, responde con los nombres de la guía.
:::

::: ojo
La familia AWS Snow trasladaba grandes volúmenes de datos en dispositivos físicos y aparece en mucho material de estudio. La guía del examen ya no la nombra y AWS retira Snowball el 31 de diciembre de 2026. Hoy los datos se transfieren por red con AWS DataSync, o se llevan los discos a un AWS Data Transfer Terminal.
:::

::: examen
Database Migration Service copia los datos y puede mantener las dos bases sincronizadas mientras dura la migración, lo que se conoce como replicación. Si además cambia el motor de la base de datos, el esquema se convierte primero con Schema Conversion Tool.
:::
