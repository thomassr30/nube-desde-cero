---
titulo: La consola web
minutos: 8
---
Cada laboratorio del curso se puede hacer de dos formas: con comandos en la terminal, o con clics en la consola web. El selector **Con comandos / En la consola**, arriba de cada laboratorio, cambia las instrucciones de todos los pasos. Los recursos que se crean y la verificación son los mismos; elige la forma que te sirva, o haz un laboratorio de cada manera.

En modo consola se usan dos consolas, cada una para lo que hace mejor, y la barra superior del portal tiene un acceso a cada una. La regla corta: **los recursos se crean en la consola de Floci**. StackPort sirve para mirarlos, para el API Explorer y para cambiar de usuario o de emulador. Si en StackPort un servicio no muestra botones para crear, no es un error: búscalo en la consola de Floci.

## La consola de Floci

Con el laboratorio encendido, abre [http://localhost:4566/_floci/ui](http://localhost:4566/_floci/ui). La primera vez demora un poco, porque descarga su imagen; después se abre en el puerto 4500.

Organiza los servicios por categoría, igual que la consola de AWS: cómputo, almacenamiento, bases de datos, redes, integración, seguridad. Cada servicio tiene su botón para crear recursos: **Launch instance**, **Create bucket**, **Create table**, **Create queue**, y así. En modo consola, es donde se crea la mayoría de los recursos.

::: ojo
La consola de Floci trabaja siempre como la cuenta raíz del laboratorio y no tiene inicio de sesión. En AWS real entrarías a la consola con tu propio usuario de IAM.
:::

## StackPort

Abre [http://localhost:8080](http://localhost:8080). Lo que vas a usar:

- **Resources**: el detalle por servicio. En S3 puedes subir archivos, activar el versionado y poner etiquetas; en DynamoDB, crear y ver ítems; en Lambda, invocar una función.
- **API Explorer**: un formulario para ejecutar cualquier operación de cualquier servicio, incluso las que no tienen pantalla en ninguna consola. Lo usarás en los pasos que la consola de Floci no cubre.
- **Settings**: las conexiones. Cada conexión guarda unas llaves de acceso; en el módulo de IAM crearás las de tus usuarios.
- **El selector de arriba a la derecha**: elige la conexión con la que trabajas. Cambiar de `floci` a `aws-emulator` cambia de emulador; cambiar a `admin` es como iniciar sesión con ese usuario.

### Cómo se usa el API Explorer

Cuando un paso usa el API Explorer, el portal muestra un enlace que abre el formulario de esa operación y el JSON con los datos. En StackPort:

1. Entra a la pestaña **JSON** del formulario.
2. Pega el JSON del portal. Si tiene textos como `<ID de tu VPC>`, reemplázalos por el valor que te dio un paso anterior.
3. Presiona **Run**. La respuesta aparece abajo, con el código de estado y lo que devolvió el emulador.

La pestaña **AWS CLI** del mismo formulario muestra el comando equivalente: es una buena forma de aprender la sintaxis de la terminal.

::: real
Ninguna de las dos es la Consola de administración de AWS. Los nombres de los servicios y los conceptos son los mismos, pero las pantallas son distintas. Cuando un tema dependa de cómo se ve la consola real, la lección lo describirá.
:::

## Qué usar y dónde

| Quiero | Uso |
|---|---|
| Crear recursos con formularios | La consola de Floci |
| Ejecutar una operación que no tiene pantalla | StackPort, API Explorer |
| Trabajar como otro usuario de IAM o en AWS Emulator | StackPort, con el selector de arriba a la derecha |
| Confirmar que algo existe | Cualquiera de las dos |
| Automatizar o repetir pasos | La terminal del laboratorio |
