---
titulo: El modelo de responsabilidad compartida
minutos: 9
---
En AWS la seguridad se reparte entre dos partes. Saber qué le toca a cada una es la idea más preguntada del dominio de seguridad, que pesa el 30 % del examen.

## La regla general

- AWS es responsable de la ==seguridad de la nube==: todo lo que hace funcionar los servicios.
- El cliente es responsable de la ==seguridad en la nube==: todo lo que pone y configura dentro de esos servicios.

| Le toca a AWS | Le toca al cliente |
|---|---|
| Centros de datos, edificios, energía y refrigeración | Sus datos y cómo los clasifica |
| Hardware: servidores, discos y redes físicas | Usuarios, permisos y credenciales de IAM |
| La capa de virtualización | Cifrado de sus datos, en reposo y en tránsito |
| La infraestructura global: regiones, zonas y puntos de borde | Configuración de red: grupos de seguridad y listas de control |
| El software de los servicios administrados | Sistema operativo y parches de sus instancias EC2 |

::: examen
Si la pregunta habla de algo físico, como destruir discos viejos o controlar quién entra al centro de datos, la respuesta es AWS. Si habla de datos del cliente, cuentas de usuario o configuración, la respuesta es el cliente.
:::

## La línea se mueve según el servicio

Mientras más administrado es el servicio, más hace AWS y menos el cliente.

| Servicio | Tipo | Quién aplica los parches del sistema operativo |
|---|---|---|
| Amazon EC2 | Infraestructura | El cliente |
| Amazon RDS | Administrado | AWS |
| AWS Lambda, Amazon S3, Amazon DynamoDB | Totalmente administrado | AWS |

En EC2 el cliente recibe un servidor virtual y responde por todo lo que hay dentro: sistema operativo, parches, cortafuegos y aplicaciones. En RDS, AWS mantiene el sistema operativo y el motor de base de datos; el cliente decide quién accede y si se cifra. En S3 o Lambda no hay servidor que mantener, pero los datos y los permisos siguen siendo del cliente.

::: examen
Los datos siempre son responsabilidad del cliente, sin importar el servicio. Ninguna respuesta correcta dice que AWS responde por los datos del cliente o por sus permisos de IAM.
:::

## Controles compartidos

Hay tareas que hacen las dos partes, cada una en su capa:

- **Parches.** AWS parcha la infraestructura; el cliente parcha el sistema operativo y las aplicaciones de sus instancias.
- **Configuración.** AWS configura sus equipos; el cliente configura sus sistemas operativos, bases de datos y aplicaciones.
- **Capacitación.** AWS capacita a su personal; el cliente capacita al suyo.

Los controles físicos y ambientales son al revés: el cliente los ==hereda== por completo de AWS, sin hacer nada.

## En el laboratorio

Todo lo que harás en el laboratorio de este módulo cae del lado del cliente: crear llaves de cifrado, cifrar un bucket, bloquear el acceso público, guardar un secreto y activar un registro de auditoría. AWS ofrece las herramientas, pero no las activa por ti.
