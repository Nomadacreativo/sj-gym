import logoDemo from "../assets/logo.png"

const STORAGE_KEY = "sistema_gimnasio_demo_state_v2"

function crearAvatarSvg(iniciales, colorFondo) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${colorFondo}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="48" font-weight="700">${iniciales}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function formatearFechaHora(date) {
  const pad = n => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function formatearSoloFecha(date) {
  const pad = n => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function diasDespues(base, dias) {
  const d = new Date(base.getTime())
  d.setDate(d.getDate() + dias)
  return d
}

function crearEstadoInicial() {
  const ahora = new Date()
  const anio = ahora.getFullYear()
  const haceUnDia = diasDespues(ahora, -1)
  const haceDosDias = diasDespues(ahora, -2)
  const haceTresDias = diasDespues(ahora, -3)
  const haceDiezDias = diasDespues(ahora, -10)
  const haceCuarentaDias = diasDespues(ahora, -40)

  const usuarios = [
    { id: 1, usuario: "admin", nombre: "Carlos Mendoza", telefono: "555-101-2020", password: "admin1234567" },
    { id: 2, usuario: "recepcion", nombre: "Laura Sánchez", telefono: "555-303-4040", password: "recepcion1234" },
  ]

  const membresias = [
    { id: 1, nombre: "Mensual Básica", duracion: 30, precio: 550 },
    { id: 2, nombre: "Trimestral Pro", duracion: 90, precio: 1450 },
    { id: 3, nombre: "Anual VIP", duracion: 365, precio: 5200 },
    { id: 4, nombre: "Semanal Express", duracion: 7, precio: 200 },
  ]

  const miembros = [
    {
      id: 1,
      matricula: `${anio}-1`,
      nombre: "Ana Sofía Ramírez",
      telefono: "555-234-5678",
      direccion: "Av. Reforma 120, Col. Centro",
      edad: 27,
      sufreEnfermedad: "No",
      tieneSeguro: "Sí",
      enfermedad: "",
      institucion: "IMSS",
      nombreContacto: "Jorge Ramírez",
      telefonoContacto: "555-876-5432",
      imagen: crearAvatarSvg("AR", "#1E88E5"),
      estado: "ACTIVO",
      idMembresia: 2,
      fechaInicio: formatearFechaHora(haceDiezDias),
      fechaFin: formatearFechaHora(diasDespues(haceDiezDias, 90)),
      fechaRegistro: formatearFechaHora(haceCuarentaDias),
    },
    {
      id: 2,
      matricula: `${anio}-2`,
      nombre: "Luis Fernando Torres",
      telefono: "555-345-6789",
      direccion: "Calle Juárez 45, Col. Norte",
      edad: 32,
      sufreEnfermedad: "No",
      tieneSeguro: "Sí",
      enfermedad: "",
      institucion: "Particular",
      nombreContacto: "María Torres",
      telefonoContacto: "555-765-4321",
      imagen: crearAvatarSvg("LT", "#43A047"),
      estado: "ACTIVO",
      idMembresia: 3,
      fechaInicio: formatearFechaHora(haceTresDias),
      fechaFin: formatearFechaHora(diasDespues(haceTresDias, 365)),
      fechaRegistro: formatearFechaHora(haceDiezDias),
    },
    {
      id: 3,
      matricula: `${anio}-3`,
      nombre: "Valeria Morales",
      telefono: "555-456-7890",
      direccion: "Blvd. Hidalgo 88, Col. Sur",
      edad: 24,
      sufreEnfermedad: "No",
      tieneSeguro: "No",
      enfermedad: "",
      institucion: "",
      nombreContacto: "Elena Morales",
      telefonoContacto: "555-654-3210",
      imagen: crearAvatarSvg("VM", "#8E24AA"),
      estado: "VENCIDO",
      idMembresia: 1,
      fechaInicio: formatearFechaHora(haceCuarentaDias),
      fechaFin: formatearFechaHora(diasDespues(haceCuarentaDias, 30)),
      fechaRegistro: formatearFechaHora(haceCuarentaDias),
    },
    {
      id: 4,
      matricula: `${anio}-4`,
      nombre: "Diego Herrera",
      telefono: "555-567-8901",
      direccion: "Calle Morelos 210, Col. Jardines",
      edad: 29,
      sufreEnfermedad: "No",
      tieneSeguro: "Sí",
      enfermedad: "",
      institucion: "ISSSTE",
      nombreContacto: "Pedro Herrera",
      telefonoContacto: "555-543-2109",
      imagen: crearAvatarSvg("DH", "#FB8C00"),
      estado: "ACTIVO",
      idMembresia: 1,
      fechaInicio: formatearFechaHora(haceDosDias),
      fechaFin: formatearFechaHora(diasDespues(haceDosDias, 30)),
      fechaRegistro: formatearFechaHora(haceDiezDias),
    },
  ]

  const hora = (base, h, m = 15) => {
    const d = new Date(base.getTime())
    d.setHours(h, m, 0, 0)
    return formatearFechaHora(d)
  }

  const pagos = [
    { id: 1, matricula: `${anio}-1`, idMembresia: 2, idUsuario: 1, fecha: hora(ahora, 9, 20), monto: 1450 },
    { id: 2, matricula: `${anio}-2`, idMembresia: 3, idUsuario: 1, fecha: hora(haceUnDia, 11, 10), monto: 5200 },
    { id: 3, matricula: `${anio}-4`, idMembresia: 1, idUsuario: 2, fecha: hora(haceDosDias, 17, 45), monto: 550 },
    { id: 4, matricula: "0", idMembresia: 0, idUsuario: 2, fecha: hora(ahora, 12, 30), monto: 80 },
    { id: 5, matricula: `${anio}-3`, idMembresia: 1, idUsuario: 1, fecha: hora(haceTresDias, 18, 5), monto: 550 },
  ]

  const visitas = [
    { id: 1, idMiembro: 1, idUsuario: 1, idMembresia: 2, fecha: hora(ahora, 8, 15) },
    { id: 2, idMiembro: 2, idUsuario: 1, idMembresia: 3, fecha: hora(ahora, 10, 30) },
    { id: 3, idMiembro: 4, idUsuario: 2, idMembresia: 1, fecha: hora(ahora, 12, 10) },
    { id: 4, idMiembro: null, idUsuario: 2, idMembresia: null, fecha: hora(ahora, 12, 30) },
    { id: 5, idMiembro: 1, idUsuario: 1, idMembresia: 2, fecha: hora(haceUnDia, 9, 0) },
    { id: 6, idMiembro: 2, idUsuario: 2, idMembresia: 3, fecha: hora(haceUnDia, 18, 20) },
    { id: 7, idMiembro: 4, idUsuario: 1, idMembresia: 1, fecha: hora(haceDosDias, 17, 45) },
  ]

  return {
    sesion: {
      idUsuario: 1,
      nombreUsuario: "admin",
      requiereCambio: false,
    },
    ajustes: {
      nombre: "SJ GYM",
      telefono: "555-800-9000",
      direccion: "Av. Universidad 450, Local 4",
      logo: logoDemo,
    },
    usuarios,
    membresias,
    miembros,
    pagos,
    visitas,
  }
}

function cargarEstado() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch (_) {}
  const inicial = crearEstadoInicial()
  guardarEstado(inicial)
  return inicial
}

function guardarEstado(estado) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(estado))
  } catch (_) {}
}

