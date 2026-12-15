---
titulo: Bases de datos relacionales
minutos: 9
---
Una base de datos relacional guarda datos en tablas con columnas fijas y relaciones entre ellas, y se consulta con SQL. En AWS hay dos formas de tener una.

| Opción | Quién instala, parcha y respalda |
|---|---|
| Instalarla en una instancia de EC2 | El cliente |
| Usar un servicio administrado | AWS |

## Amazon RDS

==Amazon RDS== es el servicio de bases de datos relacionales administradas. Admite MySQL, PostgreSQL, MariaDB, Oracle, SQL Server y Db2.

AWS se encarga del hardware, el sistema operativo, los parches del motor y los respaldos automáticos. El cliente sigue a cargo de los datos, el esquema, quién accede y si se cifra.

Dos funciones que el examen separa con cuidado:

| Función | Para qué sirve | Cómo funciona |
|---|---|---|
| ==Multi-AZ== | ==Alta disponibilidad== | Mantiene una copia sincronizada en otra zona y cambia a ella si la principal falla |
| ==Réplicas de lectura== | ==Rendimiento== de lectura | Copias de solo lectura a las que se envían las consultas |

::: examen
Si la pregunta habla de sobrevivir a la caída de una zona, la respuesta es Multi-AZ. Si habla de aliviar una base de datos con muchas consultas de lectura, son réplicas de lectura.
:::

## Amazon Aurora

==Amazon Aurora== es un motor relacional creado por AWS, compatible con MySQL y PostgreSQL. Ofrece más rendimiento y disponibilidad que esos motores estándar, replica los datos en tres zonas y tiene una modalidad sin servidores que ajusta la capacidad sola.

## Migrar una base de datos

==AWS Database Migration Service==, o DMS, mueve bases de datos hacia AWS mientras la de origen sigue funcionando. Sirve entre motores iguales y entre motores distintos; para convertir el esquema en ese segundo caso se usa la AWS Schema Conversion Tool.

## Almacén de datos

==Amazon Redshift== es un almacén de datos: una base relacional pensada para análisis sobre volúmenes muy grandes, no para las transacciones del día a día.

::: examen
«Analítica», «almacén de datos» o «inteligencia de negocios sobre petabytes» apuntan a Redshift. «Base de datos transaccional administrada» apunta a RDS o Aurora.
:::
