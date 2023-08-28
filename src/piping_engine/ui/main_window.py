"""Interfaz gráfica de escritorio (PySide6) para piping-engine.
Desktop graphical interface (PySide6) for piping-engine.
"""

import sys
from PySide6.QtWidgets import (
    QApplication,
    QMainWindow,
    QWidget,
    QVBoxLayout,
    QHBoxLayout,
    QPushButton,
    QFileDialog,
    QTableWidget,
    QTableWidgetItem,
    QLabel,
    QMessageBox,
    QHeaderView,
    QSplitter,
)
from PySide6.QtCore import Qt
from piping_engine.core.project_file import load_network_from_yaml
from piping_engine.network.solver import solve_network
from piping_engine.reporting.html_report import generate_report


UI_TEXT = {
    "es": {
        "title": "piping-engine — Simulador de Tuberías",
        "load": "Cargar Proyecto YAML",
        "solve": "Resolver Red",
        "report": "Generar Reporte HTML",
        "lang_btn": "Idioma: ES / EN",
        "nodes_headers": ["Nodo", "Tipo", "Elevación (m)", "Presión Res. (bar)"],
        "comps_headers": ["Componente", "Desde", "Hacia", "Flujo (kg/s)", "dP (bar)"],
        "ready": "Listo.",
        "open_title": "Abrir Proyecto YAML",
        "loaded": "Proyecto cargado: {path}",
        "load_err_title": "Error al Cargar",
        "err_msg": "Ocurrió un error: {err}",
        "solving": "Resolviendo...",
        "converged": "Convergencia exitosa en {iters} iteraciones.",
        "not_converged_status": "Error: El solver no convergió.",
        "not_converged_msg": "El motor no logró convergencia.",
        "solver_err_title": "Error en Solver",
        "solver_err_status": "Error en resolución.",
        "save_report_title": "Guardar Reporte HTML",
        "report_saved": "Reporte guardado en: {path}",
        "report_title": "Reporte",
        "report_ok": "Reporte HTML generado exitosamente.",
        "report_err": "Error al generar reporte: {err}",
        "boundary": "Contorno",
        "junction": "Unión",
    },
    "en": {
        "title": "piping-engine — Piping Network Simulator",
        "load": "Load YAML Project",
        "solve": "Solve Network",
        "report": "Generate HTML Report",
        "lang_btn": "Language: EN / ES",
        "nodes_headers": ["Node", "Type", "Elevation (m)", "Result Pressure (bar)"],
        "comps_headers": ["Component", "From", "To", "Flow (kg/s)", "dP (bar)"],
        "ready": "Ready.",
        "open_title": "Open YAML Project",
        "loaded": "Project loaded: {path}",
        "load_err_title": "Load Error",
        "err_msg": "An error occurred: {err}",
        "solving": "Solving...",
        "converged": "Converged in {iters} iterations.",
        "not_converged_status": "Error: Solver did not converge.",
        "not_converged_msg": "The solver did not converge.",
        "solver_err_title": "Solver Error",
        "solver_err_status": "Solve error.",
        "save_report_title": "Save HTML Report",
        "report_saved": "Report saved to: {path}",
        "report_title": "Report",
        "report_ok": "HTML report generated successfully.",
        "report_err": "Error generating report: {err}",
        "boundary": "Boundary",
        "junction": "Junction",
    },
}


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.lang = "es"
        self.resize(1000, 700)
        self.network = None
        self.results = None
        self.filepath = None

        self.setup_ui()
        self.apply_language()

    def t(self, key: str, **kwargs) -> str:
        text = UI_TEXT[self.lang][key]
        return text.format(**kwargs) if kwargs else text

    def setup_ui(self):
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        main_layout = QVBoxLayout(central_widget)

        # Toolbar
        toolbar_layout = QHBoxLayout()
        self.btn_load = QPushButton()
        self.btn_load.clicked.connect(self.load_project)

        self.btn_solve = QPushButton()
        self.btn_solve.clicked.connect(self.solve_project)
        self.btn_solve.setEnabled(False)

        self.btn_report = QPushButton()
        self.btn_report.clicked.connect(self.generate_report)
        self.btn_report.setEnabled(False)

        self.btn_lang = QPushButton()
        self.btn_lang.clicked.connect(self.toggle_language)

        toolbar_layout.addWidget(self.btn_load)
        toolbar_layout.addWidget(self.btn_solve)
        toolbar_layout.addWidget(self.btn_report)
        toolbar_layout.addStretch()
        toolbar_layout.addWidget(self.btn_lang)
        main_layout.addLayout(toolbar_layout)

        # Splitter principal
        splitter = QSplitter(Qt.Vertical)
        main_layout.addWidget(splitter)

        # Tabla Nodos
        self.table_nodes = QTableWidget()
        self.table_nodes.setColumnCount(4)
        self.table_nodes.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        splitter.addWidget(self.table_nodes)

        # Tabla Componentes
        self.table_comps = QTableWidget()
        self.table_comps.setColumnCount(5)
        self.table_comps.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        splitter.addWidget(self.table_comps)

        # Info Status
        self.lbl_status = QLabel()
        main_layout.addWidget(self.lbl_status)

    def toggle_language(self):
        self.lang = "en" if self.lang == "es" else "es"
        self.apply_language()

    def apply_language(self):
        self.setWindowTitle(self.t("title"))
        self.btn_load.setText(self.t("load"))
        self.btn_solve.setText(self.t("solve"))
        self.btn_report.setText(self.t("report"))
        self.btn_lang.setText(self.t("lang_btn"))
        self.table_nodes.setHorizontalHeaderLabels(UI_TEXT[self.lang]["nodes_headers"])
        self.table_comps.setHorizontalHeaderLabels(UI_TEXT[self.lang]["comps_headers"])
        if not self.network:
            self.lbl_status.setText(self.t("ready"))
        else:
            for row, (_, node) in enumerate(self.network.nodes.items()):
                tipo = self.t("boundary") if node.fixed_pressure is not None else self.t("junction")
                self.table_nodes.setItem(row, 1, QTableWidgetItem(tipo))

    def load_project(self):
        filepath, _ = QFileDialog.getOpenFileName(
            self, self.t("open_title"), "", "YAML Files (*.yaml *.yml)"
        )
        if not filepath:
            return

        try:
            self.network = load_network_from_yaml(filepath)
            self.filepath = filepath
            self.update_tables_initial()
            self.btn_solve.setEnabled(True)
            self.btn_report.setEnabled(False)
            self.lbl_status.setText(self.t("loaded", path=filepath))
        except Exception as e:
            QMessageBox.critical(self, self.t("load_err_title"), self.t("err_msg", err=str(e)))

    def update_tables_initial(self):
        self.table_nodes.setRowCount(len(self.network.nodes))
        for row, (name, node) in enumerate(self.network.nodes.items()):
            tipo = self.t("boundary") if node.fixed_pressure is not None else self.t("junction")
            self.table_nodes.setItem(row, 0, QTableWidgetItem(name))
            self.table_nodes.setItem(row, 1, QTableWidgetItem(tipo))
            self.table_nodes.setItem(row, 2, QTableWidgetItem(f"{node.elevation:.2f}"))
            self.table_nodes.setItem(row, 3, QTableWidgetItem("-"))

        self.table_comps.setRowCount(len(self.network.components))
        for row, comp in enumerate(self.network.components):
            self.table_comps.setItem(row, 0, QTableWidgetItem(comp.name))
            self.table_comps.setItem(row, 1, QTableWidgetItem(comp.from_node))
            self.table_comps.setItem(row, 2, QTableWidgetItem(comp.to_node))
            self.table_comps.setItem(row, 3, QTableWidgetItem("-"))
            self.table_comps.setItem(row, 4, QTableWidgetItem("-"))

    def solve_project(self):
        if not self.network:
            return

        self.lbl_status.setText(self.t("solving"))
        QApplication.processEvents()

        try:
            self.results = solve_network(self.network)
            if self.results["converged"]:
                self.lbl_status.setText(self.t("converged", iters=self.results["iterations"]))
                self.update_tables_results()
                self.btn_report.setEnabled(True)
            else:
                self.lbl_status.setText(self.t("not_converged_status"))
                QMessageBox.warning(self, "Solver", self.t("not_converged_msg"))
        except Exception as e:
            QMessageBox.critical(self, self.t("solver_err_title"), self.t("err_msg", err=str(e)))
            self.lbl_status.setText(self.t("solver_err_status"))

    def update_tables_results(self):
        for row in range(self.table_nodes.rowCount()):
            name = self.table_nodes.item(row, 0).text()
            node = self.network.nodes[name]
            p_bar = node.pressure_result / 100000.0
            self.table_nodes.setItem(row, 3, QTableWidgetItem(f"{p_bar:.4f}"))

        for row in range(self.table_comps.rowCount()):
            name = self.table_comps.item(row, 0).text()
            m_flow = self.results["branch_flows"][name]
            info = self.results["branch_details"][name]
            dp_bar = info.get("dp_total", 0.0) / 100000.0
            self.table_comps.setItem(row, 3, QTableWidgetItem(f"{m_flow:.4f}"))
            self.table_comps.setItem(row, 4, QTableWidgetItem(f"{dp_bar:.4f}"))

    def generate_report(self):
        if not self.results or not self.network:
            return

        filepath, _ = QFileDialog.getSaveFileName(
            self, self.t("save_report_title"), f"{self.filepath}_report.html", "HTML Files (*.html)"
        )
        if filepath:
            try:
                generate_report(self.network, self.results, filepath)
                self.lbl_status.setText(self.t("report_saved", path=filepath))
                QMessageBox.information(self, self.t("report_title"), self.t("report_ok"))
            except Exception as e:
                QMessageBox.critical(self, "Error", self.t("report_err", err=str(e)))


def run_app():
    app = QApplication(sys.argv)
    window = MainWindow()
    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    run_app()