function obtenerSemana(date) {
  const inicio = new Date(date.getFullYear(), 0, 1)
  const dias = Math.floor((date - inicio) / 86400000)
  return `${date.getFullYear()}-${Math.floor((dias + inicio.getDay()) / 7)}`
}

function parseFecha(str) {
  return new Date(str.replace(" ", "T"))
}

function enRango(fechaStr, filtros) {
  const soloFecha = fechaStr.slice(0, 10)
  const hoy = formatearSoloFecha(new Date())
  const inicio = (filtros && filtros.fechaInicio) || hoy
  const fin = (filtros && filtros.fechaFin) || hoy
  return soloFecha >= inicio && soloFecha <= fin
}

function calcularEstadisticas(lista, campoMonto, idUsuario) {
  const hoy = formatearSoloFecha(new Date())
  const ahora = new Date()
  const semanaActual = obtenerSemana(ahora)
  const mesActual = ahora.getMonth()
  const anioActual = ahora.getFullYear()

  const filtrados = idUsuario
    ? lista.filter(item => Number(item.idUsuario) === Number(idUsuario))
    : lista

  const sumar = arr =>
    campoMonto
      ? arr.reduce((acc, item) => acc + Number(item[campoMonto] || 0), 0)
      : arr.length

  return {
    total: sumar(filtrados),
    hoy: sumar(filtrados.filter(i => i.fecha.slice(0, 10) === hoy)),
    semana: sumar(filtrados.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual)),
    mes: sumar(
      filtrados.filter(i => {
        const d = parseFecha(i.fecha)
        return d.getMonth() === mesActual && d.getFullYear() === anioActual
      })
    ),
  }
}

