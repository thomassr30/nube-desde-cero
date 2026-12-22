# Formato del contenido de los cursos

## Cursos

`portal.yaml` tiene el nombre del proyecto y la lista de cursos, en el orden en que
aparecen. Cada curso es una carpeta junto a `portal.yaml`, con el mismo nombre que su id:

    portal.yaml
    cloud-practitioner/
      curso.yaml
      modulos/
        00-preparacion/
        01-conceptos-de-nube/
        ...

Con un solo curso, el portal abre directamente ese curso. Con dos o más, la página de
inicio muestra la lista para elegir. Cada curso guarda su propio avance y tiene su
propio simulacro, armado solo con sus preguntas.

### Agregar un curso

1. Crea la carpeta con un id en minúsculas, números y guiones, por ejemplo `otro-curso/`.
2. Escribe su `curso.yaml` con el formato de abajo y crea `modulos/`.
3. Agrega el id al final de la lista `cursos` de `portal.yaml`.
4. Revisa el contenido con `docker compose exec curso python3 /app/servidor/validar.py`.

Una vez publicado un curso, no cambies su id ni los de sus módulos y unidades: forman
las direcciones del portal y las claves del avance guardado.

Los archivos que usan los laboratorios van en `curso/materiales/`, que comparten todos
los cursos y aparece en la consola como `/materiales`.

## Curso: `curso.yaml`

    titulo: Nombre del curso
    resumen: Una frase que aparece bajo el título.
    examen:
      nombre: Nombre de la certificación
      codigo: CÓDIGO
      preguntas: 65            # largo del examen real; el simulacro usa este largo
      minutos: 90
      aprobacion: 700 de 1000  # texto que se muestra
      aprobacion_puntaje: 700  # puntaje para aprobar en la escala de 100 a 1000
      no_puntuadas: 15         # preguntas que no cuentan; 0 si el examen no las tiene
    dominios:                  # los del examen; el simulacro reparte según el peso
      - id: 1
        nombre: Nombre del dominio
        peso: 24
    modulos:
      - id: 00-preparacion
        numero: 0
        titulo: Título del módulo
        dominio: 0             # 0 = fuera del examen; sus preguntas no entran al simulacro
        resumen: Texto del temario.

Los módulos aparecen en el orden de `modulos`. Un módulo queda disponible en el portal
cuando existe la carpeta `modulos/<id>` con al menos una unidad. Las unidades se
muestran en orden alfabético de archivo, por eso llevan un número al inicio.

## Lección: archivo `.md`

    ---
    titulo: Título de la lección
    minutos: 8
    ---
    Texto en Markdown. Admite tablas y bloques de código.

    Un término clave se resalta así: ==término==.

    ::: examen
    Nota al margen con el título «En el examen».
    :::

Los tipos de nota son `examen`, `real` (En AWS real) y `ojo`.

## Laboratorio: archivo `.yaml` con `tipo: laboratorio`

    tipo: laboratorio
    titulo: "Laboratorio: nombre"
    minutos: 15
    introduccion: |
      Texto en Markdown.
    introduccion_consola: |        # opcional: reemplaza a introduccion en modo consola
      Texto en Markdown.
    pasos:
      - id: bucket                 # único dentro del laboratorio
        titulo: Crea un bucket
        texto: |
          Instrucciones con comandos, en Markdown.
        consola: |                 # opcional: el mismo paso hecho en la consola web
          Instrucciones en StackPort, en Markdown.
        verificar:                 # opcional; sin esto el paso se marca a mano
          objetivo: floci          # floci (por defecto) u oficial
          perfil: ana              # opcional: ejecuta como ese perfil de AWS CLI
          servicio: s3             # nombre del cliente de boto3
          operacion: list_buckets  # método de boto3
          parametros: {}           # argumentos de la operación
          esperar: "contains(Buckets[].Name, 'mi-bucket')"   # JMESPath que debe cumplirse
          esperar_error: AccessDenied   # alternativa: el paso pasa si AWS rechaza con ese código
          mostrar: "Buckets[0].Name"    # opcional: dato que se muestra al verificar
        si_pasa: Mensaje cuando se cumple.
        si_falla: Mensaje cuando no se cumple.
    cierre: |
      Texto que aparece al completar todos los pasos.
    cierre_consola: |              # opcional: reemplaza a cierre en modo consola
      Texto en Markdown.

`verificar` también puede ser una lista de comprobaciones; deben cumplirse todas. Una
comprobación puede pasar un dato a las siguientes del mismo paso:

    verificar:
      - servicio: sqs
        operacion: get_queue_url
        parametros: {QueueName: mi-cola}
        guardar: {cola: QueueUrl}        # JMESPath sobre la respuesta
      - servicio: sqs
        operacion: get_queue_attributes
        parametros: {QueueUrl: "{cola}", AttributeNames: [All]}

### Modo consola

Si algún paso tiene `consola`, el laboratorio muestra el selector **Con comandos / En la
consola**. En modo consola, cada paso muestra su `consola`; un paso sin `consola` muestra
sus comandos con un aviso de que se hace en la terminal. La verificación es la misma en
los dos modos, así que `si_pasa` y `si_falla` deben servir para ambos. Si el `cierre`
menciona comandos o archivos de la terminal, escribe también un `cierre_consola`.

Para un paso que se hace en el API Explorer de StackPort, escribe un bloque `explorador`
con el servicio, la operación y el JSON que se pega en su pestaña JSON:

    ```explorador ec2 CreateVpc
    {
      "CidrBlock": "10.0.0.0/16"
    }
    ```

El portal lo muestra con un enlace que abre ese formulario en StackPort. Un valor que el
alumno debe reemplazar se escribe entre `<` y `>`, por ejemplo `"<ID de tu VPC>"`. El
validador revisa que el JSON sea válido y que la operación y sus parámetros existan.

En la verificación, `perfil` acepta un perfil de AWS CLI o, si no existe, una conexión
de StackPort con el mismo nombre y llaves propias. Así un paso como `ana` se verifica
igual en los dos modos.

## Cuestionario: archivo `.yaml` con `tipo: cuestionario`

    tipo: cuestionario
    titulo: Cuestionario del módulo
    preguntas:
      - id: m05-q01                # único en todo el curso
        dominio: 3                 # opcional; por defecto, el del módulo. 0 la deja fuera del simulacro
        enunciado: Texto de la pregunta
        opciones: [Primera, Segunda, Tercera, Cuarta]
        correctas: [1]             # posiciones desde 0; con más de una, la pregunta es de selección múltiple
        explicacion: Por qué esa es la respuesta.

El simulacro toma sus preguntas de todos los cuestionarios, repartidas según el peso
de cada dominio.

## Revisar el contenido

Con el laboratorio encendido, este comando revisa el formato de todos los archivos,
que los identificadores no se repitan y que las respuestas correctas existan:

    docker compose exec curso python3 /app/servidor/validar.py

Si un texto lleva dos puntos seguidos de un espacio, debe ir entre comillas dobles.

## Orden de las opciones

El portal cambia el orden de las opciones en cada intento, en los cuestionarios y en el
simulacro. Por eso las explicaciones no deben nombrar la letra de una opción ("la A es
correcta"), y conviene evitar opciones del tipo "todas las anteriores".
