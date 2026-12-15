---
titulo: Qué es la computación en la nube
minutos: 10
---
La computación en la nube es la ==entrega bajo demanda de recursos de TI a través de internet, con pago por uso==. En vez de comprar servidores, instalarlos y mantenerlos, pides capacidad cuando la necesitas y la devuelves cuando ya no.

Esa definición tiene tres ideas que el examen separa una y otra vez: bajo demanda, por internet y pago por uso.

## Las seis ventajas

AWS resume los beneficios de la nube en seis ventajas. Conviene reconocerlas aunque vengan redactadas de otra forma.

1. **Cambiar gasto fijo por gasto variable.** No inviertes en centros de datos antes de saber cuánto vas a usar; pagas solo lo que consumes.
2. **Aprovechar economías de escala.** AWS compra para millones de clientes y traspasa parte de ese ahorro en precios más bajos.
3. **Dejar de adivinar la capacidad.** No compras de más por si acaso ni te quedas corto: ajustas según la demanda real.
4. **Ganar velocidad y agilidad.** Un recurso nuevo está disponible en minutos, no en semanas.
5. **Dejar de gastar en operar centros de datos.** El esfuerzo se va al producto, no a racks, energía y refrigeración.
6. **Llegar a todo el mundo en minutos.** Puedes desplegar en varias regiones con unos pocos pasos.

::: examen
Las preguntas describen una situación y piden la ventaja que aplica. «La empresa no sabe cuánta demanda tendrá el lanzamiento» apunta a dejar de adivinar la capacidad. «Quiere evitar una gran inversión inicial» apunta a cambiar gasto fijo por variable.
:::

## Palabras que parecen sinónimos y no lo son

| Término | Qué significa |
|---|---|
| Elasticidad | Aumentar y reducir recursos automáticamente según la demanda |
| Escalabilidad | Capacidad de crecer para atender más carga |
| Alta disponibilidad | Seguir funcionando aunque falle un componente |
| Tolerancia a fallos | Seguir funcionando sin degradación cuando algo falla |
| Agilidad | Probar y cambiar rápido porque los recursos se obtienen en minutos |

La ==elasticidad== incluye reducir: un sistema que solo crece es escalable, pero no elástico.

## Modelos de despliegue

- **Nube**: todo corre en la nube, ya sea creado ahí o migrado.
- **Híbrido**: una parte corre en la nube y otra en instalaciones propias, conectadas entre sí.
- **Local**, también llamado *on-premises* o nube privada: todo corre en el centro de datos de la organización.

::: examen
Si el enunciado dice que una empresa debe mantener algunos sistemas en su propio centro de datos por regulación y usar AWS para lo demás, la respuesta es el modelo híbrido.
:::

## Modelos de servicio

Los tres modelos se diferencian en cuánto administras tú.

| Modelo | Tú administras | Ejemplo en AWS |
|---|---|---|
| IaaS, infraestructura como servicio | Sistema operativo, aplicaciones y datos | Amazon EC2 |
| PaaS, plataforma como servicio | Solo tu aplicación y tus datos | AWS Elastic Beanstalk |
| SaaS, software como servicio | Solo el uso del producto | Amazon Connect, un correo web |

Mientras más arriba en la tabla, más control y más trabajo. Mientras más abajo, menos control y menos trabajo.
