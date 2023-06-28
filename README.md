# Piping Engine ⚙️💧

[![GitHub Pages](https://img.shields.io/badge/Demo%20En%20Vivo-GitHub%20Pages-blue?style=for-the-badge&logo=github)](https://lorenhey.github.io/piping-engine/)
[![Version](https://img.shields.io/badge/Versi%C3%B3n-v2.5.0-emerald?style=for-the-badge)](https://github.com/lorenhey/piping-engine/releases/tag/v2.5.0)
[![Python](https://img.shields.io/badge/Python-3.10%2B-informational?style=for-the-badge&logo=python)](https://python.org)
[![Tests](https://img.shields.io/badge/Tests-Pytest%20Passing-success?style=for-the-badge)](tests/)

> **Motor de Cálculo Hidráulico, Redes de Cañerías y Diagnóstico de Cavitación**  
> *Darcy-Weisbach, Colebrook-White (Newton-Raphson), Curvas de Bombas Centrífugas H-Q, Leyes de Afinidad (VFD), NPSH y Memoria de Cálculo Profesional.*

**Piping Engine** es una suite de cálculo hidráulico y simulación de mecánica de fluidos de código abierto diseñada para ingenieros mecánicos, de procesos y proyectistas de planta. Permite resolver de forma determinista y transparente redes de cañerías industriales, curvas características de bombas y análisis crítico de cavitación.

🌐 **Aplicación Web Interactiva:** [https://lorenhey.github.io/piping-engine/](https://lorenhey.github.io/piping-engine/)

---

## 🚀 Características Principales

1. **Laboratorio de Bombeo y Redes Hidráulicas:**
   - **Punto de Operación en Tiempo Real ($Q_{OP}$, $H_{OP}$):** Intersección matemática exacta entre la curva característica de la bomba centrífuga $H_{bomba}(Q)$ y la curva resistente del sistema $H_{sistema}(Q)$.
   - **Leyes de Afinidad / Variador de Frecuencia (VFD):** Control continuo de frecuencia ($30\text{ a }60\text{ Hz}$) evaluando en vivo el desplazamiento de la curva de bomba ($Q \propto N$, $H \propto N^2$, $P \propto N^3$).
   - **Rendimiento Hidráulico ($\eta$) y Potencia:** Evaluación de la potencia al eje ($P_{eje} = \frac{\rho g Q H}{\eta}$) en kW y HP.
   - **Esquema P&ID Animado en Canvas:** Diagrama de instrumentación y cañerías con partículas de fluido cuya velocidad de traslación es directamente proporcional a la velocidad calculada en m/s.

2. **Calculadora de Tubería Individual (Darcy-Weisbach & Colebrook-White):**
   - Catálogo dimensional completo de tuberías comerciales **ASME/ANSI B36.10M** (Sch 40 y Sch 80 desde 1/2" hasta 12").
   - Rugosidad absoluta de materiales industriales: acero comercial ($0.045\text{ mm}$), acero inoxidable ($0.015\text{ mm}$), PVC/PEAD ($0.0015\text{ mm}$), fundición dúctil ($0.26\text{ mm}$) y acero corroído ($0.45\text{ mm}$).
   - Solución iterativa estricta de **Colebrook-White por Newton-Raphson** con convergencia a tolerancia $< 10^{-7}$.
   - Pérdidas distribuidas y localizadas ($\sum K$ según Crane TP-410) por cada 100 m de cañería.
   - Diagnóstico automático de velocidad: advertencias por velocidades erosivas ($> 3.0\text{ m/s}$) o sedimentación ($< 0.7\text{ m/s}$).

3. **Diagnóstico Crítico de Cavitación y NPSH:**
   - Cálculo riguroso de la altura neta positiva de aspiración disponible:
     $$NPSH_a = \frac{P_{succi\acute{o}n, abs} - P_v(T)}{\rho \cdot g} \pm z_{succi\acute{o}n} - h_{p\acute{e}rdidas, suct}$$
   - Comparación con $NPSH_r$ del fabricante a caudal operativo y verificación de márgenes según normas Hydraulic Institute (HI) y API 610.
   - Advertencia visual inmediata y animación de burbujas de vapor ante riesgo inminente de cavitación.

4. **Memoria de Cálculo Profesional (Formato Estandarizado):**
   - Generación instantánea de informe técnico en formato normalizado con carátula formal, bases de diseño, tablas de cañerías, formulación en KaTeX y dictamen de conformidad.
   - Listo para impresión o exportación a PDF.

5. **Tratado Teórico Formal de Hidráulica:**
   - Monografía técnica completa sobre la reducción unidimensional de Navier-Stokes, disipación viscosa, teoría de capa límite y algoritmos de balance en redes malladas.

6. **CLI y Suite Python (`piping_engine`):**
   - Paquete Python modular con soporte para CoolProp, SciPy, NumPy y Pint.
   - Simulador de terminal web embebido directamente en la aplicación.

---

## 📐 Formulación Matemática

### Ecuación de Pérdida de Carga de Darcy-Weisbach
$$h_f = f \cdot \frac{L}{D} \cdot \frac{v^2}{2g} \quad [\text{m}], \quad \Delta P_{fric} = f \cdot \frac{L}{D} \cdot \frac{1}{2}\rho v^2 \quad [\text{Pa}]$$

### Ecuación Implícita de Colebrook-White
$$\frac{1}{\sqrt{f}} = -2.0 \log_{10} \left( \frac{\varepsilon / D}{3.7} + \frac{2.51}{Re \sqrt{f}} \right)$$

### Curva del Sistema
$$H_{sistema}(Q) = \Delta z + \frac{\Delta P_{tanques}}{\rho g} + \left( \sum f \frac{L}{D} + \sum K \right) \frac{v(Q)^2}{2g}$$

---

## 🛠️ Instalación y Uso del Paquete Python

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone https://github.com/lorenhey/piping-engine.git
cd piping-engine

# Crear entorno virtual
python -m venv .venv
# Activar en Windows:
.venv\Scripts\activate
# Activar en Linux/macOS:
source .venv/bin/activate

# Instalar paquete en modo desarrollo
pip install -e .[dev,gui]
```

### 2. Uso desde la Línea de Comandos (CLI)
```bash
# Ayuda general
piping-engine --help

# Resolver una red hidráulica desde archivo YAML
piping-engine solve examples/system_pump.yaml

# Explicar balance y pérdidas en un tramo específico
piping-engine explain pipe P-101

# Verificar margen de cavitación NPSH
piping-engine npsh
```

### 3. Uso como Biblioteca de Python
```python
from piping_engine.core.units import Q_
from piping_engine.fluids.properties import ConstantFluid
from piping_engine.components.pipe import Pipe
from piping_engine.core.geometry import PipeGeometry

# 1. Definir fluido y geometría
water = ConstantFluid("Agua", rho=Q_(998.2, "kg/m**3"), mu=Q_(1.002e-3, "Pa*s"))
geom = PipeGeometry(internal_diameter=Q_(52.5, "mm"), length=Q_(80, "m"), roughness=Q_(0.045, "mm"))

# 2. Calcular tramo
pipe = Pipe("P-101", from_node="T1", to_node="T2", geometry=geom)
dp, info = pipe.pressure_drop(mass_flow=5.5, rho=998.2, mu=1.002e-3)
print(f"Velocidad: {info['velocity']:.2f} m/s, Caída: {dp/1e5:.3f} bar")
```

---

## 🧪 Ejecución de Tests Automatizados

```bash
pytest tests/ -v
```

El conjunto de pruebas automatizadas valida:
- Factor de fricción en régimen laminar, transicional y turbulento frente a Colebrook-White y Haaland.
- Curvas características de bombas centrífugas y leyes de afinidad.
- Cálculo de caída de presión y balance estático en cañerías.

---

## 📂 Estructura del Repositorio

```text
piping-engine/
├── src/piping_engine/           # Paquete Python principal
│   ├── analysis/npsh.py         # Análisis de cavitación y NPSH
│   ├── cli/main.py              # CLI Typer
│   ├── components/              # Pipe, Pump, Valve, ControlValve
│   ├── core/                    # Unidades Pint, geometría y excepciones
│   ├── correlations/            # Fricción Darcy-Weisbach y Colebrook-White
│   ├── fluids/                  # Propiedades de fluidos y CoolProp
│   ├── network/                 # Grafo hidráulico y solucionador de red
│   ├── reporting/               # Generador de memoria de cálculo HTML
│   └── ui/                      # Entorno gráfico local PySide6
├── js/                          # Aplicación Web para GitHub Pages (Zero-Backend)
│   ├── fluid-data.js            # Base de datos de fluidos, cañerías ASME y bombas
│   ├── hydraulic-engine.js      # Motor hidráulico y punto de operación
│   ├── chart-renderer.js        # Renderizador interactivo de curvas H-Q y NPSH
│   ├── diagram-renderer.js      # Esquema P&ID interactivo con partículas animadas
│   └── app.js                   # Coordinador de interfaz y memoria técnica
├── css/style.css                # Estilos visuales darkroom industriales
├── index.html                   # Single-Page Application para GitHub Pages
├── .github/workflows/deploy.yml # Workflow de despliegue continuo en GitHub Pages
├── pyproject.toml               # Metadatos del proyecto y dependencias
└── tests/                       # Suite de tests Pytest
```

---

## 👨‍💻 Autor

**Loren Hey**  
*Ingeniero de Proyectos y Procesos* — Boxmark Leather Argentina S.A.  
GitHub: [@lorenhey](https://github.com/lorenhey)

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia MIT. Consultá el archivo `LICENSE` para más detalles.
