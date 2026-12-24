---
titulo: Planes de soporte y dónde pedir ayuda
minutos: 13
---
Toda cuenta tiene el plan Basic, sin costo: acceso a la documentación, a los foros, al Health Dashboard, a un grupo reducido de revisiones de Trusted Advisor y a soporte para temas de cuenta y facturación. El soporte técnico es de pago.

## Los cuatro planes de soporte

| Plan | Para quién | Lo que lo distingue | Precio desde |
|---|---|---|---|
| ==Basic== | Todas las cuentas | Sin soporte técnico | Sin costo |
| ==AWS Business Support+== | Cargas en producción; es el mínimo que AWS recomienda para ellas | Soporte técnico 24 horas por teléfono, web y chat; todas las revisiones de Trusted Advisor; API de soporte y API de AWS Health; respuesta en menos de 30 minutos ante una caída crítica | 29 dólares al mes por cuenta |
| ==AWS Enterprise Support== | Cargas críticas para el negocio | Lo anterior, más un ==gerente técnico de cuenta== designado, o TAM; respuesta en menos de 15 minutos ante una caída crítica | 5.000 dólares al mes |
| ==AWS Unified Operations== | Cargas de misión crítica | Lo anterior, más ingenieros especialistas; respuesta en 5 minutos ante una caída crítica | 50.000 dólares al mes |

El precio de los planes de pago es ese mínimo o un porcentaje del gasto mensual en AWS, el que sea mayor.

::: examen
Tres pistas resuelven la mayoría de las preguntas. «El plan más económico con soporte técnico 24 horas» o «con todas las revisiones de Trusted Advisor» es Business Support+. «El más económico con un gerente técnico de cuenta designado» es Enterprise Support. «Respuesta en 5 minutos» es Unified Operations.
:::

::: ojo
En libros y simulacros anteriores verás los planes Developer, Business y Enterprise On-Ramp. AWS los retira el 1 de enero de 2027, y la guía del examen ya no los nombra. Si un material los usa, es anterior al cambio.
:::

## AWS Support Center

==AWS Support Center== es la sección de la consola donde se crean los casos de soporte y se sigue su avance. Hay tres tipos de caso:

- **Cuenta y facturación**: disponible en todos los planes.
- **Aumento de cuotas de servicio**: disponible en todos los planes.
- **Soporte técnico**: solo en los planes de pago. Al crearlo se elige la gravedad, y de ella depende el tiempo de respuesta.

## La red de socios

La ==red de socios de AWS==, o APN, reúne a las empresas que venden productos o servicios sobre AWS. La guía del examen nombra dos tipos:

| Tipo de socio | Qué aporta |
|---|---|
| ==Proveedor de software independiente==, o ISV | Vende su propio software, que funciona sobre AWS |
| ==Integrador de sistemas== | Diseña, migra y opera soluciones en AWS para sus clientes |

Ser socio también tiene beneficios: capacitación y certificación para socios, eventos exclusivos y descuentos por volumen.

## AWS Marketplace

==AWS Marketplace== es un catálogo de software, datos y servicios de terceros que se despliegan en AWS y se pagan en la misma factura. Además de comprar, ayuda a controlar lo comprado:

| Necesidad | Qué ofrece |
|---|---|
| Gestión de costos | Un solo cobro en la factura de AWS, etiquetas de asignación de costos y un panel con las compras de toda la organización y sus próximas renovaciones |
| Gobernanza | ==Private Marketplace==: un catálogo propio que limita qué productos pueden comprar los usuarios |
| Derechos de uso | Las licencias se crean al suscribirse; se puede ver su uso y compartirlas con otras cuentas de la organización |

## Otros lugares donde buscar ayuda

| Recurso | Qué es |
|---|---|
| Documentación y documentos técnicos | La referencia oficial de cada servicio |
| ==Centro de conocimientos== | Respuestas a las preguntas más frecuentes |
| ==AWS re:Post== | Preguntas y respuestas de la comunidad, con participación de AWS |
| ==AWS Prescriptive Guidance== | Estrategias y patrones probados para migrar y modernizar |
| ==Servicios profesionales de AWS== | Consultores de AWS que acompañan proyectos de adopción |
| Arquitectos de soluciones | Especialistas de AWS que orientan el diseño |
| ==Equipo de confianza y seguridad== | Donde se reporta el abuso de recursos de AWS, como correo no deseado o ataques desde direcciones de AWS |
| AWS Managed Services | AWS opera la infraestructura del cliente: monitoreo, parches, respaldos e incidentes. Fuera de la guía del examen |
| AWS Activate | Programa para empresas emergentes, con créditos de uso, capacitación y soporte técnico. Fuera de la guía del examen |

::: examen
«Reportar que una instancia de AWS está atacando mi servidor» es el equipo de confianza y seguridad. «Comprar software de terceros listo para usar en AWS» es Marketplace. «Encontrar una empresa que ayude con la migración» es la red de socios.
:::
