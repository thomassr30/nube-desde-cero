---
titulo: Sin servidores y contenedores
minutos: 9
---
No todo cómputo necesita un servidor que administrar. Estos servicios trasladan más trabajo a AWS.

## AWS Lambda

==AWS Lambda== ejecuta código en respuesta a eventos, sin servidores que aprovisionar. Subes una función, y AWS la ejecuta cuando ocurre algo: llega una petición, se sube un archivo, aparece un mensaje en una cola.

- Se paga por ==cantidad de invocaciones y tiempo de ejecución==. Si nadie la llama, no cuesta.
- Escala sola, de cero a miles de ejecuciones simultáneas.
- Cada ejecución dura como máximo 15 minutos.

::: examen
«Ejecutar código sin administrar servidores» y «pagar solo cuando el código se ejecuta» son las dos frases que apuntan a Lambda. Un proceso que corre durante horas no es para Lambda.
:::

## Contenedores

Un contenedor empaqueta una aplicación con todo lo que necesita para ejecutarse igual en cualquier parte.

| Servicio | Papel |
|---|---|
| ==Amazon ECS== | Orquestador de contenedores propio de AWS |
| ==Amazon EKS== | Kubernetes administrado |
| ==AWS Fargate== | Motor sin servidores para ECS y EKS: ejecuta contenedores sin administrar instancias |
| ==Amazon ECR== | Registro donde se guardan las imágenes de contenedores |

ECS y EKS deciden qué contenedores corren y dónde. Los contenedores pueden correr sobre instancias EC2 que administras tú, o sobre Fargate, donde no hay instancias que mantener.

::: examen
«Contenedores sin administrar servidores» es Fargate. «Kubernetes» es EKS. «Guardar imágenes de contenedores» es ECR.
:::

## Plataformas que resuelven más

| Servicio | Para quién |
|---|---|
| ==AWS Elastic Beanstalk== | Quien quiere subir su aplicación web y que AWS arme servidores, balanceador y escalado |
| ==Amazon Lightsail== | Quien necesita un servidor simple a precio fijo mensual, como un sitio pequeño |
| ==AWS Batch== | Trabajos por lotes de gran volumen |
| ==AWS Outposts== | Quien necesita ejecutar servicios de AWS en su propio centro de datos |

## Cómo elegir

| Necesito | Uso |
|---|---|
| Control total del sistema operativo | EC2 |
| Ejecutar código por eventos, de corta duración | Lambda |
| Contenedores sin mantener servidores | ECS o EKS con Fargate |
| Subir una aplicación web y no pensar en infraestructura | Elastic Beanstalk |
| Un servidor simple y barato | Lightsail |

En el modelo de responsabilidad compartida, cada escalón hacia abajo de esta tabla le quita trabajo al cliente: en EC2 parchas el sistema operativo; en Lambda y Fargate no hay sistema operativo que parchar.
