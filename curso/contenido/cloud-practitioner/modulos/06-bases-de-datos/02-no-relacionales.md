---
titulo: Bases de datos no relacionales
minutos: 8
---
No todos los datos calzan en tablas con relaciones. AWS tiene una base de datos para cada forma de dato, y el examen pide reconocerlas por una palabra clave.

## Amazon DynamoDB

==Amazon DynamoDB== es una base de datos ==NoSQL de clave y valor==, completamente administrada y sin servidores.

- Responde en milisegundos de un dígito a cualquier escala.
- No hay instancias que elegir: se paga por lecturas, escrituras y almacenamiento.
- Los datos se replican en varias zonas de la región.
- Con ==tablas globales== se replican además entre regiones.

Cada ítem necesita solo su clave. El resto de los atributos puede variar de un ítem a otro, sin esquema fijo.

::: examen
«NoSQL», «clave y valor», «sin servidores» y «latencia de milisegundos a cualquier escala» son las señales de DynamoDB.
:::

## Una base de datos por necesidad

| Servicio | Tipo | Palabra clave |
|---|---|---|
| ==Amazon ElastiCache== | En memoria | Caché, sesiones, Redis, Memcached |
| ==Amazon MemoryDB== | En memoria y durable | Redis como base de datos principal |
| ==Amazon DocumentDB== | Documentos | Compatible con MongoDB |
| ==Amazon Neptune== | Grafos | Redes sociales, recomendaciones, detección de fraude |
| ==Amazon Keyspaces== | Columnas anchas | Compatible con Apache Cassandra |
| ==Amazon Timestream== | Series de tiempo | Sensores, métricas, IoT |

## Cómo elegir

| Necesito | Uso |
|---|---|
| SQL y transacciones | RDS o Aurora |
| Clave y valor a gran escala, sin administrar nada | DynamoDB |
| Acelerar una aplicación guardando resultados en memoria | ElastiCache |
| Analizar grandes volúmenes históricos | Redshift |
| Relaciones muy conectadas entre datos | Neptune |
| Documentos tipo JSON con compatibilidad MongoDB | DocumentDB |

::: real
En el laboratorio, la instancia de RDS es un contenedor con PostgreSQL de verdad: puedes conectarte desde tu equipo en `localhost`, puerto 7001, con cualquier cliente. DynamoDB es una implementación propia del emulador.
:::
