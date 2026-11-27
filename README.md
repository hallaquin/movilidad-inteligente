# Movilidad Inteligente: tiempos de espera en el transporte público

## 🎬 Video de presentación

**[▶ Ver el video (2:19)](docs/presentacion.mp4)** · [Diapositivas en PDF](docs/presentacion.pdf)

![Video de presentación de Movilidad Inteligente](docs/presentacion.mp4)

## Participantes

- Jorge Rincón, desarrollador

## Descripción del proyecto

En la parada nadie sabe dónde viene la próxima unidad ni cuánto falta. Eso produce esperas
impredecibles, aglomeraciones y rutas mal aprovechadas.

Esta aplicación web muestra en un mapa las líneas de Metro del país y una ruta de superficie,
con sus unidades en movimiento. El usuario marca dónde está y ve su parada más cercana y cuánto
falta para las próximas unidades en cada sentido.

> Los recorridos y paradas provienen de OpenStreetMap. **Las unidades, sus velocidades y los
> tiempos son simulados**: no hay conexión con los GPS reales de ninguna flota.

## Alcance

**Implementado**

- Mapa interactivo (vista de calles o satélite) con rutas, paradas y unidades en movimiento.
- Metro (línea continua, dibujo de tren) y superficie (franja discontinua, dibujo de autobús),
  con una flecha que indica el sentido.
- Pensado para leerse sin palabras: dibujos de tren, autobús y persona, línea punteada hasta la
  parada más cercana y minutos en grande.
- 9 líneas: Metro de Caracas (L1, L2 y su ramal a Zoológico, L3, L4), Metro Los Teques,
  Metro de Maracaibo, Metro de Valencia y BusCaracas.
- Ubicación del dispositivo o punto marcado en el mapa, y parada más cercana.
- Próximas 3 unidades en cada sentido, actualizadas cada 3 segundos.
- **«¿Salgo ya?»**: compara lo que tarda caminando hasta la parada con las próximas llegadas y
  responde en grande, con color y dibujo: «¡Salga ya!», «Salga en N min» o «Espere el siguiente».
- **Pantalla de estación** (`/estacion`), para un televisor en el andén: mapa en vivo de los alrededores con las unidades
  acercándose, minutos en grande de cada línea y sentido, y la próxima llegada de las líneas vecinas (a menos de 600 m en línea recta). La
  estación se elige una vez y queda en la dirección, por ejemplo
  <http://localhost:8082/estacion?ciudad=Caracas&estacion=Plaza%20Venezuela>.
- Filtros por ciudad, tipo de transporte y línea (una sola o varias desde la leyenda).
- Búsqueda de paradas por nombre, sin importar mayúsculas ni acentos.
- Detalle de cada parada al tocarla, con sus conexiones.
- Simulador de GPS independiente y posiciones en tiempo real por WebSocket.
- Aplicación web progresiva (PWA): se puede instalar y, sin conexión, abre con las rutas y
  paradas. Las posiciones y los tiempos no se guardan, para no mostrar datos viejos.
- Límite de peticiones por IP y despliegue con Docker Compose.

**Fuera de alcance y limitaciones**

- Sin datos reales de la flota, horarios, tráfico ni interrupciones del servicio.
- No incluye la Línea 5, el Cabletrén ni los Metrocables.
- Los ramales de las líneas 2 y 4 se tomaron como están en OpenStreetMap.
- Las conexiones solo se detectan entre estaciones con el mismo nombre.
- La distancia a la parada es en línea recta, no caminando.
- Las posiciones se guardan en memoria: no hay historial ni varios servidores.
- El navegador solo permite la ubicación y la instalación en `localhost` o con HTTPS; la
  versión local no incluye HTTPS.
- Las imágenes del mapa requieren internet.
- Los límites de peticiones viven en memoria, para un solo proceso.

## Requerimientos del sistema

- **Con Docker (recomendado):** Docker 24+ y Docker Compose v2.
- **Sin Docker:** Python 3.11+ (probado con 3.13) y Node.js 20+ (probado con 22).
- Navegador actual y acceso a internet para las imágenes del mapa.

