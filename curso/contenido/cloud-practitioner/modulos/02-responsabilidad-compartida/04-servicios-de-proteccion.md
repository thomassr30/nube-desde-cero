---
titulo: Servicios de protección
minutos: 8
---
AWS ofrece varios servicios de seguridad con nombres parecidos. El examen describe un problema y pide el servicio; conviene asociar cada uno a una sola idea.

## Detener ataques

| Servicio | Una idea | Detalle |
|---|---|---|
| ==AWS Shield== | Ataques de denegación de servicio, o DDoS | Shield Standard viene incluido y sin costo. Shield Advanced es de pago y agrega protección ampliada y acceso a un equipo de respuesta |
| ==AWS WAF== | Cortafuegos de aplicaciones web | Filtra peticiones HTTP maliciosas, como inyección SQL o *cross-site scripting* |
| ==AWS Firewall Manager== | Reglas de cortafuegos en muchas cuentas | Aplica las mismas reglas de WAF, Shield y grupos de seguridad en todas las cuentas de una organización |

::: examen
DDoS es Shield. Inyección SQL o filtrar tráfico web por reglas es WAF. Si el enunciado dice «sin costo adicional» y DDoS, es Shield Standard.
:::

## Detectar problemas

| Servicio | Una idea | Qué revisa |
|---|---|---|
| ==Amazon GuardDuty== | Detección de amenazas | Analiza registros de la cuenta y de la red para encontrar actividad sospechosa, como una instancia minando criptomonedas |
| ==Amazon Inspector== | Vulnerabilidades | Escanea instancias EC2, imágenes de contenedores y funciones Lambda en busca de software vulnerable |
| ==Amazon Macie== | Datos sensibles | Busca datos personales en S3 |
| ==AWS Security Hub== | Vista única | Reúne los hallazgos de los demás y revisa buenas prácticas |
| ==Amazon Detective== | Investigación | Une los registros relacionados con un hallazgo para encontrar su causa y su alcance |

La forma de no confundir los dos primeros: GuardDuty mira el ==comportamiento==, lo que está pasando. Inspector mira el ==software==, lo que está instalado.

## Recomendaciones

==AWS Trusted Advisor== revisa la cuenta y entrega recomendaciones en estas categorías: optimización de costos, rendimiento, seguridad, tolerancia a fallas, límites de servicio y excelencia operativa. Entre sus revisiones de seguridad están los buckets de S3 abiertos y la falta de MFA en la cuenta raíz.

::: real
Las revisiones completas de Trusted Advisor exigen un plan de soporte Business Support+ o superior. Con el plan básico solo se ve un grupo reducido de revisiones. En el laboratorio, AWS Emulator reproduce ese detalle: responde que la operación requiere una suscripción de soporte.
:::

## Cortafuegos de red

Dentro de una VPC hay dos filtros de tráfico. El módulo 7 los trata en detalle; por ahora basta con la diferencia:

| | Grupo de seguridad | Lista de control de acceso de red |
|---|---|---|
| Se aplica a | Una instancia | Una subred |
| Reglas | Solo permitir | Permitir y denegar |
| Estado | Con estado: la respuesta pasa sola | Sin estado: la respuesta necesita su propia regla |

## Dónde buscar ayuda

- El **Centro de seguridad de AWS** y el **blog de seguridad** publican guías y boletines.
- El **Centro de conocimientos** responde preguntas frecuentes.
- **AWS Marketplace** ofrece productos de seguridad de terceros que se despliegan sobre AWS.
