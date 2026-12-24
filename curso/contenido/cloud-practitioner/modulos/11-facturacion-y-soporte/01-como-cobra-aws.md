---
titulo: Cómo cobra AWS
minutos: 12
---
El dominio de facturación, precios y soporte pesa el 12 % del examen. Es el más corto y el más memorizable.

## Tres ideas detrás de todos los precios

1. ==Pago por uso.== Se paga lo consumido, sin contratos ni cargos por terminar.
2. ==Ahorrar al comprometerse.== Quien se compromete a un consumo por uno o tres años paga menos.
3. ==Pagar menos al usar más.== Muchos servicios bajan el precio unitario a medida que crece el volumen.

Lo que se cobra en casi todos los servicios se reduce a tres cosas: cómputo, almacenamiento y ==transferencia de datos hacia afuera==. Los datos que entran a AWS no se cobran; los que salen hacia internet sí. Mover datos de una región a otra también se cobra, y entre zonas de disponibilidad de una misma región suele tener un costo menor.

## Opciones de compra de EC2

Es la tabla más preguntada del dominio.

| Opción | Cómo funciona | Para qué carga |
|---|---|---|
| ==Bajo demanda== | Precio por segundo u hora, sin compromiso | Cargas cortas, irregulares o de prueba |
| ==Savings Plans== | Compromiso de gasto por hora durante uno o tres años. Los Compute Savings Plans siguen aplicando aunque cambie la familia, el tamaño o la región, y cubren también Fargate y Lambda; los EC2 Instance Savings Plans quedan atados a una familia en una región | Uso estable que puede cambiar de forma |
| ==Instancias reservadas== | Compromiso de uno o tres años sobre un tipo de instancia específico | Uso estable y predecible |
| ==Instancias de spot== | Capacidad sobrante de AWS con hasta 90 % de descuento; AWS puede recuperarla con dos minutos de aviso | Trabajos que toleran interrupciones |
| ==Hosts dedicados== | Un servidor físico completo para un solo cliente | Licencias atadas al hardware y exigencias normativas |
| Instancias dedicadas | Instancias en hardware que no se comparte con otros clientes | Aislamiento sin controlar el servidor físico |
| ==Reservas de capacidad bajo demanda== | Apartan capacidad de un tipo de instancia en una zona de disponibilidad, sin plazo mínimo. Se pagan mientras existan, se usen o no | Asegurar que habrá instancias disponibles para un evento o una recuperación ante desastres |

::: examen
«Garantizar que habrá capacidad en una zona específica», sin hablar de descuento, son las reservas de capacidad. «Carga que se puede interrumpir» es spot. «Uso constante durante tres años» es instancias reservadas o Savings Plans. «Traer licencias que se cuentan por núcleo o por servidor físico» es hosts dedicados. «Sin compromiso, por un pico de pocos días» es bajo demanda.
:::

## Qué tan flexible es una instancia reservada

Al comprar una instancia reservada se decide cuánto se podrá cambiar después. Hay dos clases:

| Clase | Descuento | Qué se puede cambiar |
|---|---|---|
| ==Estándar== | El mayor | Admite algunas modificaciones, pero no se cambia por otra reserva. Si sobra, se puede vender en el mercado de instancias reservadas |
| ==Convertible== | Menor | Se cambia por otra reserva convertible de distinta familia, tamaño o sistema operativo. No se puede vender |

También se elige el alcance:

| Alcance | Dónde se aplica el descuento | ¿Reserva capacidad? |
|---|---|---|
| ==Regional== | En cualquier zona de disponibilidad de la región. En la mayoría de las instancias Linux cubre además otros tamaños de la misma familia | No |
| ==Zonal== | Solo en la zona elegida y para ese tamaño exacto | Sí |

Y la forma de pago: ==todo por adelantado==, ==una parte por adelantado== o ==nada por adelantado==. Mientras más se paga al inicio, mayor es el descuento.

::: examen
«Descuento por tres años, pero quizás cambie la familia de instancia» es una reserva convertible. «El mayor descuento posible y nada va a cambiar» es una estándar a tres años, con todo por adelantado.
:::

## El nivel gratuito

El ==nivel gratuito de AWS== tiene tres clases de oferta:

- **Siempre gratuitas**: no vencen, con un límite mensual. Un ejemplo es el primer millón de invocaciones mensuales de Lambda.
- **Pruebas gratuitas**: por un tiempo corto, desde que se activa un servicio.
- **Beneficios para cuentas nuevas**: un período inicial con créditos. Las cuentas creadas antes de julio de 2025 tuvieron en su lugar doce meses gratuitos en varios servicios.

## Varias cuentas

Con la ==facturación consolidada== de AWS Organizations, el consumo de todas las cuentas se suma. Eso permite alcanzar antes los tramos de descuento por volumen y compartir entre cuentas los descuentos de las reservas y los Savings Plans.

::: real
En el laboratorio nada cuesta, y por eso este módulo es casi todo lectura. El emulador responde a las API de presupuestos y de costos con datos inventados, lo justo para practicar los comandos.
:::
