/**
 * @file Borra el aula anterior y la crea de nuevo con un archivo JSON por elemento.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez <paulocoronado@udistrital.edu.co>
 * @copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */
(function () {
    var errors = Script.require(Script.resolvePath("errors.js"));
    var classroom = readJSON("classroom.json");
    var NAME_PREFIX = "classroom/";
    var SEARCH_RADIUS = 30;

    function readJSON(path) {
        return Script.require(Script.resolvePath(path));
    }

    function removePrevious() {
        var removed = 0;
        Entities.findEntities(classroom.origin, SEARCH_RADIUS).forEach(function (id) {
            var name = Entities.getEntityProperties(id, ["name"]).name;
            if (name && name.indexOf(NAME_PREFIX) === 0) {
                Entities.deleteEntity(id);
                removed += 1;
            }
        });
        return removed;
    }

    function buildProperties(name) {
        var element = readJSON("elements/" + name + ".json");
        var type = readJSON("types/" + element.type + ".json");
        var properties = JSON.parse(JSON.stringify(type));
        properties.name = NAME_PREFIX + name;
        if (element.dimensions) {
            properties.dimensions = element.dimensions;
        }
        properties.position = Vec3.sum(classroom.origin, element.position);
        properties.rotation = Quat.fromPitchYawRollDegrees(0, element.yaw || 0, element.roll || 0);
        if (properties.modelURL) {
            properties.modelURL = classroom.assetRoot + properties.modelURL;
            properties.compoundShapeURL = classroom.assetRoot + properties.compoundShapeURL;
        }
        return properties;
    }

    function spawn() {
        if (!Entities.canRez()) {
            throw new Error("NO_REZ_PERMISSION");
        }
        var removed = removePrevious();
        classroom.elements.forEach(function (name) {
            var id = Entities.addEntity(buildProperties(name), "domain");
            if (Uuid.isNull(id)) {
                throw new Error("ENTITY_NOT_CREATED");
            }
        });
        print("[classroom] borradas " + removed + ", creadas " + classroom.elements.length);
    }

    try {
        spawn();
    } catch (error) {
        errors.report(error);
    }
    Script.stop();
}());
