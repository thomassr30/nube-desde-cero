---
titulo: Observar con Amazon CloudWatch
minutos: 8
---
==Amazon CloudWatch== es el servicio de monitoreo de AWS. Reúne lo que los recursos y las aplicaciones informan sobre su funcionamiento, y permite reaccionar.

## Las cuatro piezas

| Pieza | Qué guarda o hace |
|---|---|
| ==Métricas== | Números en el tiempo: uso de CPU, peticiones, errores. Los servicios de AWS las publican solos |
| ==Alarmas== | Vigilan una métrica y cambian de estado cuando cruza un umbral. Pueden avisar por SNS o ejecutar una acción |
| ==Registros== | Las líneas de texto que escriben aplicaciones y servicios, organizadas en grupos |
| ==Paneles== | Gráficos de varias métricas en una sola pantalla |

Una alarma tiene tres estados: `OK`, `ALARM` e `INSUFFICIENT_DATA`, cuando todavía no hay datos suficientes para decidir.

## Qué se hace con una alarma

- Avisar a un equipo por correo o SMS, a través de un tema de SNS.
- Disparar una acción de Auto Scaling: agregar instancias cuando la CPU sube.
- Detener, reiniciar o recuperar una instancia de EC2.

::: examen
«Monitorear el rendimiento», «recibir un aviso cuando el uso de CPU supere el 80 %» y «centralizar los registros de la aplicación» son CloudWatch.
:::

## Repaso: tres servicios que se confunden

Ya los viste en el módulo 2. Conviene tenerlos lado a lado otra vez.

| Servicio | Responde | Ejemplo |
|---|---|---|
| CloudWatch | ¿Cómo se está comportando? | La CPU está al 95 % |
| ==AWS CloudTrail== | ¿Quién hizo qué? | La usuaria ana detuvo la instancia a las 14:02 |
| ==AWS Config== | ¿Cómo está configurado y cómo cambió? | El grupo de seguridad pasó a permitir el puerto 22 desde cualquier origen |

## Avisos de AWS sobre sus propios servicios

==AWS Health Dashboard== informa sobre el estado de los servicios de AWS. Tiene una vista general, pública, y una vista de tu cuenta, que muestra solo los eventos que afectan a tus recursos, como un mantenimiento programado.

La ==API de AWS Health== entrega esos mismos eventos a un programa, para automatizar la respuesta: por ejemplo, avisar al equipo o mover una carga cuando se anuncia un mantenimiento. Usarla exige un plan de soporte Business o superior; con los planes nuevos, Business Support+ o superior. El plan Developer no la incluye, y con el plan gratuito solo está la consola.

::: examen
«Saber si un problema de AWS está afectando a los recursos de mi cuenta» es AWS Health Dashboard, en su vista de la cuenta.
:::