function agrupar(items, claveFn, valorFn) {
  const mapa = new Map()
  for (const item of items) {
    const clave = claveFn(item)
    mapa.set(clave, (mapa.get(clave) || 0) + valorFn(item))
  }
  return Array.from(mapa.entries())
}

function siguienteId(lista) {
  return lista.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1
}

function enriquecerMiembro(miembro, membresias) {
  const m = membresias.find(x => Number(x.id) === Number(miembro.idMembresia))
  const vencido = miembro.fechaFin && parseFecha(miembro.fechaFin) < new Date()
  return {
    ...miembro,
    estado: miembro.fechaFin ? (vencido ? "VENCIDO" : "ACTIVO") : miembro.estado || "SIN MEMBRESÍA",
    membresia: m ? m.nombre : "",
  }
}

function handleUsuarios(estado, payload) {
  switch (payload.metodo) {
    case "estado_sesion":
      return {
        configuracionInicial: estado.usuarios.length === 0,
        usuario: estado.sesion
          ? {
              nombreUsuario: estado.sesion.nombreUsuario,
              idUsuario: estado.sesion.idUsuario,
            }
          : null,
        requiereCambio: Boolean(estado.sesion && estado.sesion.requiereCambio),
      }

    case "configurar_inicial": {
      const nuevo = {
        id: siguienteId(estado.usuarios),
        usuario: payload.usuario.usuario.trim(),
        nombre: payload.usuario.nombre.trim(),
        telefono: payload.usuario.telefono.trim(),
        password: payload.usuario.password,
      }
      estado.usuarios.push(nuevo)
      estado.sesion = {
        idUsuario: nuevo.id,
        nombreUsuario: nuevo.usuario,
        requiereCambio: false,
      }
      guardarEstado(estado)
      return {
        resultado: true,
        datos: { nombreUsuario: nuevo.usuario, idUsuario: nuevo.id },
      }
    }

    case "login": {
      const credenciales = payload.usuario || {}
      const encontrado = estado.usuarios.find(
        u => u.usuario === credenciales.usuario && u.password === credenciales.password
      )
      if (!encontrado) {
        return { resultado: false }
      }
      estado.sesion = {
        idUsuario: encontrado.id,
        nombreUsuario: encontrado.usuario,
        requiereCambio: false,
      }
      guardarEstado(estado)
      return {
        resultado: true,
        datos: { nombreUsuario: encontrado.usuario, idUsuario: encontrado.id },
      }
    }

    case "logout":
      estado.sesion = null
      guardarEstado(estado)
      return true

    case "verifica_pass": {
      const actual = estado.usuarios.find(u => u.id === estado.sesion?.idUsuario)
      return Boolean(actual && actual.password === payload.password)
    }

    case "cambiar_pass": {
      const actual = estado.usuarios.find(u => u.id === estado.sesion?.idUsuario)
      if (!actual || actual.password !== payload.passwordActual) return false
      actual.password = payload.passwordNueva
      estado.sesion = null
      guardarEstado(estado)
      return true
    }

    case "registrar": {
      const u = payload.usuario
      if (estado.usuarios.some(x => x.usuario === u.usuario.trim())) {
        throw new Error("El nombre de usuario ya está registrado")
      }
      estado.usuarios.push({
        id: siguienteId(estado.usuarios),
        usuario: u.usuario.trim(),
        nombre: u.nombre.trim(),
        telefono: u.telefono.trim(),
        password: u.password,
      })
      guardarEstado(estado)
      return true
    }

    case "get":
      return estado.usuarios.map(({ id, usuario, nombre, telefono }) => ({
        id,
        usuario,
        nombre,
        telefono,
      }))

    case "delete": {
      if (estado.usuarios.length <= 1 || Number(payload.id) === Number(estado.sesion?.idUsuario)) {
        return false
      }
      estado.usuarios = estado.usuarios.filter(u => Number(u.id) !== Number(payload.id))
      guardarEstado(estado)
      return true
    }

    case "put": {
      const idx = estado.usuarios.findIndex(u => Number(u.id) === Number(payload.usuario.id))
      if (idx === -1) return false
      estado.usuarios[idx] = { ...estado.usuarios[idx], ...payload.usuario }
      guardarEstado(estado)
      return true
    }

    case "un_usuario": {
      const u = estado.usuarios.find(x => Number(x.id) === Number(payload.id))
      if (!u) return null
      return { id: u.id, usuario: u.usuario, nombre: u.nombre, telefono: u.telefono }
    }

    case "informacion_perfil": {
      const idUsuario = estado.sesion?.idUsuario || 1
      const v = calcularEstadisticas(estado.visitas, null, idUsuario)
      const p = calcularEstadisticas(estado.pagos, "monto", idUsuario)
      return {
        datosVisitas: {
          totalVisitas: v.total,
          visitasHoy: v.hoy,
          visitasSemana: v.semana,
          visitasMes: v.mes,
        },
        datosPagos: {
          totalPagos: p.total,
          pagosHoy: p.hoy,
          pagosSemana: p.semana,
          pagosMes: p.mes,
        },
      }
    }

    default:
      throw new Error("Operación no válida")
  }
}

