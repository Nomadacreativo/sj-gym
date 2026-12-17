<?php
include_once "base_datos.php";

function registrarVisista($visita){
    $sentencia =  "INSERT INTO visitas (idMiembro, idUsuario, idMembresia, fecha) VALUES (?,?,?,?)";
    $parametros = [$visita->idMiembro, $_SESSION['usuario_id'], $visita->idMembresia, date("Y-m-d H:i:s")];
    return insertar($sentencia, $parametros);
}

function obtenerVisitas($filtros) {
    $fechaInicio = (isset($filtros->fechaInicio)) ? $filtros->fechaInicio : FECHA_HOY;
    $fechaFin = (isset($filtros->fechaFin)) ? $filtros->fechaFin : FECHA_HOY;

    $sentencia = "SELECT visitas.fecha, miembros.nombre, miembros.imagen, miembros.matricula, usuarios.usuario,
    IFNULL(membresias.nombre, 'VISITA REGULAR') AS membresia 
    FROM visitas
    LEFT JOIN membresias ON membresias.id = visitas.idMembresia
    LEFT JOIN miembros ON miembros.id = visitas.idMiembro
    LEFT JOIN usuarios ON usuarios.id = visitas.idUsuario
    WHERE DATE(visitas.fecha) >= ? AND DATE(visitas.fecha) <= ? ";
    $parametros = [$fechaInicio, $fechaFin];

    return selectPrepare($sentencia, $parametros);
}

function obtenerTotalesMembresias($filtros){
    $fechaInicio = (isset($filtros->fechaInicio)) ? $filtros->fechaInicio : FECHA_HOY;
    $fechaFin = (isset($filtros->fechaFin)) ? $filtros->fechaFin : FECHA_HOY;

    $sentencia = "SELECT COUNT(*) AS total, IFNULL(membresias.nombre, 'Visitas regular') AS nombre
    FROM visitas
    LEFT JOIN membresias ON membresias.id = visitas.idMembresia
    WHERE DATE(visitas.fecha) >= ? AND DATE(visitas.fecha) <= ? 
    GROUP BY visitas.idMembresia
    ORDER BY total DESC";

    $parametros = [$fechaInicio, $fechaFin];

    return selectPrepare($sentencia, $parametros);
}

function obtenerTotalesPorUsuario($filtros){
    $fechaInicio = (isset($filtros->fechaInicio)) ? $filtros->fechaInicio : FECHA_HOY;
    $fechaFin = (isset($filtros->fechaFin)) ? $filtros->fechaFin : FECHA_HOY;

    $sentencia  = "SELECT COUNT(*) AS total, usuarios.usuario AS nombre FROM visitas
    INNER JOIN usuarios ON usuarios.id = visitas.idUsuario
    WHERE DATE(visitas.fecha) >= ? AND DATE(visitas.fecha) <= ? 
    GROUP BY visitas.idUsuario
    ORDER BY total DESC";
    $parametros = [$fechaInicio, $fechaFin];
    return selectPrepare($sentencia, $parametros);
}

function obtenerTotalesPorMiembro($filtros){
    $fechaInicio = (isset($filtros->fechaInicio)) ? $filtros->fechaInicio : FECHA_HOY;
    $fechaFin = (isset($filtros->fechaFin)) ? $filtros->fechaFin : FECHA_HOY;

    $sentencia  = "SELECT COUNT(*) AS total, miembros.nombre, miembros.matricula, miembros.imagen FROM visitas
    INNER JOIN miembros ON miembros.id = visitas.idMiembro
    WHERE DATE(visitas.fecha) >= ? AND DATE(visitas.fecha) <= ? 
    GROUP BY visitas.idMiembro
    ORDER BY total DESC
    LIMIT 5";
    $parametros = [$fechaInicio, $fechaFin];
    return selectPrepare($sentencia, $parametros);
}

function registrarVisitaRegular($visita){
    if (!isset($visita->pago) || !is_numeric($visita->pago) ||
        (float) $visita->pago <= 0 || (float) $visita->pago > 999.99) {
        throw new InvalidArgumentException('El monto de la visita no es válido');
    }

    $bd = conectarBaseDatos();
    $bd->beginTransaction();
    try {
        $idUsuario = $_SESSION['usuario_id'];
        $fecha = date("Y-m-d H:i:s");
        $sentenciaVisita = $bd->prepare("INSERT INTO visitas(idUsuario, fecha) VALUES (?,?)");
        $sentenciaVisita->execute([$idUsuario, $fecha]);

        $sentenciaPago = $bd->prepare(
            "INSERT INTO pagos (matricula, idMembresia, idUsuario, fecha, monto) VALUES(?,?,?,?,?)"
        );
        $sentenciaPago->execute(['0', '0', $idUsuario, $fecha, $visita->pago]);

        $bd->commit();
        return true;
    } catch (Throwable $error) {
        if ($bd->inTransaction()) {
            $bd->rollBack();
        }
        throw $error;
    }

}

