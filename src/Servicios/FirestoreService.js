import { initializeApp, getApps } from "firebase/app"
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword,
} from "firebase/auth"
import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    writeBatch,
    serverTimestamp,
} from "firebase/firestore"
import { db, auth, firebaseApp } from "./firebase"
import GymflowApiService from "./GymflowApiService"
import logoDefault from "../assets/logo.png"

const DEFAULT_GYM_ID = import.meta.env.VITE_GYM_ID || "gym_principal"

function toAuthEmail (usuario) {
    const limpio = String(usuario || "").trim().toLowerCase()
    if (limpio.includes("@")) return limpio
    const slug = limpio.replace(/[^a-z0-9._-]/g, "")
    return `${slug}@gymflow.local`
}

function esperarAuth () {
    return new Promise(resolve => {
        const unsub = onAuthStateChanged(auth, user => {
            unsub()
            resolve(user)
        })
    })
}

function formatearFechaHora (date) {
    const pad = n => String(n).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function formatearSoloFecha (date) {
    const pad = n => String(n).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function diasDespues (base, dias) {
    const d = new Date(base.getTime())
    d.setDate(d.getDate() + dias)
    return d
}

function parseFecha (str) {
    if (!str) return new Date(0)
    return new Date(String(str).replace(" ", "T"))
}

function obtenerSemana (date) {
    const inicio = new Date(date.getFullYear(), 0, 1)
    const dias = Math.floor((date - inicio) / 86400000)
    return `${date.getFullYear()}-${Math.floor((dias + inicio.getDay()) / 7)}`
}

function enRango (fechaStr, filtros) {
    const soloFecha = String(fechaStr || "").slice(0, 10)
    const hoy = formatearSoloFecha(new Date())
    const inicio = (filtros && filtros.fechaInicio) || hoy
    const fin = (filtros && filtros.fechaFin) || hoy
    return soloFecha >= inicio && soloFecha <= fin
}

function calcularEstadisticas (lista, campoMonto, idUsuario) {
    const hoy = formatearSoloFecha(new Date())
    const ahora = new Date()
    const semanaActual = obtenerSemana(ahora)
    const mesActual = ahora.getMonth()
    const anioActual = ahora.getFullYear()

    const filtrados = idUsuario
        ? lista.filter(item => String(item.idUsuario) === String(idUsuario))
        : lista

    const sumar = arr =>
        campoMonto
            ? arr.reduce((acc, item) => acc + Number(item[campoMonto] || 0), 0)
            : arr.length

    return {
        total: sumar(filtrados),
        hoy: sumar(filtrados.filter(i => String(i.fecha || "").slice(0, 10) === hoy)),
        semana: sumar(filtrados.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual)),
        mes: sumar(
            filtrados.filter(i => {
                const d = parseFecha(i.fecha)
                return d.getMonth() === mesActual && d.getFullYear() === anioActual
            })
        ),
    }
}

function agrupar (items, claveFn, valorFn) {
    const mapa = new Map()
    for (const item of items) {
        const clave = claveFn(item)
        mapa.set(clave, (mapa.get(clave) || 0) + valorFn(item))
    }
    return Array.from(mapa.entries())
}

async function obtenerColeccion (nombre) {
    const snap = await getDocs(collection(db, nombre))
    return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

function enriquecerMiembro (miembro, membresias) {
    const m = membresias.find(x => String(x.id) === String(miembro.idMembresia))
    const vencido = miembro.fechaFin && parseFecha(miembro.fechaFin) < new Date()
    return {
        ...miembro,
        estado: miembro.fechaFin ? (vencido ? "VENCIDO" : "ACTIVO") : miembro.estado || "SIN MEMBRESÍA",
        membresia: m ? m.nombre : "",
    }
}

function crearUsuarioSecundarioAuth () {
    const existing = getApps().find(a => a.name === "secondary-admin-helper")
    const secondaryApp = existing || initializeApp(firebaseApp.options, "secondary-admin-helper")
    return getAuth(secondaryApp)
}

function mapearErrorFirebase (error) {
    const code = error?.code || ""
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        return "Correo, usuario o contraseña incorrectos"
    }
    if (code === "auth/email-already-in-use") {
        return "Este correo electrónico o usuario ya está registrado"
    }
    if (code === "auth/invalid-email") {
        return "El formato del correo electrónico no es válido"
    }
    if (code === "auth/weak-password") {
        return "La contraseña es demasiado débil"
    }
    if (code === "auth/popup-closed-by-user") {
        return "Se cerró la ventana de Google antes de completar el acceso"
    }
    if (code === "auth/popup-blocked") {
        return "El navegador bloqueó la ventana emergente de Google. Permite popups e intenta de nuevo"
    }
    if (code === "auth/account-exists-with-different-credential") {
        return "Ya existe una cuenta registrada con este correo usando otro método de acceso"
    }
    if (code === "auth/operation-not-allowed") {
        return "Este método de inicio de sesión aún no está habilitado en Firebase Authentication"
    }
    if (code === "permission-denied") {
        return "No tienes permisos para realizar esta operación en Firestore"
    }
    return error?.message || "Ocurrió un error al comunicarse con Firebase"
}

async function asegurarPerfilYConfiguracion ({ uid, usuario, nombre, telefono, email, proveedor, foto }) {
    const metaRef = doc(db, "meta", "estado")
    const perfilRef = doc(db, "usuarios", uid)
    const ajustesRef = doc(db, "ajustes", "config")

    const [metaSnap, perfilSnap, ajustesSnap] = await Promise.all([
        getDoc(metaRef).catch(() => null),
        getDoc(perfilRef).catch(() => null),
        getDoc(ajustesRef).catch(() => null),
    ])

    const esPrimerUsuario = !metaSnap || !metaSnap.exists() || !metaSnap.data()?.inicializado
    const batch = writeBatch(db)

    if (!perfilSnap || !perfilSnap.exists()) {
        const datosPerfil = {
            usuario: String(usuario || email?.split("@")[0] || "usuario").trim().slice(0, 100),
            nombre: String(nombre || usuario || "Usuario").trim().slice(0, 150),
            telefono: String(telefono || "").trim().slice(0, 40),
            email: String(email || "").trim().toLowerCase(),
            proveedor: proveedor || "email",
            role: esPrimerUsuario ? "superadmin" : "staff",
            activo: true,
            gymId: DEFAULT_GYM_ID,
            creadoEn: serverTimestamp(),
        }
        if (foto) {
            datosPerfil.foto = String(foto).slice(0, 500)
        }
        batch.set(perfilRef, datosPerfil)
    }

    if (esPrimerUsuario) {
        batch.set(metaRef, {
            inicializado: true,
            creadoEn: serverTimestamp(),
        })
    }

    if (!ajustesSnap || !ajustesSnap.exists()) {
        batch.set(
            ajustesRef,
            {
                nombre: "SJ GYM",
                telefono: String(telefono || "").trim().slice(0, 40),
                direccion: "",
                logo: "",
                moneda: "MXN",
                diasGracia: 0,
                diasAlertaVencimiento: 3,
                husoHorario: "America/Mexico_City",
            },
            { merge: true }
        )
    }

    await batch.commit()

    if (perfilSnap && perfilSnap.exists() && perfilSnap.data()?.usuario) {
        return perfilSnap.data().usuario
    }
    return String(usuario || email?.split("@")[0] || "usuario").trim()
}

async function handleUsuarios (payload) {
    switch (payload.metodo) {
        case "estado_sesion": {
            const user = await esperarAuth()
            let inicializado = false
            try {
                const metaSnap = await getDoc(doc(db, "meta", "estado"))
                inicializado = metaSnap.exists() && Boolean(metaSnap.data()?.inicializado)
            } catch (_) {
                inicializado = Boolean(user)
            }

            if (!user) {
                return {
                    configuracionInicial: !inicializado,
                    usuario: null,
                    requiereCambio: false,
                }
            }

            let nombreUsuario = user.displayName || user.email?.split("@")[0] || "admin"
            try {
                const perfilSnap = await getDoc(doc(db, "usuarios", user.uid))
                if (perfilSnap.exists() && perfilSnap.data().usuario) {
                    nombreUsuario = perfilSnap.data().usuario
                }
            } catch (_) { }

            return {
                configuracionInicial: false,
                usuario: {
                    nombreUsuario,
                    idUsuario: user.uid,
                },
                requiereCambio: false,
            }
        }

        case "configurar_inicial":
        case "registro_email": {
            const u = payload.usuario || {}
            const identificador = String(u.email || u.usuario || "").trim()
            if (!identificador) {
                throw new Error("Debes ingresar un correo electrónico válido")
            }
            if (!u.password || String(u.password).length < 12) {
                throw new Error("La contraseña debe tener al menos 12 caracteres")
            }
            const email = toAuthEmail(identificador)
            const usuarioMostrar = String(u.usuario || identificador.split("@")[0] || "").trim()
            const nombreMostrar = String(u.nombre || usuarioMostrar).trim()
            const cred = await createUserWithEmailAndPassword(auth, email, u.password)
            const uid = cred.user.uid
            const nombreUsuario = await asegurarPerfilYConfiguracion({
                uid,
                usuario: usuarioMostrar,
                nombre: nombreMostrar,
                telefono: u.telefono || "",
                email,
                proveedor: "email",
            })
            return {
                resultado: true,
                datos: {
                    nombreUsuario,
                    idUsuario: uid,
                },
            }
        }

        case "login_google": {
            const provider = new GoogleAuthProvider()
            provider.setCustomParameters({ prompt: "select_account" })
            const cred = await signInWithPopup(auth, provider)
            const user = cred.user
            const nombreUsuario = await asegurarPerfilYConfiguracion({
                uid: user.uid,
                usuario: user.displayName || user.email?.split("@")[0] || "usuario",
                nombre: user.displayName || user.email?.split("@")[0] || "Usuario Google",
                telefono: user.phoneNumber || "",
                email: user.email || "",
                proveedor: "google",
                foto: user.photoURL || "",
            })
            return {
                resultado: true,
                datos: {
                    nombreUsuario,
                    idUsuario: user.uid,
                },
            }
        }

        case "login": {
            const u = payload.usuario || {}
            try {
                const cred = await signInWithEmailAndPassword(auth, toAuthEmail(u.usuario), u.password)
                const uid = cred.user.uid
                let nombreUsuario = u.usuario.trim()
                const perfilSnap = await getDoc(doc(db, "usuarios", uid))
                if (perfilSnap.exists() && perfilSnap.data().usuario) {
                    nombreUsuario = perfilSnap.data().usuario
                }
                return {
                    resultado: true,
                    datos: {
                        nombreUsuario,
                        idUsuario: uid,
                    },
                }
            } catch (error) {
                if (
                    error?.code === "auth/invalid-credential" ||
                    error?.code === "auth/wrong-password" ||
                    error?.code === "auth/user-not-found"
                ) {
                    return { resultado: false }
                }
                throw error
            }
        }

        case "logout":
            await signOut(auth)
            return true

        case "verifica_pass": {
            const user = auth.currentUser
            if (!user || !user.email) return false
            try {
                const cred = EmailAuthProvider.credential(user.email, payload.password)
                await reauthenticateWithCredential(user, cred)
                return true
            } catch (_) {
                return false
            }
        }

        case "cambiar_pass": {
            const user = auth.currentUser
            if (!user || !user.email) return false
            const cred = EmailAuthProvider.credential(user.email, payload.passwordActual)
            await reauthenticateWithCredential(user, cred)
            await updatePassword(user, payload.passwordNueva)
            await signOut(auth)
            return true
        }

        case "registrar": {
            const u = payload.usuario || {}
            const usuarioLimpio = String(u.usuario || "").trim()
            const nombreLimpio = String(u.nombre || "").trim()
            const telefonoLimpio = String(u.telefono || "").trim()
            if (!usuarioLimpio || !nombreLimpio || !telefonoLimpio) {
                throw new Error("Los datos del usuario no son válidos")
            }
            if (!u.password || String(u.password).length < 12) {
                throw new Error("La contraseña debe tener al menos 12 caracteres")
            }
            const duplicado = await getDocs(
                query(collection(db, "usuarios"), where("usuario", "==", usuarioLimpio))
            )
            if (!duplicado.empty) {
                throw new Error("El nombre de usuario ya está registrado")
            }
            const email = toAuthEmail(usuarioLimpio)
            if (GymflowApiService.estaConfigurado()) {
                await GymflowApiService.crearUsuarioStaff({
                    usuario: usuarioLimpio,
                    nombre: nombreLimpio,
                    telefono: telefonoLimpio,
                    email,
                    password: u.password,
                    role: u.role || "staff",
                })
                return true
            }
            const secondaryAuth = crearUsuarioSecundarioAuth()
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, u.password)
            const uid = cred.user.uid
            await signOut(secondaryAuth)
            await setDoc(doc(db, "usuarios", uid), {
                usuario: usuarioLimpio,
                nombre: nombreLimpio,
                telefono: telefonoLimpio,
                email,
                role: u.role || "staff",
                activo: true,
                gymId: DEFAULT_GYM_ID,
                creadoEn: serverTimestamp(),
            })
            return true
        }

        case "get": {
            const usuarios = await obtenerColeccion("usuarios")
            return usuarios.map(({ id, usuario, nombre, telefono }) => ({
                id,
                usuario,
                nombre,
                telefono,
            }))
        }

        case "delete": {
            if (auth.currentUser && String(auth.currentUser.uid) === String(payload.id)) {
                return false
            }
            if (GymflowApiService.estaConfigurado()) {
                await GymflowApiService.eliminarUsuarioStaff(String(payload.id))
                return true
            }
            await deleteDoc(doc(db, "usuarios", String(payload.id)))
            return true
        }

        case "put": {
            const u = payload.usuario
            await updateDoc(doc(db, "usuarios", String(u.id)), {
                usuario: u.usuario.trim(),
                nombre: u.nombre.trim(),
                telefono: u.telefono.trim(),
            })
            return true
        }

        case "un_usuario": {
            const snap = await getDoc(doc(db, "usuarios", String(payload.id)))
            if (!snap.exists()) return null
            const { usuario, nombre, telefono } = snap.data()
            return { id: snap.id, usuario, nombre, telefono }
        }

        case "informacion_perfil": {
            const idUsuario = auth.currentUser?.uid
            const [visitas, pagos] = await Promise.all([
                obtenerColeccion("visitas"),
                obtenerColeccion("pagos"),
            ])
            const v = calcularEstadisticas(visitas, null, idUsuario)
            const p = calcularEstadisticas(pagos, "monto", idUsuario)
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

async function handleAjustes (payload) {
    const ref = doc(db, "ajustes", "config")
    switch (payload.metodo) {
        case "obtener": {
            const snap = await getDoc(ref)
            if (!snap.exists()) {
                return {
                    nombre: "Gymflow",
                    telefono: "",
                    direccion: "",
                    logo: logoDefault,
                }
            }
            const data = snap.data()
            return {
                nombre: data.nombre || "Gymflow",
                telefono: data.telefono || "",
                direccion: data.direccion || "",
                logo: data.logo || logoDefault,
            }
        }
        case "registrar": {
            const a = payload.ajustes || {}
            await setDoc(
                ref,
                {
                    nombre: a.nombre || "Gymflow",
                    telefono: a.telefono || "",
                    direccion: a.direccion || "",
                    logo: a.logo || "",
                    actualizadoEn: serverTimestamp(),
                },
                { merge: true }
            )
            return true
        }
        default:
            throw new Error("Operación no válida")
    }
}

async function handleInicio (payload) {
    if (payload.metodo !== "obtener") throw new Error("Operación no válida")
    const [visitas, pagos] = await Promise.all([
        obtenerColeccion("visitas"),
        obtenerColeccion("pagos"),
    ])

    const v = calcularEstadisticas(visitas, null)
    const p = calcularEstadisticas(pagos, "monto")
    const ahora = new Date()
    const semanaActual = obtenerSemana(ahora)
    const mesActual = ahora.getMonth()
    const anioActual = ahora.getFullYear()

    const visitasHora = agrupar(
        visitas,
        item => `${String(parseFecha(item.fecha).getHours()).padStart(2, "0")}hrs`,
        () => 1
    )
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([hora, numeroVisitas]) => ({ hora, numeroVisitas }))

    const visitasSemana = agrupar(
        visitas.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual),
        item => parseFecha(item.fecha).getDay() + 1,
        () => 1
    )
        .sort((a, b) => a[0] - b[0])
        .map(([numeroDia, numeroVisitas]) => ({ dia: "", numeroDia, numeroVisitas }))

    const visitasMes = agrupar(
        visitas.filter(i => {
            const d = parseFecha(i.fecha)
            return d.getMonth() === mesActual && d.getFullYear() === anioActual
        }),
        item => parseFecha(item.fecha).getDate(),
        () => 1
    )
        .sort((a, b) => a[0] - b[0])
        .map(([dia, numeroVisitas]) => ({ dia, numeroVisitas }))

    const pagosSemana = agrupar(
        pagos.filter(i => obtenerSemana(parseFecha(i.fecha)) === semanaActual),
        item => parseFecha(item.fecha).getDay() + 1,
        item => Number(item.monto)
    )
        .sort((a, b) => a[0] - b[0])
        .map(([numeroDia, total]) => ({ dia: "", numeroDia, total }))

    const pagosMes = agrupar(
        pagos.filter(i => {
            const d = parseFecha(i.fecha)
            return d.getMonth() === mesActual && d.getFullYear() === anioActual
        }),
        item => parseFecha(item.fecha).getDate(),
        item => Number(item.monto)
    )
        .sort((a, b) => a[0] - b[0])
        .map(([dia, total]) => ({ dia, total }))

    const pagosMeses = agrupar(
        pagos.filter(i => parseFecha(i.fecha).getFullYear() === anioActual),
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

async function handleMembresias (payload) {
    switch (payload.metodo) {
        case "get":
            return obtenerColeccion("membresias")
        case "post":
            await addDoc(collection(db, "membresias"), {
                nombre: payload.membresia.nombre,
                duracion: Number(payload.membresia.duracion),
                precio: Number(payload.membresia.precio),
            })
            return true
        case "put":
            await updateDoc(doc(db, "membresias", String(payload.membresia.id)), {
                nombre: payload.membresia.nombre,
                duracion: Number(payload.membresia.duracion),
                precio: Number(payload.membresia.precio),
            })
            return true
        case "delete":
            await deleteDoc(doc(db, "membresias", String(payload.id)))
            return true
        default:
            throw new Error("Operación no válida")
    }
}

function sanitizarHuella (huella) {
    if (!huella || typeof huella !== "object" || !huella.registrada) return null
    return {
        registrada: true,
        dedo: String(huella.dedo || "indice_derecho").slice(0, 40),
        template: String(huella.template || "").slice(0, 20000),
        templateHash: String(huella.templateHash || "").slice(0, 128),
        calidad: Number(huella.calidad) || 0,
        dispositivo: String(huella.dispositivo || "").slice(0, 150),
        origen: String(huella.origen || "windows-biometric").slice(0, 40),
        fechaRegistro: String(huella.fechaRegistro || new Date().toISOString()).slice(0, 40),
    }
}

async function handleMiembros (payload) {
    switch (payload.metodo) {
        case "get": {
            const [miembros, membresias] = await Promise.all([
                obtenerColeccion("miembros"),
                obtenerColeccion("membresias"),
            ])
            return miembros.map(m => enriquecerMiembro(m, membresias))
        }

        case "registrar": {
            const existentes = await obtenerColeccion("miembros")
            const anioActual = new Date().getFullYear()
            const prefijo = `${anioActual}-`
            const maxCorrelativo = existentes.reduce((max, item) => {
                const mat = String(item.matricula || "")
                if (!mat.startsWith(prefijo)) return max
                const num = parseInt(mat.slice(prefijo.length), 10)
                return Number.isFinite(num) && num > max ? num : max
            }, 0)
            const matricula = `${prefijo}${maxCorrelativo + 1}`
            const m = payload.miembro || {}
            const huella = sanitizarHuella(m.huellaDigital)
            const nuevoRef = await addDoc(collection(db, "miembros"), {
                nombre: String(m.nombre || "").trim(),
                telefono: String(m.telefono || "").trim(),
                direccion: String(m.direccion || "").trim(),
                email: m.email ? String(m.email).trim().toLowerCase() : "",
                edad: m.edad !== undefined && m.edad !== null && m.edad !== "" ? Number(m.edad) || String(m.edad) : 0,
                sufreEnfermedad: Boolean(m.sufreEnfermedad),
                tieneSeguro: Boolean(m.tieneSeguro),
                enfermedad: String(m.enfermedad || "").trim(),
                institucion: String(m.institucion || "").trim(),
                nombreContacto: String(m.nombreContacto || "").trim(),
                telefonoContacto: String(m.telefonoContacto || "").trim(),
                matricula,
                imagen: typeof m.imagen === "string" ? m.imagen : "",
                tieneHuella: Boolean(huella),
                estado: "SIN MEMBRESÍA",
                idMembresia: null,
                nombreMembresia: null,
                fechaInicio: null,
                fechaFin: null,
                gymId: DEFAULT_GYM_ID,
                fechaRegistro: formatearFechaHora(new Date()),
            })
            if (huella) {
                await setDoc(doc(db, "miembros", nuevoRef.id, "biometria", "actual"), huella)
            }
            return matricula
        }

        case "eliminar":
            await deleteDoc(doc(db, "miembros", String(payload.id)))
            return true

        case "editar": {
            const m = payload.miembro || {}
            const datosActualizar = {
                nombre: String(m.nombre || "").trim(),
                telefono: String(m.telefono || "").trim(),
                direccion: String(m.direccion || "").trim(),
                edad: m.edad !== undefined && m.edad !== null && m.edad !== "" ? Number(m.edad) || String(m.edad) : 0,
                sufreEnfermedad: Boolean(m.sufreEnfermedad),
                tieneSeguro: Boolean(m.tieneSeguro),
                enfermedad: String(m.enfermedad || "").trim(),
                institucion: String(m.institucion || "").trim(),
                nombreContacto: String(m.nombreContacto || "").trim(),
                telefonoContacto: String(m.telefonoContacto || "").trim(),
            }
            if (typeof m.imagen === "string") {
                datosActualizar.imagen = m.imagen
            }
            if ("huellaDigital" in m) {
                const huella = sanitizarHuella(m.huellaDigital)
                datosActualizar.tieneHuella = Boolean(huella)
                const bioRef = doc(db, "miembros", String(m.id), "biometria", "actual")
                if (huella) {
                    await setDoc(bioRef, huella)
                } else {
                    await deleteDoc(bioRef).catch(() => {})
                }
            }
            await updateDoc(doc(db, "miembros", String(m.id)), datosActualizar)
            return true
        }

        case "pagar": {
            const { matricula, idMembresia, fecha: fechaElegida } = payload.pago || {}
            const miembroSnap = await getDocs(
                query(collection(db, "miembros"), where("matricula", "==", matricula))
            )
            const membresiaSnap = await getDoc(doc(db, "membresias", String(idMembresia)))
            if (miembroSnap.empty || !membresiaSnap.exists()) {
                throw new Error("Selecciona un miembro y una membresía válida")
            }
            const miembroDoc = miembroSnap.docs[0]
            const membresia = membresiaSnap.data()
            const ahora = new Date()
            const fechaBase = fechaElegida ? new Date(`${fechaElegida}T${formatearFechaHora(ahora).slice(11)}`) : ahora
            const fechaValida = isNaN(fechaBase.getTime()) ? ahora : fechaBase
            const fecha = formatearFechaHora(fechaValida)
            const miembroData = miembroDoc.data() || {}
            const batch = writeBatch(db)
            const pagoRef = doc(collection(db, "pagos"))
            batch.set(pagoRef, {
                matricula,
                idMiembro: miembroDoc.id,
                authUid: miembroData.authUid || null,
                idMembresia: String(idMembresia),
                nombreMembresia: membresia.nombre || "",
                idUsuario: auth.currentUser?.uid || "",
                fecha,
                rawTimestamp: fechaValida.getTime(),
                monto: Number(membresia.precio),
                metodoPago: "efectivo",
                gymId: DEFAULT_GYM_ID,
            })
            batch.update(miembroDoc.ref, {
                idMembresia: String(idMembresia),
                nombreMembresia: membresia.nombre || "",
                estado: "ACTIVO",
                fechaInicio: fecha,
                fechaFin: formatearFechaHora(diasDespues(fechaValida, Number(membresia.duracion))),
            })
            await batch.commit()
            return true
        }

        case "obtener_nombre_matricula": {
            const q = String(payload.busqueda || "").toLowerCase()
            const [miembros, membresias] = await Promise.all([
                obtenerColeccion("miembros"),
                obtenerColeccion("membresias"),
            ])
            return miembros
                .filter(
                    m =>
                        String(m.nombre || "").toLowerCase().includes(q) ||
                        String(m.matricula || "").toLowerCase().includes(q)
                )
                .map(m => enriquecerMiembro(m, membresias))
        }

        case "obtener_imagen": {
            const miembroSnap = await getDocs(
                query(collection(db, "miembros"), where("matricula", "==", payload.matricula))
            )
            return {
                imagen: miembroSnap.empty ? "" : miembroSnap.docs[0].data().imagen || "",
            }
        }

        case "obtener_id": {
            const snap = await getDoc(doc(db, "miembros", String(payload.id)))
            return snap.exists() ? { id: snap.id, ...snap.data() } : null
        }

        default:
            throw new Error("Operación no válida")
    }
}

async function handlePagos (payload) {
    if (payload.metodo !== "obtener") throw new Error("Operación no válida")
    const [todosPagos, miembros, membresias, usuarios] = await Promise.all([
        obtenerColeccion("pagos"),
        obtenerColeccion("miembros"),
        obtenerColeccion("membresias"),
        obtenerColeccion("usuarios"),
    ])

    const filtrados = todosPagos.filter(p => enRango(p.fecha, payload.filtros))
    const pagos = filtrados.map(p => {
        const miembro = miembros.find(m => m.matricula === p.matricula)
        const membresia = membresias.find(m => String(m.id) === String(p.idMembresia))
        const usuario = usuarios.find(u => String(u.id) === String(p.idUsuario))
        return {
            fecha: p.fecha,
            monto: Number(p.monto),
            nombre: miembro ? miembro.nombre : "Visita regular",
            imagen: miembro ? miembro.imagen : "",
            matricula: miembro ? miembro.matricula : "N/A",
            usuario: usuario ? usuario.usuario : "admin",
            membresia: membresia ? membresia.nombre : "VISITA REGULAR",
        }
    })

    const totalPagos = filtrados.reduce((acc, p) => acc + Number(p.monto), 0)

    const totalesMembresias = agrupar(
        filtrados,
        p => {
            const m = membresias.find(x => String(x.id) === String(p.idMembresia))
            return m ? m.nombre : "Visitas regular"
        },
        p => Number(p.monto)
    )
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total)

    const totalesUsuario = agrupar(
        filtrados,
        p => {
            const u = usuarios.find(x => String(x.id) === String(p.idUsuario))
            return u ? u.usuario : "admin"
        },
        p => Number(p.monto)
    )
        .map(([nombre, total]) => ({ nombre, total }))
        .sort((a, b) => b.total - a.total)

    const porMiembroMap = new Map()
    for (const p of filtrados) {
        const m = miembros.find(x => x.matricula === p.matricula)
        if (!m) continue
        const prev = porMiembroMap.get(m.matricula) || {
            nombre: m.nombre,
            matricula: m.matricula,
            imagen: m.imagen || "",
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

async function handleVisitas (payload) {
    switch (payload.metodo) {
        case "registrar": {
            const ahora = new Date()
            const miembroId = String(payload.visita.idMiembro)
            const miembroSnap = await getDoc(doc(db, "miembros", miembroId))
            const miembroData = miembroSnap.exists() ? miembroSnap.data() : {}
            await addDoc(collection(db, "visitas"), {
                idMiembro: miembroId,
                authUid: miembroData.authUid || null,
                nombreMiembro: miembroData.nombre || "",
                matricula: miembroData.matricula || "",
                idUsuario: auth.currentUser?.uid || "",
                idMembresia: payload.visita.idMembresia ? String(payload.visita.idMembresia) : null,
                nombreMembresia: miembroData.nombreMembresia || "",
                fecha: formatearFechaHora(ahora),
                rawTimestamp: ahora.getTime(),
                tipo: "entrada",
                metodo: payload.visita.metodo || "manual",
                estado: "permitido",
                motivoDenegado: null,
                deviceId: "desktop_reception",
                deviceName: "Recepción Gymflow",
                gymId: DEFAULT_GYM_ID,
            })
            return true
        }

        case "registrar_regular": {
            const monto = Number(payload.visita?.pago)
            if (!monto || monto <= 0 || monto > 999.99) {
                throw new Error("El monto de la visita no es válido")
            }
            const ahora = new Date()
            const fecha = formatearFechaHora(ahora)
            const idUsuario = auth.currentUser?.uid || ""
            const batch = writeBatch(db)
            batch.set(doc(collection(db, "visitas")), {
                idMiembro: null,
                authUid: null,
                nombreMiembro: "Visita regular",
                matricula: "0",
                idUsuario,
                idMembresia: null,
                nombreMembresia: "VISITA REGULAR",
                fecha,
                rawTimestamp: ahora.getTime(),
                tipo: "entrada",
                metodo: "manual",
                estado: "permitido",
                motivoDenegado: null,
                deviceId: "desktop_reception",
                deviceName: "Recepción Gymflow",
                gymId: DEFAULT_GYM_ID,
            })
            batch.set(doc(collection(db, "pagos")), {
                matricula: "0",
                idMiembro: null,
                authUid: null,
                idMembresia: "0",
                nombreMembresia: "VISITA REGULAR",
                idUsuario,
                fecha,
                rawTimestamp: ahora.getTime(),
                monto,
                metodoPago: "efectivo",
                gymId: DEFAULT_GYM_ID,
            })
            await batch.commit()
            return true
        }

        case "obtener": {
            const [todasVisitas, miembros, membresias, usuarios] = await Promise.all([
                obtenerColeccion("visitas"),
                obtenerColeccion("miembros"),
                obtenerColeccion("membresias"),
                obtenerColeccion("usuarios"),
            ])
            const filtradas = todasVisitas.filter(v => enRango(v.fecha, payload.filtros))
            const visitas = filtradas.map(v => {
                const miembro = miembros.find(m => String(m.id) === String(v.idMiembro))
                const membresia = membresias.find(m => String(m.id) === String(v.idMembresia))
                const usuario = usuarios.find(u => String(u.id) === String(v.idUsuario))
                return {
                    fecha: v.fecha,
                    nombre: miembro ? miembro.nombre : "Visita regular",
                    imagen: miembro ? miembro.imagen : "",
                    matricula: miembro ? miembro.matricula : "N/A",
                    usuario: usuario ? usuario.usuario : "admin",
                    membresia: membresia ? membresia.nombre : "VISITA REGULAR",
                }
            })

            const totalesMembresias = agrupar(
                filtradas,
                v => {
                    const m = membresias.find(x => String(x.id) === String(v.idMembresia))
                    return m ? m.nombre : "Visitas regular"
                },
                () => 1
            )
                .map(([nombre, total]) => ({ nombre, total }))
                .sort((a, b) => b.total - a.total)

            const totalesUsuarios = agrupar(
                filtradas,
                v => {
                    const u = usuarios.find(x => String(x.id) === String(v.idUsuario))
                    return u ? u.usuario : "admin"
                },
                () => 1
            )
                .map(([nombre, total]) => ({ nombre, total }))
                .sort((a, b) => b.total - a.total)

            const porMiembroMap = new Map()
            for (const v of filtradas) {
                const m = miembros.find(x => String(x.id) === String(v.idMiembro))
                if (!m) continue
                const prev = porMiembroMap.get(m.id) || {
                    nombre: m.nombre,
                    matricula: m.matricula,
                    imagen: m.imagen || "",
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

export async function ejecutarFirestoreApi (datos, ruta) {
    const endpoint = String(ruta).replace(/^\/+/, "")
    try {
        switch (endpoint) {
            case "usuarios.php":
                return await handleUsuarios(datos)
            case "ajustes.php":
                return await handleAjustes(datos)
            case "inicio.php":
                return await handleInicio(datos)
            case "membresias.php":
                return await handleMembresias(datos)
            case "miembros.php":
                return await handleMiembros(datos)
            case "pagos.php":
                return await handlePagos(datos)
            case "visitas.php":
                return await handleVisitas(datos)
            default:
                throw new Error(`Endpoint no soportado en Firestore: ${endpoint}`)
        }
    } catch (error) {
        throw new Error(mapearErrorFirebase(error))
    }
}
