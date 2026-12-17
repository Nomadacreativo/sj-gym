<?php
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
ini_set('display_errors', '0');
ini_set('log_errors', '1');

$requestOrigin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : null;
if ($requestOrigin !== null) {
    $requestScheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $expectedOrigin = $requestScheme . '://' . (isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '');
    if (!hash_equals(strtolower($expectedOrigin), strtolower($requestOrigin))) {
        responderJson(['error' => 'Origen no permitido'], 403);
    }
}

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => 'Strict'
]);
ini_set('session.use_strict_mode', '1');
session_start();

set_exception_handler(function ($exception) {
    if ($exception instanceof InvalidArgumentException) {
        responderJson(['error' => $exception->getMessage()], 400);
    }

    error_log('API exception: ' . get_class($exception));
    responderJson(['error' => 'Error interno del servidor'], 500);
});

function responderJson($datos, $estado = 200) {
    http_response_code($estado);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function leerPayload() {
    if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
        responderJson(['error' => 'Método no permitido'], 405);
    }

    if (isset($_SERVER['CONTENT_LENGTH']) && (int) $_SERVER['CONTENT_LENGTH'] > 8388608) {
        responderJson(['error' => 'La solicitud excede el tamaño permitido'], 413);
    }

    $contenido = file_get_contents('php://input', false, null, 0, 8388609);
    if (strlen($contenido) > 8388608) {
        responderJson(['error' => 'La solicitud excede el tamaño permitido'], 413);
    }

    $payload = json_decode($contenido);
    if (!is_object($payload) || !isset($payload->metodo) || !is_string($payload->metodo)) {
        responderJson(['error' => 'Solicitud JSON inválida'], 400);
    }

    return $payload;
}

function requerirSesion($payload) {
    $metodo = $payload->metodo;
    if (in_array($metodo, ['login', 'estado_sesion', 'configurar_inicial', 'logout'], true)) {
        return;
    }

    if (!sesionActiva()) {
        responderJson(['error' => 'No autenticado'], 401);
    }

    if (!empty($_SESSION['requiere_cambio']) &&
        !in_array($metodo, ['verifica_pass', 'cambiar_pass'], true)) {
        responderJson(['error' => 'Debes cambiar tu contraseña antes de continuar'], 403);
    }
}

function sesionActiva() {
    if (empty($_SESSION['usuario_id'])) {
        return false;
    }

    if (isset($_SESSION['ultima_actividad']) && time() - $_SESSION['ultima_actividad'] > 1800) {
        $_SESSION = [];
        session_destroy();
        return false;
    }

    $_SESSION['ultima_actividad'] = time();
    return true;
}
