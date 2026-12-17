<?php
include_once "base_datos.php";
define("PASS_TEMPORAL", "GimHunter123");

function validarDatosUsuario($usuario){
    if (!is_object($usuario) ||
        !isset($usuario->usuario, $usuario->nombre, $usuario->telefono) ||
        !is_string($usuario->usuario) ||
        !is_string($usuario->nombre) ||
        !is_string($usuario->telefono)) {
        throw new InvalidArgumentException('Los datos del usuario no son válidos');
    }

    $usuario->usuario = trim($usuario->usuario);
    $usuario->nombre = trim($usuario->nombre);
    $usuario->telefono = trim($usuario->telefono);
    if ($usuario->usuario === '' || $usuario->nombre === '' || $usuario->telefono === '' ||
        strlen($usuario->usuario) > 255 || strlen($usuario->nombre) > 255 ||
        strlen($usuario->telefono) > 20) {
        throw new InvalidArgumentException('Los datos del usuario no son válidos');
    }
}

function registrarUsuario($usuario){
    validarDatosUsuario($usuario);
    if (!isset($usuario->password)) {
        throw new InvalidArgumentException('Debes establecer una contraseña');
    }
    validarPasswordNueva($usuario->password);

    if (selectPrepare("SELECT id FROM usuarios WHERE usuario = ?", [$usuario->usuario])) {
        return false;
    }

    $password = password_hash($usuario->password, PASSWORD_DEFAULT);
    $sentencia = "INSERT INTO usuarios (usuario, nombre, telefono, password) VALUES (?,?,?,?)";
    $parametros = [$usuario->usuario, $usuario->nombre, $usuario->telefono, $password];
    try {
        return insertar($sentencia, $parametros);
    } catch (PDOException $error) {
        if ($error->getCode() === '23000') {
            return false;
        }
        throw $error;
    }
}

function validarPasswordNueva($password){
    if (!is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
        throw new InvalidArgumentException('La contraseña debe tener entre 12 y 72 caracteres');
    }
}

function contarUsuarios(){
    return (int) selectQuery("SELECT COUNT(*) AS total FROM usuarios")[0]->total;
}

function registrarUsuarioInicial($usuario){
    validarDatosUsuario($usuario);
    if (!isset($usuario->password)) {
        throw new InvalidArgumentException('Debes establecer una contraseña');
    }
    validarPasswordNueva($usuario->password);

    $bd = conectarBaseDatos();
    $bloqueado = (int) $bd->query("SELECT GET_LOCK('sistema_gimnasio_inicializacion', 5)")->fetchColumn();
    if ($bloqueado !== 1) {
        return false;
    }

    try {
        if ((int) $bd->query("SELECT COUNT(*) FROM usuarios")->fetchColumn() !== 0) {
            return false;
        }

        $sentencia = $bd->prepare(
            "INSERT INTO usuarios (usuario, nombre, telefono, password) VALUES (?,?,?,?)"
        );
        $insertado = $sentencia->execute([
            $usuario->usuario,
            $usuario->nombre,
            $usuario->telefono,
            password_hash($usuario->password, PASSWORD_DEFAULT)
        ]);
        return $insertado ? (int) $bd->lastInsertId() : false;
    } finally {
        $bd->query("SELECT RELEASE_LOCK('sistema_gimnasio_inicializacion')");
    }
}

function obtenerUsuarios(){
    $sentencia = "SELECT id,usuario, nombre, telefono FROM usuarios";
    return selectQuery($sentencia);
}

function eliminarUsuario($id){
    if (isset($_SESSION['usuario_id']) && (string) $_SESSION['usuario_id'] === (string) $id) {
        return false;
    }
    if (contarUsuarios() <= 1) {
        return false;
    }
    $sentencia = "DELETE FROM usuarios WHERE id = ?";
    return eliminar($sentencia, $id);
}

function obtenerUsuarioPorId($id){
    $sentencia = "SELECT id, usuario, nombre, telefono FROM usuarios WHERE id = ?";
    $parametros = [$id];
    return selectPrepare($sentencia, $parametros)[0];
}

