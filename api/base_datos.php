<?php
define('FECHA_HOY', date("Y-m-d"));

function obtenerImagen($imagen){
    if (!is_string($imagen) ||
        !preg_match('/^data:image\/(png|jpeg);base64,([A-Za-z0-9+\/=]+)$/', $imagen, $partes)) {
        throw new InvalidArgumentException('La imagen debe ser PNG o JPEG válida');
    }

    $data = base64_decode($partes[2], true);
    if ($data === false || strlen($data) > 5242880) {
        throw new InvalidArgumentException('La imagen excede el tamaño permitido');
    }

    $informacion = getimagesizefromstring($data);
    $tiposPermitidos = [
        IMAGETYPE_PNG => 'png',
        IMAGETYPE_JPEG => 'jpg'
    ];
    if ($informacion === false || !isset($tiposPermitidos[$informacion[2]])) {
        throw new InvalidArgumentException('El contenido de la imagen no es válido');
    }

    $nombre = bin2hex(random_bytes(16)) . '.' . $tiposPermitidos[$informacion[2]];
    $directorio = __DIR__ . DIRECTORY_SEPARATOR . 'imagenes';
    if (!is_dir($directorio) && !mkdir($directorio, 0755, true) && !is_dir($directorio)) {
        throw new RuntimeException('No se pudo crear el directorio de imágenes');
    }
    $ruta = $directorio . DIRECTORY_SEPARATOR . $nombre;
    if (file_put_contents($ruta, $data, LOCK_EX) === false) {
        throw new RuntimeException('No se pudo guardar la imagen');
    }

    return 'imagenes/' . $nombre;
}

function validarRutaImagenExistente($ruta, $defecto = 'imagenes/usuario.png') {
    if (!is_string($ruta) || $ruta === '') {
        return $defecto;
    }
    $limpia = ltrim($ruta, './');
    if (!preg_match('/^imagenes\/[A-Za-z0-9._-]+$/', $limpia) || strpos($limpia, '..') !== false) {
        throw new InvalidArgumentException('La ruta de imagen no es válida');
    }
    return $limpia;
}

function selectQuery($sentencia){
    $bd = conectarBaseDatos();
    $respuesta = $bd->query($sentencia);
    return $respuesta->fetchAll();
}

function selectPrepare($sentencia, $parametros = []){
    $bd = conectarBaseDatos();
    $respuesta = $bd->prepare($sentencia);
    $respuesta->execute($parametros);
    return $respuesta->fetchAll();
}

function insertar($sentencia, $parametros ){
    $bd = conectarBaseDatos();
    $respuesta = $bd->prepare($sentencia);
    return $respuesta->execute($parametros);
}

function eliminar($sentencia, $id ){
    $bd = conectarBaseDatos();
    $respuesta = $bd->prepare($sentencia);
    return $respuesta->execute([$id]);
}

function editar($sentencia, $parametros ){
    $bd = conectarBaseDatos();
    $respuesta = $bd->prepare($sentencia);
    return $respuesta->execute($parametros);
}

function conectarBaseDatos() {
	$host = getenv('GYM_DB_HOST') ?: 'localhost';
	$db   = getenv('GYM_DB_NAME') ?: 'sistema_gimnasio';
	$user = getenv('GYM_DB_USER');
	$pass = getenv('GYM_DB_PASSWORD');
	$charset = 'utf8mb4';

	if ($user === false || $user === '' || $pass === false || $pass === '') {
	    throw new RuntimeException('La configuración de base de datos está incompleta');
	}

	$options = [
	    \PDO::ATTR_ERRMODE            => \PDO::ERRMODE_EXCEPTION,
	    \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_OBJ,
	    \PDO::ATTR_EMULATE_PREPARES   => false,
	];
	$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
	try {
	     $pdo = new \PDO($dsn, $user, $pass, $options);
	     return $pdo;
	} catch (\PDOException $e) {
	     throw new \RuntimeException('No se pudo conectar con la base de datos', 0, $e);
	}
}