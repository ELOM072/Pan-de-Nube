/**
 * Pan de Nube — Frontend JavaScript ES6+
 * Conecta mediante fetch + async/await con los endpoints de app.py (Flask).
 */

const estado = {
  token: null,
  usuario: null,
  modoAuth: "login",
  ingredientes: [],
  alertas: [],
  consumos: [],
  recetas: [],
  filtroInventario: "todos",
  busquedaInventario: "",
};

const el = {
  authView: document.getElementById("auth-view"),
  dashboardView: document.getElementById("dashboard-view"),
  tabLogin: document.getElementById("tab-login"),
  tabRegistro: document.getElementById("tab-registro"),
  authForm: document.getElementById("auth-form"),
  authUsuario: document.getElementById("auth-usuario"),
  authPassword: document.getElementById("auth-password"),
  authError: document.getElementById("auth-error"),
  authSubmit: document.getElementById("auth-submit"),
  sidebarUser: document.getElementById("sidebar-user"),
  navAlertCount: document.getElementById("nav-alert-count"),
  btnLogout: document.getElementById("btn-logout"),
  btnLogoutMobile: document.getElementById("btn-logout-mobile"),
  btnMobileMenu: document.getElementById("btn-mobile-menu"),
  mobileDrawer: document.getElementById("mobile-drawer"),
  toastContainer: document.getElementById("toast-container"),

  kpiTotal: document.getElementById("kpi-total"),
  kpiAlertas: document.getElementById("kpi-alertas"),
  kpiCosto: document.getElementById("kpi-costo"),
  alertasBanner: document.getElementById("alertas-banner"),
  alertasTitulo: document.getElementById("alertas-titulo"),
  alertasDetalle: document.getElementById("alertas-detalle"),
  btnToggleAlertas: document.getElementById("btn-toggle-alertas"),
  searchInventario: document.getElementById("search-inventario"),
  filterTodos: document.getElementById("filter-todos"),
  filterAlertas: document.getElementById("filter-alertas"),
  tbodyInventario: document.getElementById("tbody-inventario"),
  emptyInventario: document.getElementById("empty-inventario"),

  formIngrediente: document.getElementById("form-ingrediente"),
  ingNombre: document.getElementById("ing-nombre"),
  ingUnidad: document.getElementById("ing-unidad"),
  ingCantidad: document.getElementById("ing-cantidad"),
  ingMinimo: document.getElementById("ing-minimo"),
  ingCosto: document.getElementById("ing-costo"),

  formConsumo: document.getElementById("form-consumo"),
  consNombre: document.getElementById("cons-nombre"),
  consCantidad: document.getElementById("cons-cantidad"),
  consFecha: document.getElementById("cons-fecha"),
  tbodyConsumos: document.getElementById("tbody-consumos"),
  emptyConsumos: document.getElementById("empty-consumos"),
  consumosCount: document.getElementById("consumos-count"),

  gridRecetas: document.getElementById("grid-recetas"),
  emptyRecetas: document.getElementById("empty-recetas"),
};

