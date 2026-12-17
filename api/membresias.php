<?php
include_once "encabezado.php";

$payload = leerPayload();
requerirSesion($payload);

include_once "funciones_membresias.php";

$metodo = $payload->metodo;

switch($metodo){
    case "post":
        echo json_encode(registrarMembresia($payload->membresia));
        break;
    case "get";
        echo json_encode(obtenerMembresias());
        break;
    case "delete";
        echo json_encode(eliminarMembresia($payload->id));
        break;
    
    case "put";
        echo json_encode(editarMembresia($payload->membresia));
        break;
    default:
        responderJson(["error" => "Operación no válida"], 400);
}

