---
titulo: El marco de buena arquitectura
minutos: 8
---
El ==AWS Well-Architected Framework==, o marco de buena arquitectura, es una guía para evaluar y mejorar sistemas en la nube. Se organiza en seis pilares.

## Los seis pilares

| Pilar | La pregunta que responde |
|---|---|
| Excelencia operativa | ¿Cómo operas, observas y mejoras el sistema día a día? |
| Seguridad | ¿Cómo proteges datos, sistemas y accesos? |
| Fiabilidad | ¿Cómo se recupera de fallas y sigue cumpliendo su función? |
| Eficiencia del rendimiento | ¿Usas los recursos adecuados para la carga y los ajustas cuando cambia? |
| Optimización de costos | ¿Evitas gastos innecesarios? |
| Sostenibilidad | ¿Reduces el impacto ambiental de lo que ejecutas? |

::: examen
El examen describe una práctica y pide el pilar. Automatizar cambios y aprender de los incidentes es excelencia operativa. Recuperarse solo ante una falla es fiabilidad. Elegir el tipo de instancia correcto es eficiencia del rendimiento. Apagar lo que no se usa es optimización de costos.
:::

## Principios de diseño que se repiten

Además de los pilares, hay ideas de diseño que aparecen en muchas preguntas:

- **Diseñar para las fallas.** Dar por hecho que cualquier componente puede caerse y evitar los puntos únicos de falla.
- **Desacoplar los componentes.** Que las partes se comuniquen por colas o eventos, para que la caída de una no arrastre a las demás.
- **Implementar elasticidad.** Crecer y reducirse automáticamente con la demanda.
- **Automatizar.** Lo que se hace a mano se hace distinto cada vez; lo que está en código se repite igual.
- **Tratar los servidores como desechables.** Si uno falla, se reemplaza por otro idéntico en vez de repararlo.

## La herramienta

La ==AWS Well-Architected Tool== es un servicio gratuito de la consola que hace preguntas sobre una carga de trabajo, pilar por pilar, y entrega una lista de riesgos con recomendaciones.

::: real
En el laboratorio, AWS Emulator responde a la API de la Well-Architected Tool y Floci no. Para el examen basta con saber qué es y para qué sirve.
:::
