/**
 * @file Catálogo de errores del aula. Las funciones solo lanzan el código.
 * @author Fabiola Sáez-Delgado <fsaez@ucsc.cl>
 * @author Pilar Jara-Coatt
 * @author Javier Mella-Norambuena
 * @author Paulo Coronado-Sánchez
 * @copyright 2026 Thrive-XR Simulator. Ver NOTICE
 * @license Apache-2.0
 */

var MESSAGES = {
    NO_REZ_PERMISSION: "Su usuario no puede crear entidades en este dominio.",
    ENTITY_NOT_CREATED: "Overte no creó una de las entidades."
};

module.exports = {
    report: function (error) {
        var message = MESSAGES[error.message] || error.message;
        print("[classroom] " + message);
        Window.displayAnnouncement(message);
    }
};
