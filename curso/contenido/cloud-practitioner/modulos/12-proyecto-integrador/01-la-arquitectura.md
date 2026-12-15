---
titulo: La arquitectura del proyecto
minutos: 8
---
Este módulo no agrega servicios nuevos. Junta los que ya conoces en un sistema pequeño y completo: la recepción de pedidos de una tienda.

## Qué hace

1. Alguien envía un pedido. El pedido entra como un mensaje a una cola.
2. Una función toma los mensajes de la cola y guarda cada pedido en una tabla.
3. Si un mensaje falla varias veces, pasa a una segunda cola para revisarlo después.
4. Si la cola de entrada se acumula, una alarma avisa.

## Las piezas

| Pieza | Servicio | Dónde lo viste |
|---|---|---|
| Cola de entrada y cola de fallidos | Amazon SQS | Módulo 8 |
| Función que procesa | AWS Lambda | Módulo 4 |
| Tabla de pedidos | Amazon DynamoDB | Módulo 6 |
| Rol de la función | IAM | Módulo 3 |
| Alarma y registros | Amazon CloudWatch | Módulo 9 |
| Aviso | Amazon SNS | Módulo 8 |

No hay ningún servidor que administrar. Todo es administrado y se paga por uso.

## Por qué está diseñado así

Cada decisión responde a un pilar del marco de buena arquitectura del módulo 1.

| Pilar | Decisión |
|---|---|
| Fiabilidad | La cola guarda los pedidos aunque la función falle. Los mensajes que no se pueden procesar van a una cola de fallidos en vez de perderse o bloquear a los demás |
| Seguridad | La función tiene un rol con lo mínimo: leer de su cola y escribir en su tabla |
| Eficiencia del rendimiento | Lambda y DynamoDB escalan solos con la cantidad de pedidos |
| Optimización de costos | Sin pedidos, no hay ejecución ni cobro de cómputo |
| Excelencia operativa | Los registros de la función y una alarma sobre la cola permiten saber qué pasa sin entrar a mirar |
| Sostenibilidad | No hay capacidad encendida sin uso |

::: examen
Este es el patrón que el examen llama arquitectura desacoplada o basada en eventos. Si una pregunta describe un sistema donde un componente lento hace fallar a otro, la respuesta suele ser poner una cola entre los dos.
:::

## El código

La función está en la carpeta de materiales. Son pocas líneas: recorre los mensajes que recibe, lee el pedido de cada uno y lo escribe en la tabla. El nombre de la tabla lo recibe por una variable de entorno, para no dejarlo escrito en el código.

En el laboratorio la vas a leer antes de desplegarla.