function handleAjustes(estado, payload) {
  switch (payload.metodo) {
    case "obtener":
      return { ...estado.ajustes }
    case "registrar":
      estado.ajustes = {
        ...estado.ajustes,
        ...payload.ajustes,
        logo: payload.ajustes.logo || estado.ajustes.logo,
      }
      guardarEstado(estado)
      return true
    default:
      throw new Error("Operación no válida")
  }
}

function handleInicio(estado, payload) {
  if (payload.metodo !== "obtener") throw new Error("Operación no válida")

  const v = calcularEstadisticas(estado.visitas, null)
  const p = calcularEstadisticas(estado.pagos, "monto")
  const ahora = new Date()
  const semanaActual = obtenerSemana(ahora)
  const mesActual = ahora.getMonth()
  const anioActual = ahora.getFullYear()

  const visitasHora = agrupar(
    estado.visitas,
    item => `${String(parseFecha(item.fecha).getHours()).padStart(2, "0")}hrs`,
    () => 1
  )
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hora, numeroVisitas]) => ({ hora, numeroVisitas }))

  const visitasSemana = agrupar(
    estado.visitas.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual),
    item => parseFecha(item.fecha).getDay() + 1,
    () => 1
  )
    .sort((a, b) => a[0] - b[0])
    .map(([numeroDia, numeroVisitas]) => ({ dia: "", numeroDia, numeroVisitas }))

  const visitasMes = agrupar(
    estado.visitas.filter(i => {
      const d = parseFecha(i.fecha)
      return d.getMonth() === mesActual && d.getFullYear() === anioActual
    }),
    item => parseFecha(item.fecha).getDate(),
    () => 1
  )
    .sort((a, b) => a[0] - b[0])
    .map(([dia, numeroVisitas]) => ({ dia, numeroVisitas }))

  const pagosSemana = agrupar(
    estado.pagos.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual),
    item => parseFecha(item.fecha).getDay() + 1,
    item => Number(item.monto)
  )
    .sort((a, b) => a[0] - b[0])
    .map(([numeroDia, total]) => ({ dia: "", numeroDia, total }))

  const pagosMes = agrupar(
    estado.pagos.filter(i => {
      const d = parseFecha(i.fecha)
      return d.getMonth() === mesActual && d.getFullYear() === anioActual
    }),
    item => parseFecha(item.fecha).getDate(),
    item => Number(item.monto)
  )
    .sort((a, b) => a[0] - b[0])
    .map(([dia, total]) => ({ dia, total }))

  const pagosMeses = agrupar(
    estado.pagos.filter(i => parseFecha(i.fecha).getFullYear() === anioActual),
    item => parseFecha(item.fecha).getMonth() + 1,
    item => Number(item.monto)
  )
    .sort((a, b) => a[0] - b[0])
    .map(([mes, total]) => ({ mes, total }))

  return {
    datosVisitas: {
      totalVisitas: v.total,
      visitasHoy: v.hoy,
      visitasSemana: v.semana,
      visitasMes: v.mes,
    },
    datosPagos: {
      totalPagos: p.total,
      pagosHoy: p.hoy,
      pagosSemana: p.semana,
      pagosMes: p.mes,
    },
    visitasHora,
    visitasSemana,
    visitasMes,
    pagosSemana,
    pagosMes,
    pagosMeses,
  }
}

