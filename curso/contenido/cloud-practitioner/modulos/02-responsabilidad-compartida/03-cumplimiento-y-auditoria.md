---
titulo: Cumplimiento y auditoría
minutos: 8
---
Cumplir una norma en la nube exige dos pruebas: que la infraestructura del proveedor cumple, y que lo que tú construiste encima también.

## La prueba de AWS: AWS Artifact

==AWS Artifact== es un portal de autoservicio, sin costo, donde se descargan los informes de auditoría de AWS, como los informes SOC, las certificaciones ISO y la atestación PCI DSS. También permite revisar y aceptar acuerdos con AWS.

::: examen
Cuando un auditor pide evidencia de que AWS cumple una norma, la respuesta es AWS Artifact. Es de las preguntas más repetidas del dominio.
:::

Que AWS esté certificado no certifica al cliente. La infraestructura cumple; la aplicación del cliente debe demostrar lo suyo. Es el modelo de responsabilidad compartida aplicado al cumplimiento.

Además, las exigencias varían según el servicio y la región. No todos los servicios están cubiertos por todos los programas, y algunas normas obligan a que los datos permanezcan en un país determinado.

## La prueba del cliente: quién hizo qué

Tres servicios responden preguntas distintas. Confundirlos es el error más común.

| Servicio | Pregunta que responde | Ejemplo |
|---|---|---|
| ==AWS CloudTrail== | ¿Quién hizo qué y cuándo? | Qué usuario borró un bucket ayer |
| ==AWS Config== | ¿Cómo está configurado un recurso y cómo cambió? | Qué grupos de seguridad permiten acceso desde cualquier origen |
| ==Amazon CloudWatch== | ¿Cómo se está comportando? | Uso de CPU, errores, alarmas |

CloudTrail registra las llamadas a la API de la cuenta: quién, desde dónde, cuándo y qué operación. Viene activado con un historial de 90 días; para guardar los registros más tiempo se crea un rastro, o *trail*, que los escribe en un bucket de S3.

AWS Config guarda el historial de configuración de los recursos y los evalúa contra reglas, por ejemplo que todos los discos estén cifrados.

::: examen
«Auditar llamadas a la API» o «investigar quién hizo un cambio» es CloudTrail. «Evaluar si los recursos cumplen una regla» o «ver el historial de configuración» es Config. «Métricas, registros de aplicación y alarmas» es CloudWatch.
:::

## Reunir la evidencia

==AWS Audit Manager== recopila evidencia de forma continua y la ordena según marcos como PCI DSS o el RGPD europeo, para preparar auditorías sin armar planillas a mano.

## Gobernar varias cuentas

==AWS Organizations== agrupa cuentas bajo una administración central. Sus ==políticas de control de servicios==, o SCP, fijan el máximo de lo que cualquier usuario de una cuenta puede hacer, incluso el raíz. ==AWS Control Tower== arma un entorno de varias cuentas ya configurado según buenas prácticas.
