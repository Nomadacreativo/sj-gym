<?php
include_once "encabezado.php";

$payload = leerPayload();
requerirSesion($payload);

include_once "funciones_ajustes.php";

$metodo = $payload->metodo;

switch($metodo){
    case "registrar":
        $resultado  = (!obtenerInformacionAjustes()) ? registrarAjustes($payload->ajustes) : editarAjustes($payload->ajustes);
        echo json_encode($resultado);
        break;
    case "obtener";
        $ajustes = obtenerInformacionAjustes();
        if(!$ajustes){
            $ajustes = [
                "nombre" => "GimPacoHunterDev",
                "telefono" => "777666123",
                "direccion" => "Nowhere",
                "logo" => "imagenes/logo.png"
            ];
        } else {
            $ajustes = $ajustes[0];
        }
        echo json_encode($ajustes);
        break;
    default:
        responderJson(["error" => "Operación no válida"], 400);
}