function editarUsuario($usuario){
    validarDatosUsuario($usuario);
    $sentencia = "UPDATE usuarios SET usuario = ?, nombre = ?, telefono = ? WHERE id = ?";
    $parametros = [$usuario->usuario, $usuario->nombre, $usuario->telefono, $usuario->id];
    return editar($sentencia, $parametros);
}

function iniciarSesion($usuario){
    if (!is_object($usuario) || empty($usuario->usuario) ||
        !isset($usuario->password) || !is_string($usuario->password)) {
        return ["resultado" => false];
    }
    $sentencia = "SELECT id, usuario, password FROM usuarios WHERE usuario = ?";
    $parametros  = [$usuario->usuario];

    $usuarios = selectPrepare($sentencia, $parametros);
    $resultado = count($usuarios) ? $usuarios[0] : null;

    if($resultado){
        $passwordVerificada = password_verify($usuario->password, $resultado->password);
        if($resultado && $passwordVerificada) {
            $usuario = [
                "nombreUsuario" => $resultado->usuario,
                "idUsuario" => $resultado->id
            ];
        
            $verificaPass = password_verify(PASS_TEMPORAL, $resultado->password);
            if($verificaPass) {
                return ["resultado" => "cambia", "datos" => $usuario];
            }
        
            return ["resultado" => true, "datos" => $usuario];
        } else {
            return ["resultado" => false];
        }
    }

    return ["resultado" => false];
}

function verificarPassword($password, $id){
    if (!is_string($password) || !is_numeric($id)) {
        return false;
    }
    $sentencia = "SELECT password FROM usuarios  WHERE id = ?";
    $parametros = [$id];
    $respuesta = selectPrepare($sentencia, $parametros);
    if (!count($respuesta)) return false;
    return password_verify($password, $respuesta[0]->password);
}

function cambiarPassword($passwordActual, $passwordNueva, $id){
    validarPasswordNueva($passwordNueva);
    if (!verificarPassword($passwordActual, $id)) {
        return false;
    }

    $nuevaPassword = password_hash($passwordNueva, PASSWORD_DEFAULT);
    $sentencia = "UPDATE usuarios SET password = ? WHERE id = ?";
    $parametros = [$nuevaPassword, $id];
    return editar($sentencia, $parametros);
}

function obtenerTotalVisitas($idUsuario){
    $sentencia  = "SELECT COUNT(*) AS total FROM visitas WHERE idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}

function obtenerVisitasHoy($idUsuario){
    $sentencia = "SELECT COUNT(*) AS total FROM visitas WHERE DATE(fecha) = CURDATE() AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}

function obtenerVisitasSemana($idUsuario){
    $sentencia = "SELECT COUNT(*) AS total FROM visitas WHERE YEARWEEK(fecha)=YEARWEEK(CURDATE()) AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}

function obtenerVisitasMes($idUsuario){
    $sentencia = "SELECT COUNT(*) AS total FROM visitas WHERE  MONTH(fecha) = MONTH(CURRENT_DATE())
    AND YEAR(fecha) = YEAR(CURRENT_DATE()) AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}

function obtenerTotalPagos($idUsuario){
    $sentencia  = "SELECT SUM(monto) AS total FROM pagos WHERE idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}
    
function obtenerPagosHoy($idUsuario){
    $sentencia = "SELECT IFNULL(SUM(monto),0) AS total FROM pagos WHERE DATE(fecha) = CURDATE() AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}
    
function obtenerPagosSemana($idUsuario){
    $sentencia = "SELECT IFNULL(SUM(monto), 0) AS total FROM pagos WHERE YEARWEEK(fecha)=YEARWEEK(CURDATE()) AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}
    
function obtenerPagosMes($idUsuario){
    $sentencia = "SELECT SUM(monto) AS total FROM pagos WHERE  MONTH(fecha) = MONTH(CURRENT_DATE())
        AND YEAR(fecha) = YEAR(CURRENT_DATE()) AND idUsuario = ?";
    return selectPrepare($sentencia, [$idUsuario])[0]->total;
}

