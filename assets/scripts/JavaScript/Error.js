/**
 * Class sends a error to a user. Class is a beta-version and will be changed.
 * Returns a error in console using console.log and browser window
 * @param message
 */
class Error {
    constructor(message) {
        this.message = message;
    }

    static sendError (message) {
        alert(message);
        console.error(message);
    }
}