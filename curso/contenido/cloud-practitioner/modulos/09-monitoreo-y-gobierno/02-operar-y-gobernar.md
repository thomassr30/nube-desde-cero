---
titulo: Operar y gobernar a escala
minutos: 8
---
Cuando una cuenta se convierte en decenas, las preguntas cambian: cómo se aplican las mismas reglas en todas, cómo se administran cientos de servidores y cómo se evita el desorden.

## Administrar servidores: AWS Systems Manager

==AWS Systems Manager== reúne herramientas para operar instancias, en AWS y fuera de AWS, sin entrar a cada una.

| Función | Para qué |
|---|---|
| Session Manager | Abrir una terminal en una instancia sin abrir el puerto 22 ni manejar llaves SSH |
| Patch Manager | Aplicar parches a muchas instancias |
| Run Command | Ejecutar un comando en muchas instancias a la vez |
| Parameter Store | Guardar valores de configuración y secretos simples |

## Varias cuentas: AWS Organizations

==AWS Organizations== administra varias cuentas como una sola unidad.

- ==Facturación consolidada==: una sola factura, y el uso de todas las cuentas se suma para alcanzar descuentos por volumen.
- ==Unidades organizativas==: carpetas que agrupan cuentas, por ejemplo Producción y Desarrollo.
- ==Políticas de control de servicios==: límites que se aplican a todas las cuentas de una unidad.

Para compartir recursos entre cuentas sin duplicarlos está ==AWS Resource Access Manager==, o AWS RAM. Con él, una cuenta central puede compartir con las demás cuentas de la organización recursos como subredes de una VPC o reglas de DNS.

==AWS Control Tower== arma y mantiene un entorno de varias cuentas con buenas prácticas ya aplicadas. Usa Organizations por debajo.

::: examen
«Una sola factura para varias cuentas» y «descuentos por volumen agregado» son la facturación consolidada de Organizations. «Configurar un entorno de varias cuentas siguiendo buenas prácticas» es Control Tower.
:::

## Estandarizar lo que se puede crear

| Servicio | Para qué |
|---|---|
| ==AWS Service Catalog== | Un catálogo de productos aprobados por la empresa, para que los equipos solo desplieguen lo permitido |
| ==AWS License Manager== | Controlar el uso de licencias de software |
| ==AWS Resource Groups== y etiquetas | Agrupar y encontrar recursos por proyecto, entorno o dueño |

## Límites de la cuenta: Service Quotas

Cada cuenta tiene ==cuotas==, antes llamadas límites de servicio: cuántas instancias de un tipo puede tener encendidas, cuántos buckets, cuántas VPC por región. ==Service Quotas== muestra en un solo lugar los valores vigentes y cuánto se está usando, y permite pedir un aumento.

::: examen
«Ver o aumentar el número máximo de instancias que permite la cuenta» es Service Quotas. Trusted Advisor también avisa cuando el uso se acerca a un límite, en su categoría de límites de servicio.
:::

En el laboratorio, Floci responde a Service Quotas:

```bash
aws service-quotas list-service-quotas --service-code ec2 \
  --query "Quotas[0:5].[QuotaName,Value]" --output table
```

## Recomendaciones automáticas

| Servicio | Qué recomienda |
|---|---|
| ==AWS Trusted Advisor== | Mejoras en costos, rendimiento, seguridad, tolerancia a fallas, límites de servicio y excelencia operativa |
| ==AWS Compute Optimizer== | El tamaño correcto de instancias, volúmenes y funciones según su uso real |
| ==AWS Well-Architected Tool== | Los riesgos de una carga de trabajo frente a los seis pilares |

::: examen
Trusted Advisor revisa la cuenta en general, contra buenas prácticas. Compute Optimizer mira el uso real de cada recurso y sugiere un tamaño. Las dos opciones suelen aparecer juntas en la misma pregunta.
:::
