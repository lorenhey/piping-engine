"""Generador de memoria de cálculo HTML (ES / EN).
HTML calculation report generator (ES / EN).
"""

import datetime
from typing import Any, Dict
from jinja2 import Template
from piping_engine.network.graph import HydraulicNetwork


def generate_report(network: HydraulicNetwork, results: Dict[str, Any], output_path: str):
    """Genera un reporte HTML bilingüe (ES / EN) con los resultados del cálculo.
    Generate a bilingual (ES / EN) HTML report with the calculation results.
    """

    template_str = """
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <title>Memoria de Cálculo Hidráulico / Hydraulic Calculation Report</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; margin: 40px; }
            .topbar { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #004080; padding-bottom: 10px; gap: 16px; }
            h1 { color: #004080; margin: 0; font-size: 1.5rem; }
            h2 { color: #0059b3; margin-top: 30px; }
            table { border-collapse: collapse; width: 100%; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #f2f2f2; color: #333; font-weight: bold; }
            .success { color: green; font-weight: bold; }
            .error { color: red; font-weight: bold; }
            .info-box { background-color: #e6f2ff; border-left: 4px solid #004080; padding: 15px; margin: 20px 0; }
            .lang-switch { display: inline-flex; border: 1px solid #004080; }
            .lang-switch button { background: #fff; color: #004080; border: none; padding: 4px 10px; cursor: pointer; font-weight: 600; }
            .lang-switch button[aria-pressed="true"] { background: #004080; color: #fff; }
            [data-lang="en"] .i18n-es { display: none; }
            [data-lang="es"] .i18n-en { display: none; }
            @media print { .lang-switch { display: none; } }
        </style>
    </head>
    <body data-lang="es">
        <div class="topbar">
            <h1>
                <span class="i18n-es">Memoria de Cálculo Hidráulico - piping-engine</span>
                <span class="i18n-en">Hydraulic Calculation Report - piping-engine</span>
            </h1>
            <div class="lang-switch" role="group" aria-label="Idioma / Language">
                <button type="button" id="btn-es" aria-pressed="true" onclick="setLang('es')">ES</button>
                <button type="button" id="btn-en" aria-pressed="false" onclick="setLang('en')">EN</button>
            </div>
        </div>

        <div class="info-box">
            <p><strong><span class="i18n-es">Fecha de cálculo:</span><span class="i18n-en">Calculation date:</span></strong> {{ timestamp }}</p>
            <p><strong><span class="i18n-es">Fluido:</span><span class="i18n-en">Fluid:</span></strong> {{ fluid_name }} @ {{ fluid_T }} / {{ fluid_P }}</p>
            <p>
                <strong><span class="i18n-es">Convergencia:</span><span class="i18n-en">Convergence:</span></strong>
                <span class="{% if converged %}success{% else %}error{% endif %}">
                    <span class="i18n-es">{{ 'Exitosa' if converged else 'Fallida' }}</span>
                    <span class="i18n-en">{{ 'Converged' if converged else 'Failed' }}</span>
                </span>
                ({{ iterations }} <span class="i18n-es">iteraciones</span><span class="i18n-en">iterations</span>)
            </p>
        </div>

        <h2>
            <span class="i18n-es">Resultados por Nodo</span>
            <span class="i18n-en">Results by Node</span>
        </h2>
        <table>
            <tr>
                <th><span class="i18n-es">Nodo</span><span class="i18n-en">Node</span></th>
                <th><span class="i18n-es">Elevación (m)</span><span class="i18n-en">Elevation (m)</span></th>
                <th><span class="i18n-es">Presión Absoluta (bar)</span><span class="i18n-en">Absolute Pressure (bar)</span></th>
            </tr>
            {% for name, node in nodes.items() %}
            <tr>
                <td>{{ name }}</td>
                <td>{{ "%.2f"|format(node.elevation) }}</td>
                <td>{{ "%.4f"|format(node.pressure_result / 100000.0) }}</td>
            </tr>
            {% endfor %}
        </table>

        <h2>
            <span class="i18n-es">Resultados por Componente</span>
            <span class="i18n-en">Results by Component</span>
        </h2>
        <table>
            <tr>
                <th><span class="i18n-es">Componente</span><span class="i18n-en">Component</span></th>
                <th><span class="i18n-es">Flujo Másico (kg/s)</span><span class="i18n-en">Mass Flow (kg/s)</span></th>
                <th><span class="i18n-es">Pérdida de Presión (bar)</span><span class="i18n-en">Pressure Drop (bar)</span></th>
                <th><span class="i18n-es">Detalles Adicionales</span><span class="i18n-en">Additional Details</span></th>
            </tr>
            {% for comp in components %}
            <tr>
                <td>{{ comp.name }}</td>
                <td>{{ "%.3f"|format(branch_flows[comp.name]) }}</td>
                <td>{{ "%.4f"|format(branch_details[comp.name].get('dp_total', 0) / 100000.0) }}</td>
                <td>
                    {% if branch_details[comp.name].get('velocity') is not none %}
                    V = {{ "%.2f"|format(branch_details[comp.name].get('velocity', 0)) }} m/s<br>
                    {% endif %}
                    {% if branch_details[comp.name].get('regime') %}
                    <span class="i18n-es">Régimen:</span><span class="i18n-en">Regime:</span> {{ branch_details[comp.name].get('regime') }}
                    {% endif %}
                </td>
            </tr>
            {% endfor %}
        </table>

        <br><br>
        <hr>
        <p><small>
            <span class="i18n-es">Generado automáticamente por piping-engine. Este software no reemplaza el criterio profesional de un ingeniero matriculado.</span>
            <span class="i18n-en">Automatically generated by piping-engine. This software does not replace the professional judgment of a licensed engineer.</span>
        </small></p>

        <script>
            function setLang(lang) {
                document.body.setAttribute('data-lang', lang);
                document.documentElement.lang = lang;
                document.getElementById('btn-es').setAttribute('aria-pressed', lang === 'es' ? 'true' : 'false');
                document.getElementById('btn-en').setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
            }
        </script>
    </body>
    </html>
    """

    template = Template(template_str)

    html = template.render(
        timestamp=datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        fluid_name=network.fluid.name if network.fluid else "Desconocido / Unknown",
        fluid_T=str(network.fluid_T) if network.fluid_T is not None else "N/A",
        fluid_P=str(network.fluid_P_ref) if network.fluid_P_ref is not None else "N/A",
        converged=results["converged"],
        iterations=results["iterations"],
        nodes=network.nodes,
        components=network.components,
        branch_flows=results["branch_flows"],
        branch_details=results["branch_details"],
    )

    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html)