function handleMembresias(estado, payload) {
  switch (payload.metodo) {
    case "get":
      return [...estado.membresias]
    case "post":
      estado.membresias.push({
        id: siguienteId(estado.membresias),
        nombre: payload.membresia.nombre,
        duracion: Number(payload.membresia.duracion),
        precio: Number(payload.membresia.precio),
      })
      guardarEstado(estado)
      return true
    case "put": {
      const idx = estado.membresias.findIndex(m => Number(m.id) === Number(payload.membresia.id))
      if (idx === -1) return false
      estado.membresias[idx] = {
        ...estado.membresias[idx],
        nombre: payload.membresia.nombre,
        duracion: Number(payload.membresia.duracion),
        precio: Number(payload.membresia.precio),
      }
      guardarEstado(estado)
      return true
    }
    case "delete":
      estado.membresias = estado.membresias.filter(m => Number(m.id) !== Number(payload.id))
      guardarEstado(estado)
      return true
    default:
      throw new Error("Operación no válida")
  }
}

function handleMiembros(estado, payload) {
  switch (payload.metodo) {
    case "get":
      return estado.miembros.map(m => enriquecerMiembro(m, estado.membresias))

    case "registrar": {
      const id = siguienteId(estado.miembros)
      const matricula = `${new Date().getFullYear()}-${id}`
      const iniciales = (payload.miembro.nombre || "M")
        .split(/\s+/)
        .slice(0, 2)
        .map(p => p[0] || "")
        .join("")
        .toUpperCase()
      estado.miembros.push({
        ...payload.miembro,
        id,
        matricula,
        imagen: payload.miembro.imagen || crearAvatarSvg(iniciales || "M", "#1976D2"),
        estado: "SIN MEMBRESÍA",
        idMembresia: null,
        fechaInicio: null,
        fechaFin: null,
        fechaRegistro: formatearFechaHora(new Date()),
      })
      guardarEstado(estado)
      return matricula
    }

    case "eliminar":
      estado.miembros = estado.miembros.filter(m => Number(m.id) !== Number(payload.id))
      guardarEstado(estado)
      return true

    case "editar": {
      const idx = estado.miembros.findIndex(m => Number(m.id) === Number(payload.miembro.id))
      if (idx === -1) return false
      estado.miembros[idx] = {
        ...estado.miembros[idx],
        ...payload.miembro,
        imagen: payload.miembro.imagen || estado.miembros[idx].imagen,
      }
      guardarEstado(estado)
      return true
    }

    case "pagar": {
      const { matricula, idMembresia } = payload.pago || {}
      const miembro = estado.miembros.find(m => m.matricula === matricula)
      const membresia = estado.membresias.find(m => Number(m.id) === Number(idMembresia))
      if (!miembro || !membresia) {
        throw new Error("Selecciona un miembro y una membresía válida")
      }
      const ahora = new Date()
      const fecha = formatearFechaHora(ahora)
      estado.pagos.push({
        id: siguienteId(estado.pagos),
        matricula,
        idMembresia: membresia.id,
        idUsuario: estado.sesion?.idUsuario || 1,
        fecha,
        monto: Number(membresia.precio),
      })
      miembro.idMembresia = membresia.id
      miembro.estado = "ACTIVO"
      miembro.fechaInicio = fecha
      miembro.fechaFin = formatearFechaHora(diasDespues(ahora, Number(membresia.duracion)))
      guardarEstado(estado)
      return true
    }

    case "obtener_nombre_matricula": {
      const q = String(payload.busqueda || "").toLowerCase()
      return estado.miembros
        .filter(
          m =>
            m.nombre.toLowerCase().includes(q) ||
            String(m.matricula).toLowerCase().includes(q)
        )
        .map(m => enriquecerMiembro(m, estado.membresias))
    }

    case "obtener_imagen": {
      const miembro = estado.miembros.find(m => m.matricula === payload.matricula)
      return { imagen: miembro ? miembro.imagen : crearAvatarSvg("GM", "#4682b4") }
    }

    case "obtener_id": {
      const miembro = estado.miembros.find(m => Number(m.id) === Number(payload.id))
      return miembro ? { ...miembro } : null
    }

    default:
      throw new Error("Operación no válida")
  }
}

