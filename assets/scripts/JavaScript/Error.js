class Error {
    constructor(message) {
        this.message = message;
    }

    static sendError (message) {
        alert(message);
        console.error(message);
    }
}
jkaskdj