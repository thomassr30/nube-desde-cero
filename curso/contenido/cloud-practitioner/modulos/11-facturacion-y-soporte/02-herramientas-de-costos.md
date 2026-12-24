---
titulo: Herramientas para estimar y controlar el gasto
minutos: 9
---
AWS tiene una herramienta para cada momento: antes de gastar, mientras se gasta y después.

| Momento | Herramienta | Qué hace |
|---|---|---|
| Antes | ==Calculadora de precios de AWS== | Estima el costo de una arquitectura antes de crearla |
| Durante | ==AWS Budgets== | Define un presupuesto y avisa cuando el gasto real o proyectado lo supera |
| Durante | Detección de anomalías de costos | Avisa cuando aparece un gasto fuera de lo habitual |
| Después | ==AWS Cost Explorer== | Muestra el gasto en gráficos, lo filtra por servicio o etiqueta y lo proyecta hacia adelante |
| Después | ==Informe de costos y uso== | El detalle más completo, línea por línea, para analizar con otras herramientas |
| Siempre | Consola de facturación y administración de costos | La factura, los pagos y el punto de entrada a todo lo anterior |
| Repartir | AWS Billing Conductor | Arma una versión propia de la factura, con tarifas y agrupaciones a medida, para cobrar o mostrar costos a clientes o áreas internas. Fuera de la guía del examen |

::: examen
Las tres que más se confunden: la calculadora ==estima== lo que aún no existe; Budgets ==avisa== cuando se pasa un límite; Cost Explorer ==analiza== lo que ya se gastó. Si la pregunta pide «el mayor nivel de detalle», es el informe de costos y uso.
:::

## Etiquetas de asignación de costos

Las ==etiquetas de asignación de costos== son etiquetas de los recursos que se activan para que aparezcan en los informes. Con ellas el gasto se reparte por proyecto, equipo o centro de costo.

Hay dos tipos:

| Tipo | Quién la crea | Ejemplo |
|---|---|---|
| ==Generada por AWS== | AWS, o un proveedor de Marketplace, la define y la aplica. Lleva el prefijo `aws:` | `aws:createdBy`, que indica quién creó el recurso |
| ==Definida por el usuario== | Tú la defines y la aplicas a cada recurso. En los informes lleva el prefijo `user:` | `user:proyecto` |

Etiquetar un recurso no basta: ambos tipos se ==activan== en la consola de facturación, y recién entonces aparecen en Cost Explorer y en el informe de costos y uso. En una organización, las activa la cuenta de administración.

::: examen
«Etiquetamos los recursos, pero no aparecen en el informe de costos» significa que falta activar las etiquetas.
:::

## Recomendaciones para gastar menos

| Herramienta | Qué recomienda |
|---|---|
| AWS Trusted Advisor | Recursos sin uso o infrautilizados, entre otras revisiones |
| AWS Compute Optimizer | El tamaño correcto de cada recurso según su uso |
| Cost Explorer | Qué reservas o Savings Plans convendría comprar |

## Buenas prácticas de costo

- Elegir el tamaño correcto antes de comprometerse a largo plazo.
- Apagar lo que no se usa, sobre todo fuera de producción.
- Usar almacenamiento por niveles y reglas de ciclo de vida.
- Preferir servicios administrados y sin servidores cuando la carga es variable.
- Etiquetar todo desde el primer día.
