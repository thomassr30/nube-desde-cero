---
titulo: Colas, notificaciones y eventos
minutos: 9
---
En el módulo 1 apareció un principio de diseño: ==desacoplar== los componentes, para que la falla de uno no arrastre a los demás. Los servicios de este módulo son la forma de hacerlo.

## Amazon SQS

==Amazon SQS== es un servicio de ==colas de mensajes==. Un componente deja mensajes en la cola y otro los retira cuando puede procesarlos.

- Si el consumidor se cae, los mensajes esperan en la cola y no se pierden.
- Si llegan más mensajes de los que se pueden procesar, la cola absorbe el exceso.
- Cada mensaje lo procesa un solo consumidor.

Hay dos tipos de cola: ==estándar==, con capacidad casi ilimitada y orden aproximado, y ==FIFO==, que garantiza el orden y que cada mensaje se procese una sola vez.

## Amazon SNS

==Amazon SNS== es un servicio de ==publicación y suscripción==. Un mensaje publicado en un tema llega de inmediato a todos sus suscriptores: colas de SQS, funciones Lambda, correos, SMS o direcciones HTTP.

| | SQS | SNS |
|---|---|---|
| Modelo | Cola: el consumidor va a buscar el mensaje | Tema: el mensaje se empuja a los suscriptores |
| Destinatarios | Uno por mensaje | Muchos a la vez |
| Si nadie escucha | El mensaje espera | El mensaje se pierde |

Se usan juntos con frecuencia: un tema de SNS con varias colas de SQS suscritas reparte el mismo mensaje a varios sistemas, y cada uno lo procesa a su ritmo.

::: examen
«Desacoplar componentes» y «cola de mensajes» son SQS. «Enviar notificaciones a varios suscriptores» o «por correo y SMS» son SNS.
:::

## Amazon EventBridge

==Amazon EventBridge== es un bus de eventos. Recibe eventos de servicios de AWS, de aplicaciones propias o de productos de terceros, y los dirige a destinos según reglas. También ejecuta tareas programadas, como un cron.

Un ejemplo: «cuando una instancia de EC2 cambie a estado detenido, invoca esta función Lambda».

## AWS Step Functions

==AWS Step Functions== coordina varios pasos en un ==flujo de trabajo== visual: ejecuta uno tras otro, decide caminos, reintenta ante errores y espera cuando hace falta. Cada paso suele ser una función Lambda u otra llamada a un servicio.

::: examen
«Reaccionar a eventos» o «ejecutar algo según un horario» es EventBridge. «Orquestar varios pasos con reintentos y decisiones» es Step Functions.
:::

## Cómo elegir

| Necesito | Uso |
|---|---|
| Que un trabajo espere hasta que alguien pueda procesarlo | SQS |
| Avisar lo mismo a varios destinatarios | SNS |
| Reaccionar a algo que ocurrió, o programar una tarea | EventBridge |
| Coordinar un proceso de varios pasos | Step Functions |
