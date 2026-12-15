---
titulo: La economía de la nube
minutos: 8
---
Buena parte del dominio 1 trata de dinero: por qué la nube cambia la forma de gastar en tecnología.

## Gasto de capital y gasto operativo

En un centro de datos propio primero se compra y después se usa. Esa compra inicial es ==gasto de capital==, o CapEx: servidores, edificios, licencias perpetuas. En la nube se paga a medida que se usa, y eso es ==gasto operativo==, u OpEx.

| | Centro de datos propio | Nube |
|---|---|---|
| Tipo de gasto | Fijo, por adelantado | Variable, mes a mes |
| Capacidad | Se compra para el máximo esperado | Se ajusta a la demanda |
| Riesgo | Comprar de más o quedarse corto | Pagar por recursos que nadie apaga |

## Costo total de propiedad

El ==costo total de propiedad==, o TCO, compara lo que cuesta de verdad tener un sistema en cada opción. Del lado local no solo cuentan los servidores: también el espacio, la energía, la refrigeración, el personal que los opera, el soporte y la renovación cada ciertos años.

::: examen
Cuando una pregunta habla de comparar el costo de mantener la infraestructura propia con el de AWS, la palabra que busca es TCO.
:::

## De dónde vienen los ahorros

- **Economías de escala.** AWS opera a un tamaño que ninguna empresa alcanza sola, y eso baja el precio unitario.
- **Dimensionar bien.** En inglés, *rightsizing*: elegir el tipo y tamaño de recurso que la carga necesita, ni más ni menos.
- **Elasticidad.** Apagar o reducir cuando baja la demanda.
- **Servicios administrados.** Al usar Amazon RDS en vez de instalar la base de datos en un servidor, AWS se hace cargo de parches, respaldos y reemplazo de hardware, y tu equipo dedica ese tiempo a otra cosa.
- **Automatización.** Crear infraestructura con plantillas, como las de AWS CloudFormation, reduce el trabajo manual y los errores.

## Licencias

Hay dos formas de usar software licenciado en AWS:

- **Licencia incluida**: el precio del servicio ya trae la licencia y se paga por uso.
- **Traer tu propia licencia**, o BYOL: usas en AWS licencias que ya compraste, si el proveedor lo permite.

::: real
El laboratorio no cobra, así que nada de esto se puede medir aquí. El módulo 11 vuelve sobre los precios, la calculadora y las herramientas de costos.
:::
