/* =========================================
   ABURAYA - JavaScript general
   - Menu hamburguesa en celular
   - Carrito de compras (se guarda en localStorage)
   - Formulario de reserva
   ========================================= */

// ---------- Menu hamburguesa ----------
const botonMenu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

function cerrarMenu() {
  nav.classList.remove("abierto");
  botonMenu.setAttribute("aria-expanded", "false");
  botonMenu.setAttribute("aria-label", "Abrir menú");
}

if (botonMenu) {
  botonMenu.addEventListener("click", function () {
    const abierto = nav.classList.toggle("abierto");
    botonMenu.setAttribute("aria-expanded", abierto);
    botonMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });

  // Se cierra al elegir una opcion, al tocar Escape o al agrandar la pantalla
  nav.addEventListener("click", function (evento) {
    if (evento.target.closest("a")) cerrarMenu();
  });

  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") cerrarMenu();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 850) cerrarMenu();
  });
}

// ---------- Carrito: funciones para leer y guardar ----------
const CLAVE_CARRITO = "aburaya-carrito";

// Si el navegador bloquea localStorage (modo privado) o el dato esta roto,
// el carrito arranca vacio en vez de romper la pagina
function leerCarrito() {
  try {
    const guardado = localStorage.getItem(CLAVE_CARRITO);
    return guardado ? JSON.parse(guardado) : [];
  } catch (error) {
    return [];
  }
}

function guardarCarrito(carrito) {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
  } catch (error) {
    // Sin localStorage el carrito no se guarda entre paginas, pero la web sigue andando
  }
  actualizarContador();
}

function formatearPrecio(numero) {
  return "$" + numero.toLocaleString("es-AR");
}

// Evita que un texto se interprete como HTML al meterlo con innerHTML
function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// Actualiza el numerito naranja arriba del icono del carrito
function actualizarContador() {
  const contador = document.querySelector(".carrito-contador");
  if (!contador) return;

  let cantidadTotal = 0;
  leerCarrito().forEach(function (item) {
    cantidadTotal += item.cantidad;
  });

  contador.textContent = cantidadTotal;
  contador.style.display = cantidadTotal > 0 ? "flex" : "none";
}

function agregarAlCarrito(id, nombre, precio) {
  const carrito = leerCarrito();
  const existente = carrito.find(function (item) {
    return item.id === id;
  });

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({ id: id, nombre: nombre, precio: precio, cantidad: 1 });
  }

  guardarCarrito(carrito);
}

// ---------- Botones "Agregar al carrito" (paginas del menu) ----------
document.querySelectorAll(".btn-agregar").forEach(function (boton) {
  boton.addEventListener("click", function () {
    agregarAlCarrito(boton.dataset.id, boton.dataset.nombre, Number(boton.dataset.precio));

    // En la pagina del carrito, la tabla se actualiza al momento
    if (contenidoCarrito) mostrarCarrito();

    // Pequeño aviso visual de que se agrego
    boton.textContent = "¡Agregado!";
    boton.classList.add("agregado");
    setTimeout(function () {
      boton.textContent = "Agregar al carrito";
      boton.classList.remove("agregado");
    }, 1200);
  });
});

// ---------- Pagina del carrito ----------
const contenidoCarrito = document.getElementById("carrito-contenido");

function mostrarCarrito() {
  const carrito = leerCarrito();
  const formPedido = document.getElementById("form-pedido");

  if (carrito.length === 0) {
    contenidoCarrito.innerHTML =
      '<p class="carrito-vacio">Tu carrito está vacío. Sumá algo del merch o del <a href="menu.html">menú</a>.</p>';
    formPedido.classList.add("oculto");
    return;
  }

  let filas = "";
  let total = 0;

  carrito.forEach(function (item) {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;

    filas += `
      <tr>
        <td>${escaparHTML(item.nombre)}</td>
        <td>${formatearPrecio(item.precio)}</td>
        <td>
          <div class="cantidad">
            <button type="button" data-accion="restar" data-id="${item.id}" aria-label="Quitar uno">−</button>
            <span>${item.cantidad}</span>
            <button type="button" data-accion="sumar" data-id="${item.id}" aria-label="Agregar uno">+</button>
          </div>
        </td>
        <td>${formatearPrecio(subtotal)}</td>
        <td><button type="button" class="btn-eliminar" data-accion="eliminar" data-id="${item.id}" aria-label="Eliminar ${escaparHTML(item.nombre)}">✕</button></td>
      </tr>`;
  });

  contenidoCarrito.innerHTML = `
    <table class="carrito-tabla">
      <thead>
        <tr><th>Producto</th><th>Precio</th><th>Cantidad</th><th>Subtotal</th><th></th></tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
    <p class="total">Total: <strong>${formatearPrecio(total)}</strong></p>`;

  formPedido.classList.remove("oculto");
}

