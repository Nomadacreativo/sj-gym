<?php
include_once "encabezado.php";
include_once "funciones_usuarios.php";

$payload = leerPayload();
requerirSesion($payload);

switch ($payload->metodo) {
    case "estado_sesion":
        $autenticado = sesionActiva();
        responderJson([
            "configuracionInicial" => contarUsuarios() === 0,
            "usuario" => !$autenticado ? null : [
                "nombreUsuario" => $_SESSION['nombre_usuario'],
                "idUsuario" => $_SESSION['usuario_id']
            ],
            "requiereCambio" => $autenticado && !empty($_SESSION['requiere_cambio'])
        ]);
        break;

    case "configurar_inicial":
        if (!isset($payload->usuario) || !is_object($payload->usuario)) {
            responderJson(["error" => "Los datos del usuario no son válidos"], 400);
        }
        $idUsuario = registrarUsuarioInicial($payload->usuario);
        if (!$idUsuario) {
            responderJson(["error" => "La configuración inicial ya fue completada"], 409);
        }
        session_regenerate_id(true);
        $_SESSION['usuario_id'] = $idUsuario;
        $_SESSION['nombre_usuario'] = $payload->usuario->usuario;
        $_SESSION['requiere_cambio'] = false;
        responderJson(["resultado" => true, "datos" => [
            "nombreUsuario" => $_SESSION['nombre_usuario'],
            "idUsuario" => $_SESSION['usuario_id']
        ]]);
        break;

    case "login":
        if (!isset($payload->usuario) || !is_object($payload->usuario)) {
            responderJson(["error" => "Los datos de acceso no son válidos"], 400);
        }
        $resultado = iniciarSesion($payload->usuario);
        if ($resultado["resultado"] === true || $resultado["resultado"] === "cambia") {
            session_regenerate_id(true);
            $_SESSION['usuario_id'] = (int) $resultado["datos"]["idUsuario"];
            $_SESSION['nombre_usuario'] = $resultado["datos"]["nombreUsuario"];
            $_SESSION['requiere_cambio'] = $resultado["resultado"] === "cambia";
            $_SESSION['ultima_actividad'] = time();
        }
        responderJson($resultado);
        break;

    case "logout":
        $_SESSION = [];
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
        }
        session_destroy();
        responderJson(true);
        break;

    case "verifica_pass":
        if (!isset($payload->password)) {
            responderJson(["error" => "Debes ingresar tu contraseña"], 400);
        }
        responderJson(verificarPassword($payload->password, $_SESSION['usuario_id']));
        break;

    case "cambiar_pass":
        if (!isset($payload->passwordActual, $payload->passwordNueva)) {
            responderJson(["error" => "Debes ingresar ambas contraseñas"], 400);
        }
        $cambiado = cambiarPassword(
            $payload->passwordActual,
            $payload->passwordNueva,
            $_SESSION['usuario_id']
        );
        if ($cambiado) {
            $_SESSION = [];
            session_destroy();
        }
        responderJson($cambiado);
        break;

    case "registrar":
        if (!isset($payload->usuario) || !is_object($payload->usuario)) {
            responderJson(["error" => "Los datos del usuario no son válidos"], 400);
        }
        if (!registrarUsuario($payload->usuario)) {
            responderJson(["error" => "El nombre de usuario ya está registrado"], 409);
        }
        responderJson(true);
        break;

    case "get":
        responderJson(obtenerUsuarios());
        break;

    case "delete":
        responderJson(eliminarUsuario($payload->id));
        break;

    case "put":
        responderJson(editarUsuario($payload->usuario));
        break;

    case "un_usuario":
        responderJson(obtenerUsuarioPorId($payload->id));
        break;

    case "informacion_perfil":
        $idUsuario = $_SESSION['usuario_id'];
        responderJson([
            "datosVisitas" => [
                "totalVisitas" => obtenerTotalVisitas($idUsuario),
                "visitasHoy" => obtenerVisitasHoy($idUsuario),
                "visitasSemana" => obtenerVisitasSemana($idUsuario),
                "visitasMes" => obtenerVisitasMes($idUsuario),
            ],
            "datosPagos" => [
                "totalPagos" => obtenerTotalPagos($idUsuario),
                "pagosHoy" => obtenerPagosHoy($idUsuario),
                "pagosSemana" => obtenerPagosSemana($idUsuario),
                "pagosMes" => obtenerPagosMes($idUsuario),
            ]
        ]);
        break;

    default:
        responderJson(["error" => "Operación no válida"], 400);
}