| Variable                | Por defecto             | Quién la usa      | Descripción                         |
|-------------------------|-------------------------|-------------------|-------------------------------------|
| `TELEMETRY_KEY`         | `telemetry-demo-key`    | backend, simulador | Clave para enviar posiciones       |
| `STALE_AFTER_SECONDS`   | `30`                    | backend           | Retira una unidad que deja de enviar |
| `PUSH_INTERVAL_SECONDS` | `2`                     | backend           | Frecuencia del WebSocket            |
| `WS_MAX_PER_IP`         | `100`                   | backend           | Conexiones simultáneas por IP       |
| `RATE_LIMIT_PER_MINUTE` | `300`                   | backend           | Peticiones por minuto por IP        |
| `MAX_FAILED_KEYS`       | `10`                    | backend           | Claves erradas antes del bloqueo    |
| `KEY_LOCKOUT_MINUTES`   | `15`                    | backend           | Duración del bloqueo                |
| `API_URL`               | `http://localhost:8003` | simulador         | Dirección del backend               |
| `INTERVAL_SECONDS`      | `2`                     | simulador         | Frecuencia de envío                 |
| `SEND_MODE`             | `unit`                  | simulador         | `unit`: un envío por unidad; `list`: uno con todas |
| `BACKEND_URL`           | `http://localhost:8003` | frontend          | Destino de `/api` y `/ws`           |

## Instalación y despliegue

### Preparar un equipo desde cero

Con Docker solo hacen falta Git, Docker y Compose. En Canaima, Debian, Ubuntu o Mint:

```bash
sudo apt update
sudo apt install git docker.io docker-compose
sudo systemctl enable --now docker
sudo usermod -aG docker $USER   # cerrar sesión y volver a entrar
```

El grupo `docker` da permisos equivalentes a administrador; en un equipo compartido, omita esa línea
y anteponga `sudo` a los comandos de Docker. Si `docker compose` no existe, la distribución trae la
versión anterior, `docker-compose` (con guion), con la que este proyecto no se ha probado.

### Con Docker

```bash
git clone https://gitlab.nube.gob.ve/desarrollo-de-productos-minimos-viables-de-software/zulia/34088147/movilidad_inteligente.git
cd movilidad_inteligente
cp .env.example .env      # opcional
docker compose up --build
```

Si la construcción no logra descargar dependencias (por ejemplo, con una VPN activa), use
`BUILD_NETWORK=host docker compose up --build`.

- Aplicación: <http://localhost:8082>
- API (Swagger / OpenAPI): <http://localhost:8082/docs>
- El simulador arranca solo. Para detenerlo: `docker compose stop simulator`

Solo nginx se publica; el backend y el simulador quedan en la red interna.

### Si Docker no puede crear la red (Canaima GNU/Linux)

Si al levantar aparece `failed to create network ... iptables failed`, use el archivo que trabaja
con la red del equipo y no crea redes de Docker:

```bash
docker compose -f docker-compose.host.yml up --build
```

La aplicación queda igualmente en <http://localhost:8082>. Para detenerla:
`docker compose -f docker-compose.host.yml down`. Esta modalidad es solo para Linux.

### Sin Docker (desarrollo)

```bash
git clone https://gitlab.nube.gob.ve/desarrollo-de-productos-minimos-viables-de-software/zulia/34088147/movilidad_inteligente.git
cd movilidad_inteligente

# Preparación
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
```

Después, en tres terminales, desde la carpeta del proyecto:

```bash
# 1. Backend
cd backend && .venv/bin/uvicorn app.main:app --port 8003

# 2. Simulador de GPS
python3 simulator/simulator.py

# 3. Aplicación
cd frontend && npm install && npm run dev
```

- Aplicación: <http://localhost:5175> (la instalación como PWA solo está en la versión
  compilada, con Docker)
- API: <http://localhost:8003/docs>

**Pruebas:** `cd backend && .venv/bin/python -m unittest`

**Recorrido de demostración**

1. Elija *Todo el país* y luego *Caracas*.
2. Toque el mapa cerca de una estación: se resalta la más cercana y aparecen los tiempos.
3. Siga una unidad: su posición y el tiempo de llegada se actualizan solos.
4. Busque «chacai», elija una sola línea en el selector o filtre por *Autobús*.
5. Detenga el simulador: a los 30 segundos las unidades desaparecen del mapa.

## Arquitectura

```text
Simulador de GPS ── posición cada 2 s (HTTP + clave) ──► Backend FastAPI
                                                          │  rutas y paradas (JSON)
                                                          │  posiciones en memoria
                                                          │
Navegador (React + Leaflet) ◄── posiciones (WebSocket) ───┤
Navegador (React + Leaflet) ─── parada y tiempos (HTTP) ──┘
```

| Carpeta      | Contenido                                                        |
|--------------|------------------------------------------------------------------|
| `backend/`   | API FastAPI, cálculos de cercanía y llegada, y sus pruebas       |
| `frontend/`  | Aplicación React con Leaflet                                     |
| `simulator/` | Emulador de GPS; solo usa la biblioteca estándar de Python       |
| `scripts/`   | Importación de OpenStreetMap y medición de precisión             |

El simulador es un programa aparte que usa la misma entrada que usaría un GPS real, así que
puede reemplazarse sin tocar el resto.

