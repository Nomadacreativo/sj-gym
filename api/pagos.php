<?php
include_once "encabezado.php";

$payload = leerPayload();
requerirSesion($payload);

include_once "funciones_pagos.php";

$metodo = $payload->metodo;

switch($metodo){
    case "obtener":
        echo json_encode([
            "totalPagos" => obtenerTotalesPago($payload->filtros),
            "pagos" => obtenerPagos($payload->filtros),
            "totalesMembresias" => obtenerTotalesMembresia($payload->filtros),
            "totalesUsuario" => obtenerTotalesPorUsuario($payload->filtros),
            "totalesMiembros" => obtenerTotalesPorMiembro($payload->filtros),
        ]);
        break;

    default:
        responderJson(["error" => "Operación no válida"], 400);
}