if (contenidoCarrito) {
  mostrarCarrito();

  // Un solo "escuchador" para todos los botones + / − / ✕ de la tabla
  contenidoCarrito.addEventListener("click", function (evento) {
    const accion = evento.target.dataset.accion;
    const id = evento.target.dataset.id;
    if (!accion) return;

    let carrito = leerCarrito();
    const item = carrito.find(function (p) {
      return p.id === id;
    });

    if (accion === "sumar") item.cantidad++;
    if (accion === "restar") item.cantidad--;
    if (accion === "eliminar" || item.cantidad <= 0) {
      carrito = carrito.filter(function (p) {
        return p.id !== id;
      });
    }

    guardarCarrito(carrito);
    mostrarCarrito();
  });

  // Finalizar compra
  document.getElementById("form-pedido").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const nombre = document.getElementById("pedido-nombre").value.trim();
    const entrega = document.getElementById("pedido-entrega").value;
    const direccion = document.getElementById("pedido-direccion").value.trim();
    const error = document.getElementById("pedido-error");

    if (entrega === "Envío a domicilio" && direccion === "") {
      error.textContent = "Para el envío a domicilio necesitamos tu dirección.";
      document.getElementById("pedido-direccion").focus();
      return;
    }
    error.textContent = "";

    const detalleEntrega = entrega === "Envío a domicilio"
      ? "Te lo llevamos a " + direccion + "."
      : "Podés retirarlo por Arenales 1234.";

    document.getElementById("pedido-mensaje").textContent =
      "Gracias " + nombre + ", recibimos tu pedido. " + detalleEntrega + " Te avisamos cuando esté listo.";
    document.getElementById("pedido-ok").classList.remove("oculto");

    guardarCarrito([]);
    mostrarCarrito();
  });
}

// ---------- Formulario de reserva ----------
const formReserva = document.getElementById("form-reserva");

if (formReserva) {
  const inputFecha = document.getElementById("fecha");

  // No se puede reservar para un dia que ya paso
  const hoy = new Date();
  hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
  inputFecha.min = hoy.toISOString().split("T")[0];

  formReserva.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const error = document.getElementById("reserva-error");

    // El restaurante abre de martes a domingo (el lunes esta cerrado)
    const dia = new Date(inputFecha.value + "T12:00:00").getDay();
    if (dia === 1) {
      error.textContent = "Los lunes estamos cerrados. Elegí otro día, por favor.";
      return;
    }

    // Si reserva para hoy, el horario no puede haber pasado
    const horaElegida = new Date(inputFecha.value + "T" + document.getElementById("hora").value);
    if (horaElegida < new Date()) {
      error.textContent = "Ese horario ya pasó. Elegí uno más tarde.";
      return;
    }
    error.textContent = "";

    const nombre = document.getElementById("nombre").value.trim();
    const personas = document.getElementById("personas").value;
    const hora = document.getElementById("hora").value;
    const fecha = inputFecha.value.split("-").reverse().join("/");
    const experiencia = document.getElementById("experiencia").value;

    document.getElementById("reserva-mensaje").textContent =
      nombre + ", tu mesa para " + personas + " persona(s) quedó reservada el " +
      fecha + " a las " + hora + " hs (" + experiencia + "). ¡Te esperamos!";

    formReserva.classList.add("oculto");
    document.getElementById("reserva-ok").classList.remove("oculto");
  });
}

// Al cargar cualquier pagina se actualiza el contador del carrito
actualizarContador();
