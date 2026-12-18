---
titulo: La consola web
minutos: 8
---
Cada laboratorio del curso se puede hacer de dos formas: con comandos en la terminal, o con clics en la consola web. El selector **Con comandos / En la consola**, arriba de cada laboratorio, cambia las instrucciones de todos los pasos. Los recursos que se crean y la verificación son los mismos; elige la forma que te sirva, o haz un laboratorio de cada manera.

En modo consola se trabaja en **StackPort**, la consola web del laboratorio, y la barra superior del portal tiene un acceso directo. La consola de Floci queda como alternativa para mirar los recursos de Floci.

## StackPort

Con el laboratorio encendido, abre [http://localhost:8080](http://localhost:8080). Lo que vas a usar:

- **La lista de servicios**, a la izquierda: cada servicio tiene su página con sus recursos. Al hacer clic en uno ves su detalle; en S3 puedes subir archivos y activar el versionado, en DynamoDB crear ítems, en Lambda invocar una función.
- **El botón Create**, arriba a la derecha de la página de cada servicio: abre los formularios para crear recursos, como **Launch instance** en EC2, **Create role** en IAM o **Create function** en Lambda. En el mismo menú, bajo **Other actions**, están las acciones que modifican algo que ya existe, como agregar una regla o cambiar una capacidad. Algunos servicios tienen además sus propios botones en la página, como **Create bucket** en S3 o **Create queue** en SQS.
- **API Explorer**: un formulario para ejecutar cualquier operación de cualquier servicio. Lo usarás para consultas, como preguntar quién eres o buscar registros.
- **Settings**: las conexiones. Cada conexión guarda unas llaves de acceso; en el módulo de IAM crearás las de tus usuarios.
- **El selector de arriba a la derecha**: elige la conexión con la que trabajas. Cambiar de `floci` a `aws-emulator` cambia de emulador; cambiar a `admin` es como iniciar sesión con ese usuario. Los formularios de **Create** trabajan con la conexión elegida.

Los formularios eligen los recursos por su nombre: al crear una subred eliges la VPC de una lista, y al crear una función eliges su rol. Así no hace falta copiar identificadores de un paso a otro.

::: ojo
La versión de StackPort del laboratorio trae los formularios de **Create** que pide el curso; la original solo permite mirar la mayoría de los servicios. `lab.sh iniciar` la construye en tu equipo la primera vez, y eso tarda unos minutos.
:::

### Cómo se usa el API Explorer

Cuando un paso usa el API Explorer, el portal muestra un enlace que abre el formulario de esa operación y el JSON con los datos. En StackPort:

1. Entra a la pestaña **JSON** del formulario.
2. Pega el JSON del portal.
3. Presiona **Run**. La respuesta aparece abajo, con el código de estado y lo que devolvió el emulador.

La pestaña **AWS CLI** del mismo formulario muestra el comando equivalente: es una buena forma de aprender la sintaxis de la terminal.

## La consola de Floci

Floci trae su propia consola en [http://localhost:4566/_floci/ui](http://localhost:4566/_floci/ui), organizada por categorías como la de AWS. Muestra solo Floci y trabaja siempre como la cuenta raíz, sin inicio de sesión. Los laboratorios no la necesitan, pero sirve para mirar lo mismo desde otro ángulo.

::: real
Ninguna de las dos es la Consola de administración de AWS. Los nombres de los servicios y los conceptos son los mismos, pero las pantallas son distintas. Cuando un tema dependa de cómo se ve la consola real, la lección lo describirá.
:::

## Qué usar y dónde

| Quiero | Uso |
|---|---|
| Crear recursos con formularios | StackPort, botón **Create** de cada servicio |
| Consultar algo, o ejecutar una operación sin formulario | StackPort, API Explorer |
| Trabajar como otro usuario de IAM o en AWS Emulator | StackPort, con el selector de arriba a la derecha |
| Confirmar que algo existe | StackPort o la consola de Floci |
| Automatizar o repetir pasos | La terminal del laboratorio |