function mostrarToast(texto, tipo = "exito") {
  const toast = document.createElement("div");
  toast.className = `toast ${tipo === "error" ? "error" : ""}`;
  toast.textContent = texto;
  el.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function fechaHoyDDMMYYYY() {
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2, "0");
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const yyyy = hoy.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

async function apiFetch(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (estado.token) {
    headers.Authorization = `Bearer ${estado.token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json();
  if (res.status === 401 && estado.token) {
    cerrarSesion("Tu sesión expiró. Inicia sesión nuevamente.");
    throw new Error(data.error || "Sesión expirada");
  }
  return { ok: res.ok, status: res.status, data };
}

function cambiarModoAuth(modo) {
  estado.modoAuth = modo;
  el.tabLogin.classList.toggle("active", modo === "login");
  el.tabRegistro.classList.toggle("active", modo === "registro");
  el.authSubmit.textContent = modo === "login" ? "Entrar al panel" : "Registrar y entrar";
  el.authError.classList.add("hidden");
}

function cambiarSeccion(seccion) {
  document.querySelectorAll(".panel-section").forEach((s) => s.classList.add("hidden"));
  document.getElementById(`sec-${seccion}`).classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === seccion);
  });

  el.mobileDrawer.classList.add("hidden");
  el.btnMobileMenu.setAttribute("aria-expanded", "false");
}

function cerrarSesion(mensaje = "Sesión cerrada.") {
  estado.token = null;
  estado.usuario = null;
  el.dashboardView.classList.add("hidden");
  el.authView.classList.remove("hidden");
  el.authPassword.value = "";
  mostrarToast(mensaje);
}

async function cargarDatosPanel() {
  try {
    const [ing, al, con, rec] = await Promise.all([
      apiFetch("/api/ingredientes"),
      apiFetch("/api/alertas"),
      apiFetch("/api/consumos"),
      apiFetch("/api/recetas"),
    ]);

    if (ing.data.ok) estado.ingredientes = ing.data.ingredientes;
    if (al.data.ok) estado.alertas = al.data.alertas;
    if (con.data.ok) estado.consumos = con.data.consumos;
    if (rec.data.ok) estado.recetas = rec.data.recetas;

    renderInventario();
    renderSelectConsumos();
    renderConsumos();
    renderRecetas();
  } catch (err) {
    mostrarToast(err.message || "Error al cargar los datos.", "error");
  }
}

function renderInventario() {
  const total = estado.ingredientes.length;
  const totalAlertas = estado.alertas.length;
  const costoSum = estado.ingredientes.reduce((acc, i) => acc + Number(i.costo || 0), 0);

  el.kpiTotal.textContent = String(total);
  el.kpiAlertas.textContent = String(totalAlertas);
  el.kpiCosto.textContent = `$${costoSum.toFixed(2)}`;

  if (totalAlertas > 0) {
    el.navAlertCount.textContent = String(totalAlertas);
    el.navAlertCount.classList.remove("hidden");
    el.alertasBanner.classList.remove("hidden");
    el.alertasTitulo.textContent = `Existencias bajas en ${totalAlertas} ingrediente(s)`;
    el.alertasDetalle.textContent = estado.alertas
      .map((a) => `${a.nombre} (${a.cantidadTexto})`)
      .join(" · ");
  } else {
    el.navAlertCount.classList.add("hidden");
    el.alertasBanner.classList.add("hidden");
  }

  const base = estado.filtroInventario === "alertas" ? estado.alertas : estado.ingredientes;
  const term = estado.busquedaInventario.trim().toLowerCase();
  const filtrados = term ? base.filter((i) => i.nombre.toLowerCase().includes(term)) : base;

  el.tbodyInventario.innerHTML = "";
  if (filtrados.length === 0) {
    el.emptyInventario.classList.remove("hidden");
    return;
  }
  el.emptyInventario.classList.add("hidden");

  filtrados.forEach((item) => {
    const tr = document.createElement("tr");
    if (item.bajoStock) tr.className = "row-alert";

    const tdNombre = document.createElement("td");
    tdNombre.style.textTransform = "capitalize";
    tdNombre.textContent = `${item.nombre} (${item.unidad})`;

    const tdCant = document.createElement("td");
    tdCant.className = "num-col mono";
    tdCant.textContent = item.cantidadTexto;

    const tdMin = document.createElement("td");
    tdMin.className = "num-col mono";
    tdMin.textContent = item.minimoTexto;

    const tdCosto = document.createElement("td");
    tdCosto.className = "num-col mono";
    tdCosto.textContent = item.costoTexto;

    const tdEstado = document.createElement("td");
    if (item.bajoStock) {
      tdEstado.innerHTML = `<span class="stock-alert-label">Stock bajo</span>`;
    } else {
      tdEstado.textContent = "Disponible";
    }

    tr.append(tdNombre, tdCant, tdMin, tdCosto, tdEstado);
    el.tbodyInventario.appendChild(tr);
  });
}

function renderSelectConsumos() {
  const actual = el.consNombre.value;
  el.consNombre.innerHTML = '<option value="">Selecciona un ingrediente...</option>';
  estado.ingredientes.forEach((ing) => {
    const opt = document.createElement("option");
    opt.value = ing.nombre;
    opt.textContent = `${ing.nombre} (${ing.cantidadTexto} disponible)`;
    el.consNombre.appendChild(opt);
  });
  if (actual) el.consNombre.value = actual;
}

function renderConsumos() {
  el.consumosCount.textContent = `${estado.consumos.length} registros`;
  el.tbodyConsumos.innerHTML = "";

  if (estado.consumos.length === 0) {
    el.emptyConsumos.classList.remove("hidden");
    return;
  }
  el.emptyConsumos.classList.add("hidden");

  estado.consumos.forEach((c) => {
    const tr = document.createElement("tr");

    const tdFecha = document.createElement("td");
    tdFecha.className = "mono";
    tdFecha.textContent = c.fecha;

    const tdNombre = document.createElement("td");
    tdNombre.style.textTransform = "capitalize";
    tdNombre.textContent = c.nombre;

    const tdCant = document.createElement("td");
    tdCant.className = "num-col mono accent-text";
    tdCant.textContent = `-${c.cantidadTexto}`;

    tr.append(tdFecha, tdNombre, tdCant);
    el.tbodyConsumos.appendChild(tr);
  });
}

function renderRecetas() {
  el.gridRecetas.innerHTML = "";
  if (estado.recetas.length === 0) {
    el.emptyRecetas.classList.remove("hidden");
    return;
  }
  el.emptyRecetas.classList.add("hidden");

  estado.recetas.forEach((receta) => {
    const card = document.createElement("article");
    card.className = "recipe-card";

    const index = document.createElement("p");
    index.className = "recipe-index";
    index.textContent = `Receta ${String(receta.id).padStart(2, "0")}`;

    const h3 = document.createElement("h3");
    h3.textContent = receta.titulo;

    const linesDiv = document.createElement("div");
    linesDiv.className = "recipe-lines";
    receta.lineas.forEach((linea) => {
      const p = document.createElement("p");
      p.textContent = linea;
      linesDiv.appendChild(p);
    });

    card.append(index, h3, linesDiv);
    el.gridRecetas.appendChild(card);
  });
}

// Eventos de Autenticación
el.tabLogin.addEventListener("click", () => cambiarModoAuth("login"));
el.tabRegistro.addEventListener("click", () => cambiarModoAuth("registro"));

el.authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  el.authError.classList.add("hidden");

  const usuario = el.authUsuario.value.trim();
  const password = el.authPassword.value.trim();

  if (!usuario || !password) {
    el.authError.textContent = "Completa usuario y contraseña.";
    el.authError.classList.remove("hidden");
    return;
  }

  try {
    if (estado.modoAuth === "registro") {
      const reg = await apiFetch("/api/registrar", {
        method: "POST",
        body: JSON.stringify({ usuario, contraseña: password }),
      });
      if (!reg.ok || !reg.data.ok) {
        el.authError.textContent = reg.data.error || "Error al registrar usuario.";
        el.authError.classList.remove("hidden");
        return;
      }
      mostrarToast("Usuario registrado correctamente.");
    }

    const login = await apiFetch("/api/login", {
      method: "POST",
      body: JSON.stringify({ usuario, contraseña: password }),
    });
    if (!login.ok || !login.data.ok) {
      el.authError.textContent = login.data.error || "Usuario o contraseña incorrectos.";
      el.authError.classList.remove("hidden");
      return;
    }

    estado.token = login.data.token;
    estado.usuario = login.data.usuario;
    el.sidebarUser.textContent = `Hola, ${estado.usuario}`;
    el.consFecha.value = fechaHoyDDMMYYYY();

    el.authView.classList.add("hidden");
    el.dashboardView.classList.remove("hidden");
    cambiarSeccion("inventario");
    await cargarDatosPanel();
    mostrarToast(`Bienvenido, ${estado.usuario}.`);
  } catch {
    el.authError.textContent = "No fue posible conectar con el servidor Flask.";
    el.authError.classList.remove("hidden");
  }
});

// Navegación del panel
document.querySelectorAll(".nav-link").forEach((btn) => {
  btn.addEventListener("click", () => cambiarSeccion(btn.dataset.section));
});

document.getElementById("btn-goto-registrar").addEventListener("click", () => cambiarSeccion("registrar"));
document.getElementById("btn-recetas-inventario").addEventListener("click", () => cambiarSeccion("inventario"));

el.btnMobileMenu.addEventListener("click", () => {
  const abierto = !el.mobileDrawer.classList.contains("hidden");
  el.mobileDrawer.classList.toggle("hidden", abierto);
  el.btnMobileMenu.setAttribute("aria-expanded", String(!abierto));
});

el.btnLogout.addEventListener("click", () => cerrarSesion());
el.btnLogoutMobile.addEventListener("click", () => cerrarSesion());

// Filtros de Inventario
el.searchInventario.addEventListener("input", (e) => {
  estado.busquedaInventario = e.target.value;
  renderInventario();
});

el.filterTodos.addEventListener("click", () => {
  estado.filtroInventario = "todos";
  el.filterTodos.classList.add("active");
  el.filterAlertas.classList.remove("active");
  el.btnToggleAlertas.textContent = "Filtrar alertas";
  renderInventario();
});

el.filterAlertas.addEventListener("click", () => {
  estado.filtroInventario = "alertas";
  el.filterAlertas.classList.add("active");
  el.filterTodos.classList.remove("active");
  el.btnToggleAlertas.textContent = "Ver todo";
  renderInventario();
});

el.btnToggleAlertas.addEventListener("click", () => {
  if (estado.filtroInventario === "alertas") {
    el.filterTodos.click();
  } else {
    el.filterAlertas.click();
  }
});

// Registro de Ingrediente
el.formIngrediente.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    nombre: el.ingNombre.value.trim(),
    unidad: el.ingUnidad.value,
    cantidad: Number(el.ingCantidad.value),
    minimo: Number(el.ingMinimo.value),
    costo: Number(el.ingCosto.value),
  };

  try {
    const res = await apiFetch("/api/ingredientes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.ok || !res.data.ok) {
      mostrarToast(res.data.error || "Error al guardar ingrediente.", "error");
      return;
    }

    mostrarToast(res.data.mensaje);
    el.formIngrediente.reset();
    await cargarDatosPanel();
  } catch {
    mostrarToast("Error de conexión con el servidor.", "error");
  }
});

// Registro de Consumo
el.formConsumo.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    nombre: el.consNombre.value,
    cantidad: Number(el.consCantidad.value),
    fecha: el.consFecha.value.trim() || fechaHoyDDMMYYYY(),
  };

  try {
    const res = await apiFetch("/api/consumos", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.ok || !res.data.ok) {
      mostrarToast(res.data.error || "No se pudo registrar el consumo.", "error");
      return;
    }

    mostrarToast(res.data.mensaje);
    el.consCantidad.value = "";
    await cargarDatosPanel();
  } catch {
    mostrarToast("Error de conexión con el servidor.", "error");
  }
});
