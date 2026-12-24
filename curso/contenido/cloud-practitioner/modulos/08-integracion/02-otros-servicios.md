---
titulo: Otros servicios que el examen nombra
minutos: 9
---
El dominio de tecnología incluye una tarea amplia: identificar servicios de varias categorías. No hay que saber usarlos, solo reconocer para qué sirve cada uno.

## Aplicaciones de negocio

| Servicio | Para qué |
|---|---|
| ==Amazon Connect== | Centro de contacto en la nube para atención de clientes |
| ==Amazon SES== | Envío de correo electrónico masivo y transaccional |

## Cómputo de usuario final

| Servicio | Para qué |
|---|---|
| ==Amazon WorkSpaces== | Escritorios virtuales completos para los empleados |
| ==Amazon AppStream 2.0== | Transmitir aplicaciones de escritorio a un navegador. Hoy se llama Amazon WorkSpaces Applications |
| ==Amazon WorkSpaces Secure Browser== | Un navegador administrado para que los empleados entren a sitios y aplicaciones web internas sin que los datos queden en su equipo |

::: examen
WorkSpaces entrega un escritorio completo. AppStream 2.0 entrega una aplicación de escritorio. WorkSpaces Secure Browser entrega solo un navegador seguro.
:::

## Aplicaciones web y móviles

| Servicio | Para qué |
|---|---|
| ==AWS Amplify== | Construir y alojar aplicaciones web y móviles con su servidor de fondo |
| ==AWS AppSync== | API de GraphQL administradas |

## Herramientas de desarrollo

| Servicio | Para qué |
|---|---|
| ==AWS CodeBuild== | Compilar código y ejecutar pruebas |
| ==AWS CodeDeploy== | Automatizar el despliegue en instancias, Lambda o contenedores |
| ==AWS CodePipeline== | Encadenar compilación, pruebas y despliegue en una canalización |
| ==AWS X-Ray== | Rastrear peticiones a través de una aplicación distribuida para encontrar cuellos de botella |
| ==AWS CloudShell== | Una terminal en el navegador, abierta desde la consola, con AWS CLI ya configurada con tus permisos |

## Internet de las cosas

==AWS IoT Core== conecta dispositivos, como sensores o medidores, con la nube de forma segura, recibe sus mensajes y los enruta hacia otros servicios. Si la pregunta habla de administrar o recibir datos de miles de dispositivos, es IoT Core.

## Analítica

| Servicio | Para qué |
|---|---|
| ==Amazon Athena== | Consultar con SQL los datos guardados en S3, sin servidores |
| ==Amazon Kinesis== | Recibir y procesar flujos de datos en tiempo real |
| ==AWS Glue== | Preparar y transformar datos; es el servicio de extracción, transformación y carga |
| ==Amazon Quick== | Paneles e informes de inteligencia de negocios. Antes se llamaba Amazon QuickSight; en el sitio de AWS verás también AWS Quick y, para los paneles, AWS Quick Sight |
| ==Amazon EMR== | Procesar grandes volúmenes con Spark y Hadoop |
| ==Amazon OpenSearch Service== | Búsqueda de texto completo y análisis de registros en tiempo casi real |

::: examen
«Consultar datos en S3 con SQL sin infraestructura» es Athena. «Datos en tiempo real» es Kinesis. «Paneles» es Quick, el antiguo QuickSight. «ETL» es Glue.
:::

## Inteligencia artificial

| Servicio | Para qué |
|---|---|
| ==Amazon SageMaker AI== | Construir, entrenar y desplegar modelos propios |
| ==Amazon Bedrock== | Usar modelos fundacionales de IA generativa mediante una API |
| ==Amazon Q== | Asistente de IA generativa: Amazon Q Developer para programar y Amazon Q Business para responder sobre la información de la empresa. Q Business ya no acepta clientes nuevos; AWS recomienda Amazon Quick |
| ==Amazon Rekognition== | Analizar imágenes y video |
| ==Amazon Polly== | Convertir texto en voz |
| ==Amazon Transcribe== | Convertir voz en texto |
| ==Amazon Translate== | Traducir texto |
| ==Amazon Comprehend== | Extraer significado y sentimiento de un texto |
| ==Amazon Lex== | Construir chatbots de voz y texto |
| ==Amazon Textract== | Extraer texto y datos de documentos escaneados |
| ==Amazon Kendra== | Búsqueda inteligente sobre documentos de la empresa |

::: examen
Polly y Transcribe son opuestos: Polly habla, Transcribe escribe. Rekognition mira imágenes; Textract lee documentos; Comprehend entiende texto.
:::

Tres pares se confunden a menudo:

| Si el enunciado dice | Es | No es |
|---|---|---|
| Entrenar un modelo propio con tus datos | SageMaker AI | Bedrock, que usa modelos ya entrenados |
| Usar un modelo de IA generativa existente desde una aplicación | Bedrock | SageMaker AI |
| Un asistente listo que responde preguntas sobre la empresa o ayuda a programar | Amazon Q | Bedrock, que es para construir tu propia aplicación |
| Buscar respuestas en documentos internos con lenguaje natural | Kendra | OpenSearch, que busca en registros y texto que tú indexas |
| Un chatbot que conversa | Lex | Connect, que es el centro de contacto completo |

::: real
En el laboratorio, Floci responde a Athena, Kinesis, Glue, EMR, OpenSearch, SageMaker, Bedrock, Rekognition, Translate, Comprehend, Transcribe y Textract. AWS Emulator agrega Polly, Lex y Kendra. Quick no está en ninguno. No hay laboratorio para ellos porque el examen solo pide reconocerlos.
:::