## Parada más cercana

Se calcula la distancia sobre la superficie terrestre entre el punto del usuario y cada parada
con la **fórmula de Haversine**:

```text
h = sin²(Δlat / 2) + cos(lat1) · cos(lat2) · sin²(Δlon / 2)
distancia = 2 · R · asin(√h)          R = 6.371.000 m
```

Se devuelve la parada más cercana de cada línea, de menor a mayor distancia, y solo de la zona
de la más próxima (una estación de otra ciudad no sirve).

## ¿Salgo ya?

Caminata = distancia en línea recta × 1,3 (las calles son más largas) ÷ 1,2 m/s. Se busca la
primera unidad que llega después de esa caminata; la espera sugerida es lo que sobra menos un minuto
de margen. Es una **estimación**: no calcula la ruta real a pie. Con más de 30 minutos de caminata no
se muestra el consejo.

## Tiempo estimado de llegada

```text
tiempo = distancia que falta siguiendo la ruta / velocidad media reciente
       + tiempo de detención en cada parada intermedia
```

- La posición GPS se **proyecta sobre la ruta** para medir los metros recorridos; la distancia
  no es en línea recta.
- La velocidad es el promedio de los últimos 30 envíos en movimiento. Sin historial se usa
  40 km/h (Metro) o 18 km/h (superficie).
- Cada parada intermedia suma 22 s (Metro) o 17 s (superficie).
- Una unidad que va en sentido contrario cuenta lo que le falta hasta la terminal y la vuelta.

**Precisión medida en simulación** (`scripts/eta_accuracy.py`):

| Si faltan      | Error medio Metro | Error medio superficie |
|----------------|-------------------|------------------------|
| Menos de 5 min | 16 s              | 25 s                   |
| De 5 a 15 min  | 67 s              | 99 s                   |
| Más de 15 min  | 144 s             | 312 s (pocas muestras) |

Mide qué tan bien el cálculo predice al simulador, **no a un servicio real**.

## API

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/network` | Líneas, recorridos y paradas |
| GET | `/api/units` | Unidades activas |
| WS | `/ws/units` | Las mismas unidades, en tiempo real |
| GET | `/api/stops/nearest?lat=&lon=` | Parada más cercana de cada línea |
| GET | `/api/stops/{linea}/{parada}/arrivals` | Próximas unidades |
| POST | `/api/telemetry` | Recibe la posición de una unidad o una lista de hasta 100 (cabecera `X-API-Key`) |

## Seguridad

- Solo quien tiene la clave puede publicar posiciones; se compara en tiempo constante.
- Los datos recibidos se validan (rangos, línea existente, sin campos desconocidos).
- La ubicación del usuario solo se usa para responder la consulta: la aplicación no la
  almacena, aunque el registro de accesos del servidor sí anota la petición.
- Conexiones WebSocket limitadas por IP.
- 300 peticiones por minuto por IP. La telemetría con clave válida no cuenta, porque una flota
  envía mucho más que una persona.
- 10 claves de telemetría erradas bloquean esa IP durante 15 minutos.
- Cabeceras `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` y
  `Referrer-Policy`; contenedores del backend y del simulador sin usuario `root`.
- `/docs` es público a propósito, como documentación de la API.

## Recursos de terceros

- Datos de rutas y paradas: © colaboradores de OpenStreetMap, licencia
  [ODbL](https://www.openstreetmap.org/copyright), obtenidos con Overpass API.
- Imágenes de Docker: `python:3.13-slim`, `node:22-alpine` y `nginx:1.27-alpine`.
- Imágenes del mapa: Esri (World Imagery: Esri, Maxar, Earthstar Geographics; y World Street
  Map), sujetas a sus condiciones de uso.
- Librerías de código abierto: FastAPI, Pydantic, Starlette, Uvicorn, React, React DOM, Leaflet,
  React Leaflet y Vite.
- Icono de la aplicación: dibujo propio.
- Logo del Gobierno y MinCyT: tomado del instructivo oficial del Hackathon.
- Asistente de inteligencia artificial usado en el desarrollo: Claude Code.

## Presentación

- [Diapositivas en PDF](docs/presentacion.pdf) ([versión editable](docs/presentacion.pptx))
- Generadas con python-pptx y LibreOffice, con asistencia de Claude Code.
- [Video](docs/presentacion.mp4): voz del participante; demostración grabada de la aplicación real
  con un guion automatizado (posiciones simuladas y ubicación de prueba), montada con ffmpeg y con
  reducción de ruido RNNoise ([modelo](https://github.com/GregorR/rnnoise-models)), con asistencia de
  Claude Code.
