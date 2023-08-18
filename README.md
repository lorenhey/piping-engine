# piping-engine

Motor de cálculo hidráulico unidimensional y termofluido para análisis de cañerías, bombas centrífugas, válvulas y redes en estado estacionario.

- **Aplicación web estática (GitHub Pages):** https://lorenhey.github.io/piping-engine/
- **Repositorio:** https://github.com/lorenhey/piping-engine
- **Licencia (obra propia):** Dominio público — [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([`LICENSE`](LICENSE))

---

## Alcance

`piping-engine` resuelve caudales, velocidades, pérdidas de carga, puntos de operación de bombas y margen de cavitación mostrando las ecuaciones y los valores intermedios de cada cálculo.

El repositorio incluye dos piezas complementarias:

1. **Paquete Python (`piping_engine`)**:
   - Solucionador no lineal de redes hidráulicas en grafo (`scipy.optimize.root`) para tramos en serie, ramales en paralelo y mallas.
   - Tuberías incompresibles (Darcy-Weisbach, Colebrook-White / Haaland), líneas de gas compresible isotérmico, válvulas con `K` / `Kv` / `Cv`, válvulas de control y bombas con leyes de afinidad.
   - Propiedades de fluidos constantes o dependientes del estado mediante `CoolProp`, manejo dimensional con `Pint`, análisis de `NPSH`, exportación de reporte HTML, CLI (`Typer`) e interfaz gráfica local (`PySide6`).
2. **Aplicación web estática (`index.html`, `css/`, `js/`)**:
   - HTML, CSS y JavaScript escritos a mano, sin dependencias CDN ni backend, con selector de tema **Sistema / Oscuro / Claro** (blanco y negro clásicos).
   - Módulos disponibles:
     1. **Bomba y curva de sistema**: intersección $H_{\text{bomba}}(Q) = H_{\text{sistema}}(Q)$ con variador de frecuencia (VFD), diámetro interno real (`Sch 40` / `Sch 80`), rugosidad absoluta editable, desglose paso a paso del balance, gráfico H-Q interactivo y esquema unifilar con línea piezométrica (HGL).
     2. **Pérdida en tubería individual**: Darcy-Weisbach + Colebrook-White con desnivel geométrico y tabla comparativa de diámetros nominales vecinos.
     3. **Cavitación y NPSH**: desglose término a término de $NPSH_a$ frente a $NPSH_r$ y criterios orientativos ANSI/HI.
     4. **Válvula de control ($C_v$ / $K_v$)**: cálculo de caída de presión para líquido incompresible y barrido de aperturas (isoporcentual, lineal y apertura rápida).
     5. **Memoria de cálculo**: resumen técnico imprimible / exportable a PDF desde el navegador con dictamen calculado dinámicamente.
     6. **Fundamento teórico** y **referencia de CLI / paquete Python**.

---

## Formulación principal

- **Número de Reynolds:** $Re = \dfrac{\rho \, |v| \, D_{\text{int}}}{\mu}$
- **Pérdida distribuida (Darcy-Weisbach):** $h_f = f \dfrac{L}{D_{\text{int}}} \dfrac{v^2}{2g}$
- **Factor de fricción de Darcy ($f$):** $64/Re$ en régimen laminar ($Re < 2300$); ecuación implícita de Colebrook-White resuelta por Newton-Raphson (semilla de Haaland) en régimen turbulento ($Re > 4000$).
- **Pérdidas localizadas:** $h_m = \left(\sum K\right) \dfrac{v^2}{2g}$
- **NPSH disponible:** $NPSH_a = \dfrac{P_{\text{suct,abs}} - P_v(T)}{\rho g} + z_{\text{suct}} - (h_{f,\text{suct}} + h_{m,\text{suct}})$

Ver detalle adicional en [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md).

---

## Instalación y uso del paquete Python

Requisitos: Python 3.10 o superior.

```bash
git clone https://github.com/lorenhey/piping-engine.git
cd piping-engine
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# Linux / macOS
source .venv/bin/activate

pip install -e ".[dev,gui]"
```

### Línea de comandos (CLI)

Comandos implementados en [`src/piping_engine/cli/main.py`](src/piping_engine/cli/main.py):

```bash
# Ayuda general
piping-engine --help

# Resolver una red hidráulica desde YAML y generar reporte HTML
piping-engine solve examples/system_pump.yaml --report

# Validar sintaxis y conectividad de un proyecto YAML
piping-engine validate examples/system1.yaml

# Explicar el cálculo de un componente puntual
piping-engine explain examples/system_pump.yaml PIPE1

# Resolver línea de gas compresible isotérmico
piping-engine solve examples/system_compressible.yaml

# Abrir la interfaz gráfica local en PySide6
piping-engine gui
```

### Uso como biblioteca Python

Ver también [`examples/simple_water_transfer.py`](examples/simple_water_transfer.py):

```python
from piping_engine.core.units import Q_
from piping_engine.fluids.properties import ConstantFluid
from piping_engine.core.geometry import PipeGeometry
from piping_engine.components.pipe import Pipe
from piping_engine.network.graph import HydraulicNetwork
from piping_engine.network.solver import solve_network

water = ConstantFluid("Agua", rho=Q_(998.2, "kg/m**3"), mu=Q_(1.002e-3, "Pa*s"))
net = HydraulicNetwork()
net.set_fluid(water, T=Q_(20, "degC"), P_ref=Q_(1, "atm"))

net.add_node("T1", elevation=10.0, fixed_pressure=101325.0)
net.add_node("T2", elevation=0.0, fixed_pressure=101325.0)

geom = PipeGeometry(
    internal_diameter=Q_(52.5, "mm"),
    roughness=Q_(0.045, "mm"),
    length=Q_(100, "m"),
    elevation_change=Q_(-10.0, "m"),
)
net.add_component(Pipe("P-101", from_node="T1", to_node="T2", geometry=geom))

results = solve_network(net)
print(results["converged"], results["branch_flows"]["P-101"])
```

---

## Pruebas y verificación

```bash
pytest tests/ -v
python verification/verify_parallel_pipes.py
```

---

## Estructura del repositorio

```text
piping-engine/
├── src/piping_engine/           # Paquete Python principal
│   ├── analysis/                # Cálculo de NPSH
│   ├── cli/                     # CLI (Typer)
│   ├── components/              # Pipe, CompressiblePipe, Valve, ControlValve, Pump
│   ├── core/                    # Unidades (Pint), geometría, YAML, excepciones
│   ├── correlations/            # Reynolds, Colebrook-White, Haaland
│   ├── fluids/                  # ConstantFluid y backend CoolProp
│   ├── network/                 # Grafo hidráulico y solucionador no lineal
│   ├── reporting/               # Generador de reporte HTML
│   └── ui/                      # Interfaz local PySide6
├── index.html                   # Aplicación web estática (GitHub Pages)
├── css/style.css                # Hojas de estilo (temas Sistema / Oscuro / Claro)
├── js/                          # Motor hidráulico, datos de referencia y renderizadores Canvas
├── examples/                    # Proyectos YAML y script de ejemplo
├── tests/                       # Pruebas automatizadas (pytest)
├── verification/                # Casos de verificación hidráulica
├── docs/METHODOLOGY.md          # Referencia matemática
├── pyproject.toml               # Metadatos del paquete Python
└── LICENSE                      # Texto íntegro de CC0 1.0 Universal
```

---

## Aviso técnico

Los resultados producidos por este software requieren criterio de ingeniería y no reemplazan normativa vigente, códigos aplicables, revisión profesional matriculada, datos certificados de fabricantes ni verificación en planta. Las curvas de bomba precargadas en la versión web son ilustrativas.

---

## Licencia y dominio público

Todo el contenido original de este repositorio (código fuente Python, pruebas, scripts de verificación, documentación y aplicación web estática sin recursos de terceros embebidos) está dedicado al dominio público bajo **[CC0 1.0 Universal (Public Domain Dedication)](https://creativecommons.org/publicdomain/zero/1.0/)**. Consultá el texto legal íntegro en [`LICENSE`](LICENSE).

Las dependencias externas de Python declaradas en [`pyproject.toml`](pyproject.toml) (entre ellas `NumPy`, `SciPy`, `Pint`, `NetworkX`, `PyYAML`, `Typer`, `Rich`, `Jinja2`, `CoolProp`, `Matplotlib`, `PySide6` y herramientas de desarrollo) no se redistribuyen en este repositorio y conservan sus respectivas licencias originales.
