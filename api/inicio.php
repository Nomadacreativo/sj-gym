<?php
include_once "encabezado.php";

$payload = leerPayload();
requerirSesion($payload);

include_once "funciones_inicio.php";

$metodo = $payload->metodo;

switch($metodo){
    case "obtener":
        echo json_encode(
            [
                "datosVisitas" => [
                    "totalVisitas" => obtenerTotalVisitas(),
                    "visitasHoy" => obtenerVisitasHoy(),
                    "visitasSemana" => obtenerVisitasSemana(),
                    "visitasMes" => obtenerVisitasMes(),
                ],

                "datosPagos" => [
                    "totalPagos" => obtenerTotalPagos(),
                    "pagosHoy" => obtenerPagosHoy(),
                    "pagosSemana" => obtenerPagosSemana(),
                    "pagosMes" => obtenerPagosMes(),
                ],

                "visitasHora" => obtenerVisitasHora(),
                "visitasSemana" => obtenerVisitasDiasSemana(),
                "visitasMes" => obtenerVisitasPorDiaMes(),
                "pagosSemana" => obtenerPagosDiasSemana(),
                "pagosMes" => obtenerPagosPorDiaMes(),
                "pagosMeses" => obtenerPagosPorMeses()
            ]
        );
        break;
    default:
        responderJson(["error" => "Operación no válida"], 400);
}