function handlePagos(estado, payload) {
  if (payload.metodo !== "obtener") throw new Error("Operación no válida")

  const filtrados = estado.pagos.filter(p => enRango(p.fecha, payload.filtros))
  const pagos = filtrados.map(p => {
    const miembro = estado.miembros.find(m => m.matricula === p.matricula)
    const membresia = estado.membresias.find(m => Number(m.id) === Number(p.idMembresia))
    const usuario = estado.usuarios.find(u => Number(u.id) === Number(p.idUsuario))
    return {
      fecha: p.fecha,
      monto: Number(p.monto),
      nombre: miembro ? miembro.nombre : "Visita regular",
      imagen: miembro ? miembro.imagen : crearAvatarSvg("VR", "#607D8B"),
      matricula: miembro ? miembro.matricula : "N/A",
      usuario: usuario ? usuario.usuario : "admin",
      membresia: membresia ? membresia.nombre : "VISITA REGULAR",
    }
  })

  const totalPagos = filtrados.reduce((acc, p) => acc + Number(p.monto), 0)

  const totalesMembresias = agrupar(
    filtrados,
    p => {
      const m = estado.membresias.find(x => Number(x.id) === Number(p.idMembresia))
      return m ? m.nombre : "Visitas regular"
    },
    p => Number(p.monto)
  )
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => b.total - a.total)

  const totalesUsuario = agrupar(
    filtrados,
    p => {
      const u = estado.usuarios.find(x => Number(x.id) === Number(p.idUsuario))
      return u ? u.usuario : "admin"
    },
    p => Number(p.monto)
  )
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => b.total - a.total)

  const porMiembroMap = new Map()
  for (const p of filtrados) {
    const m = estado.miembros.find(x => x.matricula === p.matricula)
    if (!m) continue
    const prev = porMiembroMap.get(m.matricula) || {
      nombre: m.nombre,
      matricula: m.matricula,
      imagen: m.imagen,
      total: 0,
    }
    prev.total += Number(p.monto)
    porMiembroMap.set(m.matricula, prev)
  }
  const totalesMiembros = Array.from(porMiembroMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)

  return {
    totalPagos,
    pagos,
    totalesMembresias,
    totalesUsuario,
    totalesMiembros,
  }
}

