---
titulo: Cifrado y protección de datos
minutos: 9
---
Cifrar es transformar datos para que solo quien tenga la llave pueda leerlos. El examen distingue dos momentos.

## En tránsito y en reposo

| Momento | Qué protege | Cómo se hace en AWS |
|---|---|---|
| ==En tránsito== | Datos que viajan por la red | TLS, el protocolo detrás de HTTPS. Los certificados los entrega AWS Certificate Manager |
| ==En reposo== | Datos guardados en disco | Cifrado del lado del servidor en S3, EBS, RDS y DynamoDB, con llaves de AWS KMS |

::: examen
Certificados SSL o TLS para un sitio web apuntan a AWS Certificate Manager, o ACM. Llaves de cifrado para datos guardados apuntan a AWS KMS.
:::

## AWS KMS

==AWS Key Management Service== crea y administra llaves de cifrado. Los demás servicios se integran con él: al guardar un objeto en S3 o crear un disco en EBS, puedes pedir que se cifre con una llave de KMS.

Hay dos clases de llaves que conviene distinguir:

- **Llaves administradas por AWS**: las crea y rota AWS para un servicio. No cuestan y no se configuran.
- **Llaves administradas por el cliente**: las creas tú, decides quién puede usarlas y cuándo rotan. Dan control y trazabilidad.

==AWS CloudHSM== es la alternativa cuando una norma exige hardware dedicado: un módulo de seguridad físico de uso exclusivo, donde solo el cliente controla las llaves.

## S3 por defecto

Amazon S3 cifra todos los objetos nuevos en reposo de forma automática. Además, los buckets nuevos nacen con el ==bloqueo de acceso público== activado: nadie fuera de la cuenta puede leerlos a menos que alguien lo desactive a propósito.

::: real
La mayoría de las filtraciones de datos en S3 no vienen de una falla de AWS, sino de un bucket que el cliente dejó público. Es el ejemplo clásico de responsabilidad del cliente.
:::

## Secretos

Las contraseñas de bases de datos y las llaves de API no van en el código. Dos servicios las guardan:

| Servicio | Para qué | Diferencia clave |
|---|---|---|
| AWS Secrets Manager | Secretos que deben rotar | Rota credenciales automáticamente |
| Parameter Store, de AWS Systems Manager | Configuración y secretos simples | No rota por sí solo |

## Encontrar datos sensibles

==Amazon Macie== revisa buckets de S3 con aprendizaje automático y avisa cuando encuentra datos personales, como números de documentos o de tarjetas.

::: examen
Descubrir datos personales en S3 es Macie. Rotar automáticamente la contraseña de una base de datos es Secrets Manager.
:::
