const RUTA_IMAGEN = typeof window !== "undefined"
    ? new URL("api/", window.location.href).toString()
    : "./api/"
const AVATAR_DEFECTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="#4682b4"/><circle cx="64" cy="48" r="22" fill="#ffffff"/><path d="M28 112c4-22 20-34 36-34s32 12 36 34" fill="#ffffff"/></svg>')}`
const DIAS = ["Domingo" ,"Lunes" ,"Martes" ,"Miércoles" ,"Jueves" ,"Viernes" ,"Sábado"]
const MESES = ["Enero" ,"Febrero" ,"Marzo" ,"Abril" ,"Mayo" ,"Junio" ,"Julio" ,"Agosto" ,"Septiembre" ,"Octubre" ,"Noviembre" ,"Diciembre"]

const Utiles = {
    generarURL(imagen) {
        if (!imagen || typeof imagen !== "string") return AVATAR_DEFECTO
        const limpia = imagen.trim()
        if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(limpia)) return limpia
        if (/^(https?:\/\/|\/)/i.test(limpia)) return limpia
        if (/^[a-z][a-z0-9+.-]*:/i.test(limpia)) return AVATAR_DEFECTO
        return RUTA_IMAGEN + limpia.replace(/^\.?\//, "")
    },

    obtenerClaves(array){
        let claves = array.map(elemento => {
            return elemento[Object.keys(elemento)[0]]
        })
        return claves
    },

    obtenerValores(array){
        let valores = array.map(elemento => {
            return elemento.numeroVisitas
        })
        return valores
    },
    
    obtenerValoresPagos(array){
        let valores = array.map(elemento => {
            return parseInt(elemento.total)
        })
        return valores
    },

    cambiarDiaSemana(array){
        for(let i = 0; i < array.length; i++){
            let pos = array[i].numeroDia 
            array[i].dia = DIAS[pos-1]
            
        }
        return array
    },

    cambiarNumeroANombreMes(arreglo){
		for(let i = 0; i < arreglo.length; i++){
			let pos = arreglo[i].mes 
			arreglo[i].mes = MESES[pos-1]
			
		}
		return arreglo
	},
}

export default Utiles