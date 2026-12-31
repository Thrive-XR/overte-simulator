# Conexión remota a Overte desde un computador de bajos recursos

**Paulo Coronado-Sánchez**

30 de diciembre de 2026

## Resumen

Este documento describe cómo ver y manejar el cliente de Overte desde un computador de bajos recursos. El cliente se ejecuta en una máquina virtual con GPU alquilada por horas en Vast.ai y su imagen llega al equipo local mediante Sunshine y Moonlight, a través de una red privada de Tailscale. El dominio virtual permanece en un servidor de Contabo. El procedimiento se probó el 30 de diciembre de 2026 y permitió conectarse al dominio y crear objetos en él.

*Palabras clave:* Overte, transmisión remota, GPU en la nube, mundos virtuales

## Introducción

Overte dibuja escenas tridimensionales y exige una tarjeta compatible con OpenGL 4.1 o superior, además de 8 GB de memoria como mínimo (Overte, s. f.-a). El equipo local de la prueba, un HP t630 con procesador AMD GX-420GI, 6,7 GB de memoria útil y gráfica integrada, quedaba por debajo de esa exigencia. Recibir video es una tarea mucho más liviana. Por eso se separaron las funciones entre tres máquinas.

## Arquitectura de la solución

Cada máquina cumple una función distinta, como muestra la Figura 1. El equipo local solo reproduce video y envía el teclado y el ratón. La máquina alquilada dibuja el aula. El servidor de Contabo guarda el dominio y su contenido, de modo que la máquina alquilada se puede borrar sin perder el trabajo.

**Figura 1**

*Diagrama UML de despliegue de la conexión remota*

```plantuml
@startuml
node "Equipo local (HP t630)" <<device>> as local {
  artifact "Moonlight" as moon
  artifact "Navegador web" as web
  artifact "Tailscale" as ts1
}
node "VM en Vast.ai (RTX A4000)" <<device>> as vm {
  artifact "Sunshine" as sun
  artifact "Overte Interface" as overte
  artifact "Tailscale" as ts2
}
node "Servidor en Contabo" <<device>> as contabo {
  artifact "domain-server" as domain
}
ts1 -- ts2 : <<Tailscale>>
overte -- domain : <<UDP>>
web -- domain : <<SSH>> túnel al panel 40100
@enduml
```

*Nota.* Elaboración propia.

## Requisitos

**Tabla 1**

*Recursos necesarios para la conexión*

| Componente | Requisito |
| --- | --- |
| Equipo local | Ubuntu (se usó 22.04), Flatpak y conexión estable |
| Máquina alquilada | Plantilla Ubuntu Desktop (VM) con GPU NVIDIA (se usó una RTX A4000 de 16 GB) |
| Dominio | Servidor de Overte activo en Contabo, con acceso por SSH |
| Cuentas | Vast.ai con saldo y Tailscale |

## Procedimiento de conexión

La Figura 2 presenta el orden de las interacciones. Las subsecciones siguientes explican cada una.

**Figura 2**

*Diagrama UML de secuencia de una sesión remota*

```plantuml
@startuml
autonumber
participant ":EquipoLocal" as L
participant ":PanelVast" as P
participant ":MaquinaVirtual" as V
participant ":DominioContabo" as D
L -> P : alquilar instancia
L -> V : entrar por SSH
L -> V : unir a la red Tailscale
L -> V : iniciar Sunshine
L -> V : solicitar emparejamiento
L -> V : registrar PIN por túnel
V --> L : video del escritorio
V -> D : conectar Overte
D --> V : contenido del dominio
L -> P : borrar instancia
@enduml
```

*Nota.* Elaboración propia. El último mensaje se ejecuta al cerrar la sesión.

### Alquiler de la máquina virtual

En vast.ai se crea la cuenta y se carga saldo (el depósito mínimo es de 5 dólares). Luego se busca en **Templates** la plantilla *Ubuntu Desktop (VM)*, se escoge una GPU NVIDIA cercana y se pulsa **Rent** (Vast.ai, s. f.-a). El cobro por hora comienza en ese momento.

### Acceso por SSH

El equipo local necesita una llave pública. Si ya existe una, se omite la primera línea.

```bash
ssh-keygen -t ed25519
cat ~/.ssh/id_ed25519.pub
```

Esa llave se registra en la cuenta y en la instancia. Después se ejecuta en el equipo local el comando SSH que muestra el panel. La sesión se abre como `root`. Allí se cambia la clave del usuario del escritorio y se comprueba la tarjeta.

```bash
passwd user
nvidia-smi
```

### Red privada con Tailscale

En la máquina alquilada se activa Tailscale y se abre en el navegador local el enlace que aparece. El segundo comando entrega la dirección que empieza por `100.`, llamada aquí `IP_TAILSCALE`.

```bash
tailscale up
tailscale ip -4
```

En el equipo local se instala Tailscale (Tailscale, s. f.) y se inicia sesión con la misma cuenta.

```bash
sudo apt install curl
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
tailscale status
ping -c 4 IP_TAILSCALE
```

### Arranque de Sunshine

Sunshine debe correr con el usuario dueño del escritorio. En la máquina alquilada se ejecuta lo siguiente.