function handleVisitas(estado, payload) {
  switch (payload.metodo) {
    case "registrar":
      estado.visitas.push({
        id: siguienteId(estado.visitas),
        idMiembro: payload.visita.idMiembro,
        idUsuario: estado.sesion?.idUsuario || 1,
        idMembresia: payload.visita.idMembresia,
        fecha: formatearFechaHora(new Date()),
      })
      guardarEstado(estado)
      return true

    case "registrar_regular": {
      const monto = Number(payload.visita?.pago)
      if (!monto || monto <= 0 || monto > 999.99) {
        throw new Error("El monto de la visita no es válido")
      }
      const fecha = formatearFechaHora(new Date())
      const idUsuario = estado.sesion?.idUsuario || 1
      estado.visitas.push({
        id: siguienteId(estado.visitas),
        idMiembro: null,
        idUsuario,
        idMembresia: null,
        fecha,
      })
      estado.pagos.push({
        id: siguienteId(estado.pagos),
        matricula: "0",
        idMembresia: 0,
        idUsuario,
        fecha,
        monto,
      })
      guardarEstado(estado)
      return true
    }

    case "obtener": {
      const filtradas = estado.visitas.filter(v => enRango(v.fecha, payload.filtros))
      const visitas = filtradas.map(v => {
        const miembro = estado.miembros.find(m => Number(m.id) === Number(v.idMiembro))
        const membresia = estado.membresias.find(m => Number(m.id) === Number(v.idMembresia))
        const usuario = estado.usuarios.find(u => Number(u.id) === Number(v.idUsuario))
        return {
          fecha: v.fecha,
          nombre: miembro ? miembro.nombre : "Visita regular",
          imagen: miembro ? miembro.imagen : crearAvatarSvg("VR", "#607D8B"),
          matricula: miembro ? miembro.matricula : "N/A",
          usuario: usuario ? usuario.usuario : "admin",
          membresia: membresia ? membresia.nombre : "VISITA REGULAR",
        }
      })

      const totalesMembresias = agrupar(
        filtradas,
        v => {
          const m = estado.membresias.find(x => Number(x.id) === Number(v.idMembresia))
          return m ? m.nombre : "Visitas regular"
        },
        () => 1
      )
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total)

      const totalesUsuarios = agrupar(
        filtradas,
        v => {
          const u = estado.usuarios.find(x => Number(x.id) === Number(v.idUsuario))
          return u ? u.usuario : "admin"
        },
        () => 1
      )
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total)

      const porMiembroMap = new Map()
      for (const v of filtradas) {
        const m = estado.miembros.find(x => Number(x.id) === Number(v.idMiembro))
        if (!m) continue
        const prev = porMiembroMap.get(m.id) || {
          nombre: m.nombre,
          matricula: m.matricula,
          imagen: m.imagen,
          total: 0,
        }
        prev.total += 1
        porMiembroMap.set(m.id, prev)
      }
      const totalesMiembros = Array.from(porMiembroMap.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 5)

      return {
        visitas,
        totalesMembresias,
        totalesUsuarios,
        totalesMiembros,
      }
    }

    default:
      throw new Error("Operación no válida")
  }
}

export async function ejecutarMockApi(datos, ruta) {
  const estado = cargarEstado()
  const endpoint = String(ruta).replace(/^\/+/, "")

  switch (endpoint) {
    case "usuarios.php":
      return handleUsuarios(estado, datos)
    case "ajustes.php":
      return handleAjustes(estado, datos)
    case "inicio.php":
      return handleInicio(estado, datos)
    case "membresias.php":
      return handleMembresias(estado, datos)
    case "miembros.php":
      return handleMiembros(estado, datos)
    case "pagos.php":
      return handlePagos(estado, datos)
    case "visitas.php":
      return handleVisitas(estado, datos)
    default:
      throw new Error(`Endpoint no soportado en modo vista previa: ${endpoint}`)
  }
}
