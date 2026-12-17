import { ejecutarMockApi } from "./MockApi"
import { ejecutarFirestoreApi } from "./FirestoreService"

const RUTA_GLOBAL = new URL("api/", window.location.href).toString()
const BACKEND = import.meta.env.VITE_BACKEND || (import.meta.env.VITE_DEMO_MODE === "true" ? "demo" : "php")

const HttpService = {
    async enviar(datos, ruta) {
        if (BACKEND === "firebase" || BACKEND === "demo") {
            try {
                return BACKEND === "firebase"
                    ? await ejecutarFirestoreApi(datos, ruta)
                    : await ejecutarMockApi(datos, ruta)
            } catch (error) {
                const mensaje = error?.message || "La solicitud no pudo completarse"
                window.dispatchEvent(new CustomEvent("api-error", { detail: mensaje }))
                throw error
            }
        }

        let respuesta
        try {
            respuesta = await fetch(new URL(ruta, RUTA_GLOBAL), {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(datos),
            })
        } catch (error) {
            window.dispatchEvent(new CustomEvent("api-error", {
                detail: "No se pudo conectar con el servidor"
            }))
            throw error
        }

        let resultado
        try {
            resultado = await respuesta.json()
        } catch (error) {
            window.dispatchEvent(new CustomEvent("api-error", {
                detail: "El servidor devolvió una respuesta inválida"
            }))
            throw error
        }

        if (!respuesta.ok) {
            if (respuesta.status === 401) {
                window.dispatchEvent(new CustomEvent("auth-expired"))
            }
            const mensaje = resultado.error || "La solicitud no pudo completarse"
            window.dispatchEvent(new CustomEvent("api-error", { detail: mensaje }))
            throw new Error(mensaje)
        }

        return resultado
    },

    registrar(datos, ruta) {
        return this.enviar(datos, ruta)
    },

    obtenerConDatos(datos, ruta) {
        return this.enviar(datos, ruta)
    },

    obtener(ruta) {
        return this.enviar({}, ruta)
    },

    eliminar(ruta, datos) {
        return this.enviar(datos, ruta)
    }
}

export default HttpService