```bash
su - user
export XDG_RUNTIME_DIR=/run/user/$(id -u)
systemctl --user start sunshine.service
pgrep -a sunshine
```

La última orden debe devolver un número de proceso.

### Instalación de Moonlight

Estas órdenes van en el equipo local.

```bash
sudo apt install flatpak
sudo flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
sudo flatpak install flathub com.moonlight_stream.Moonlight
flatpak run com.moonlight_stream.Moonlight
```

En los ajustes conviene dejar 720p, 30 cuadros por segundo, unos 5 Mbps, modo en ventana y códec H.264. Después se agrega el equipo con `IP_TAILSCALE` y se selecciona. Aparece un PIN de cuatro cifras que debe quedar en pantalla.

### Emparejamiento

En otra terminal local se abre un túnel y se deja activo.

```bash
ssh -o ServerAliveInterval=30 -L 47990:localhost:47990 root@IP_TAILSCALE
```

En el navegador se entra a `https://localhost:47990`. La advertencia de certificado es normal porque lo genera la propia máquina (LizardByte, s. f.). La primera vez se crean un usuario y una contraseña. En la pestaña **PIN** se escriben las cuatro cifras y un nombre para el equipo. Si la página no carga, las credenciales se pueden crear desde la máquina alquilada, como `user`.

```bash
sunshine --creds USUARIO CLAVE
systemctl --user restart sunshine
```

Hecho el emparejamiento, en Moonlight se abre **Desktop**. La combinación Ctrl+Alt+Shift+Q cierra la transmisión.

### Cliente de Overte

Dentro del escritorio remoto se descarga de overte.org el cliente para Linux y se ejecuta desde una terminal.

```bash
cd ~/Downloads
chmod +x Overte*.AppImage
./Overte*.AppImage
```

Para entrar al dominio se abre **Places** y se escribe `hifi://IP_CONTABO`, donde `IP_CONTABO` es la dirección pública del servidor. En la prueba se usó la versión 2026.10.1.

## Permisos del dominio

Si el botón **Create** aparece deshabilitado, la máquina alquilada no tiene permiso para crear objetos (Overte, s. f.-b). El panel se abre desde el equipo local por medio de un túnel.

```bash
ssh -L 40100:localhost:40100 usuario@IP_CONTABO
```

En `http://localhost:40100/settings`, dentro de **Permissions for IP Addresses**, se agrega la dirección pública de la máquina alquilada. Esa dirección se obtiene allí con `curl -4 ifconfig.me` y es distinta de la de Tailscale. En la fila se marcan **Connect**, **Avatar Entities**, **Rez** y **Rez Temporary**. Las casillas **Write Assets** y **Lock / Unlock** sirven para subir modelos y fijar objetos. Al guardar, se vuelve a entrar al dominio.

No conviene dar permiso de creación al grupo `anonymous`, porque cualquiera que llegue al servidor podría modificar el aula.

## Cierre de la sesión

Al terminar se elimina la instancia en Vast.ai con **Delete**. Detenerla con **Stop** no basta, ya que el disco se sigue cobrando (Vast.ai, s. f.-b). Luego se retira la regla de la IP en el dominio y se borra el equipo en la consola de Tailscale. En la sesión siguiente la máquina tendrá otra dirección y habrá que repetir la instalación dentro de ella y el emparejamiento. El contenido del dominio permanece en Contabo.

## Solución de problemas

**Tabla 2**

*Dificultades frecuentes y su atención*

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| `Forbidden` al pulsar **Open** | El portal no reconoció la sesión | Entrar por SSH |
| Moonlight figura como no instalado | Falta el paquete Flatpak | Instalarlo desde Flathub |
| `Failed to connect` en Moonlight | Sunshine detenido o instancia apagada | Revisar el panel, `tailscale status` y `pgrep -a sunshine` |
| El panel de Sunshine carga a medias | Túnel SSH caído o navegador lento | Reabrir el túnel y usar una ventana privada |
| `RTSP handshake failed: Error 104` | Fallo al iniciar la transmisión | Reiniciar el servicio de Sunshine |
| La tecla Tab no abre la tableta de Overte | El foco quedó fuera de la escena | Hacer clic en la escena o entrar por **Places** |
| Aula en negro con menús visibles | Dominio sin cielo ni iluminación | Crear con **Create** una zona con luz y cielo, y un piso |

Queda sin probar el paso del micrófono desde el equipo local hasta la máquina alquilada. Antes de usar el aula con interacción por voz hay que verificarlo.

## Referencias

LizardByte. (s. f.). *Sunshine documentation. Getting started*. https://docs.lizardbyte.dev/projects/sunshine

Overte. (s. f.-a). *Install Overte*. https://docs.overte.org/de/latest/explore/get-started/install.html

Overte. (s. f.-b). *Assign user permissions*. https://docs.overte.org/en/latest/host/configure-settings/permission-settings.html

Tailscale. (s. f.). *Install Tailscale on Linux*. https://tailscale.com/docs/install/linux

Vast.ai. (s. f.-a). *Linux virtual desktop*. https://docs.vast.ai/linux-virtual-desktop

Vast.ai. (s. f.-b). *Billing*. https://docs.vast.ai/instances/billing
