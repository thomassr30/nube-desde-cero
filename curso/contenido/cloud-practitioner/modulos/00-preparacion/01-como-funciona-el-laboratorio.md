---
titulo: Cómo funciona el laboratorio
minutos: 7
---
Este curso tiene dos mitades que avanzan juntas. En una lees y respondes preguntas, igual que al preparar cualquier certificación. En la otra ejecutas comandos contra un AWS que corre en tu propio equipo, sin cuenta, sin tarjeta y sin posibilidad de recibir una factura.

## Qué hay encendido

El laboratorio levanta dos emuladores. Un emulador es un programa que responde a las mismas llamadas que AWS, con los mismos nombres de servicios, operaciones y parámetros, pero guarda todo en tu equipo.

| Pieza | Para qué la usamos | Qué pasa al apagarla |
|---|---|---|
| Floci | Es tu cuenta de trabajo. Aquí haces casi todos los laboratorios. | Conserva usuarios y recursos |
| AWS Emulator | Es el emulador publicado por AWS. Sirve para contrastar respuestas. | Parte vacío cada vez |
| StackPort | Consola web para crear, ver y tocar los recursos de ambos. | No guarda recursos propios |
| Consola de Floci | Consola propia de Floci; sirve para mirar sus recursos. | No guarda recursos propios |

Los comandos que aprendas aquí son los mismos que usarás en AWS real. Lo único que cambia es la dirección a la que apuntan. Si prefieres los clics, cada laboratorio se puede hacer también en la consola web; la lección «La consola web» explica cómo.

::: real
En una cuenta real cada recurso encendido puede generar cobro. Aquí puedes crear y destruir sin miedo, pero acostúmbrate desde ya a borrar lo que no usas: ese hábito es el que cuida la factura.
:::

## Qué no se puede practicar en local

Hay partes de AWS que ningún emulador reproduce, y el curso las cubre con lecciones y preguntas:

- El inicio de sesión en la consola web de AWS, con contraseña y MFA.
- La facturación real: el panel de costos, las facturas y los planes de soporte.
- La infraestructura física: regiones, zonas y puntos de borde existen aquí solo como nombres.

## Cómo es el examen

El examen ==AWS Certified Cloud Practitioner== tiene el código CLF-C02. Son ==65 preguntas en 90 minutos==, de selección única o múltiple, y se aprueba con 700 puntos de 1000.

Las preguntas se reparten en cuatro dominios. El peso de cada uno indica cuánto estudio merece:

| Dominio | Peso |
|---|---|
| Conceptos de nube | 24 % |
| Seguridad y cumplimiento | 30 % |
| Tecnología y servicios de nube | 34 % |
| Facturación, precios y soporte | 12 % |

::: examen
El examen no pide escribir comandos ni configurar nada. Pregunta para qué sirve cada servicio, cuál conviene en una situación y quién es responsable de qué. Los laboratorios sirven para que esas respuestas las recuerdes por haberlas hecho.
:::

## Cómo avanzar

Cada módulo trae lecciones, un laboratorio y un cuestionario. El laboratorio tiene pasos con un botón para verificar: el portal le pregunta al emulador si el recurso existe y te muestra su respuesta. Cuando tengas varios módulos, el simulacro mezcla preguntas de todos con tiempo limitado.
