# piping-engine

[Español](#español) · [English](#english)

---

## Español

Motor de cálculo hidráulico unidimensional en Python para análisis estacionario de redes de cañerías, bombas y válvulas.

### Qué incluye

- Solucionador no lineal de redes en grafo (`scipy.optimize.root`) para tramos en serie, ramales en paralelo y mallas.
- Pérdidas por fricción (Darcy-Weisbach, Colebrook-White / Haaland) y pérdidas localizadas (`K`, `Kv`, `Cv`).
- Flujo compresible isotérmico para gases, válvulas de control, curvas de bombas con leyes de afinidad (VFD) y cálculo de NPSH.
- Propiedades de fluidos constantes o mediante `CoolProp`, manejo de unidades con `Pint`, generación de reporte HTML, CLI (`piping-engine`) e interfaz local (`PySide6`).
- Referencia de ecuaciones y convenciones en [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md).

### Instalación

Requiere Python 3.10 o superior.

```bash
git clone https://github.com/lorenhey/piping-engine.git
cd piping-engine
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -e ".[dev,gui]"
```

### Uso

#### CLI

```bash
piping-engine solve examples/system_pump.yaml --report
piping-engine validate examples/system1.yaml
piping-engine explain examples/system_pump.yaml PIPE1
piping-engine solve examples/system_compressible.yaml
piping-engine gui
```

#### Python

Ejemplo completo en [`examples/simple_water_transfer.py`](examples/simple_water_transfer.py):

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

### Pruebas

```bash
pytest tests/ -v
python verification/verify_parallel_pipes.py
```

### Aviso

Este software requiere revisión de ingeniería y no reemplaza normas aplicables, datos de fabricante ni verificación en campo.

### Licencia

Obra propia dedicada al dominio público bajo [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([`LICENSE`](LICENSE)). Las dependencias externas declaradas en [`pyproject.toml`](pyproject.toml) conservan sus licencias originales.

---

## English

One-dimensional hydraulic calculation engine in Python for steady-state analysis of piping networks, pumps, and valves.

### Features

- Nonlinear graph-based network solver (`scipy.optimize.root`) for series segments, parallel branches, and looped networks.
- Friction losses (Darcy-Weisbach, Colebrook-White / Haaland) and minor losses (`K`, `Kv`, `Cv`).
- Isothermal compressible gas flow, control valves, pump curves with affinity laws (VFD), and NPSH calculation.
- Constant or `CoolProp`-backed fluid properties, `Pint` unit handling, HTML calculation report generation, CLI (`piping-engine`), and local desktop GUI (`PySide6`).
- Equations and sign conventions documented in [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md).

### Installation

Requires Python 3.10 or higher.

```bash
git clone https://github.com/lorenhey/piping-engine.git
cd piping-engine
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -e ".[dev,gui]"
```

### Usage

#### CLI

```bash
piping-engine solve examples/system_pump.yaml --report
piping-engine validate examples/system1.yaml
piping-engine explain examples/system_pump.yaml PIPE1
piping-engine solve examples/system_compressible.yaml
piping-engine gui
```

#### Python

Full example in [`examples/simple_water_transfer.py`](examples/simple_water_transfer.py):

```python
from piping_engine.core.units import Q_
from piping_engine.fluids.properties import ConstantFluid
from piping_engine.core.geometry import PipeGeometry
from piping_engine.components.pipe import Pipe
from piping_engine.network.graph import HydraulicNetwork
from piping_engine.network.solver import solve_network

water = ConstantFluid("Water", rho=Q_(998.2, "kg/m**3"), mu=Q_(1.002e-3, "Pa*s"))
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

### Testing

```bash
pytest tests/ -v
python verification/verify_parallel_pipes.py
```

### Notice

This software requires engineering review and does not replace applicable standards, manufacturer datasheets, or field verification.

### License

Original work dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([`LICENSE`](LICENSE)). External dependencies declared in [`pyproject.toml`](pyproject.toml) retain their original licenses.
