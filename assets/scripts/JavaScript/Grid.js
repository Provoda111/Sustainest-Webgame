

export default class Grid{
    /**
     * Purpose of this class is to control what happens in its own grid.
     * Grid contains a building and has a parameter that sets a rule, can it have a building on it or no
     *
     * @param {number} x_coordinate x coordinate for grid
     * @param {number} y_coordinate y coordinate for grid
     * @param {Boolean} canPlace if T
     * @param {Boolean} hasBuilding
     * @param  building
     */
    constructor(x_coordinate, y_coordinate, canPlace, hasBuilding, building = undefined) {
        this.x_coordinate = x_coordinate;
        this.y_coordinate = y_coordinate;
        this.gridID = `X:${this.x_coordinate}Y:${y_coordinate}`;
        this.canPlace = canPlace;
        this.hasBuilding = hasBuilding;
        this.building = building;
    }

    getBuilding() {

    }

    removeBuilding() {
        if (!this.hasBuilding) { return Error.sendError(`Grid ${this.gridID} hasn't any building`)}
        try {
            this.hasBuilding = false;
            this.building = NaN;
        }
        catch (error) {
            return Error.sendError(error)
        }
    }

    addBuilding(building) {
        if (this.hasBuilding) { return Error.sendError(`Grid ${this.gridID} has already a building`); }
        if (!this.canPlace) { return Error.sendError('Grid ${this.gridID} cannot have any building'); }
        this.hasBuilding = true;
        this.building = building;
    }

    /**
     *
     * @returns {string} Grid coordinates in format "x: {x coordinate} y: {y coordinate}"
     * @constructor
     */
    Coordinates() {
        return `x: ${this.x_coordinate} y: ${this.y_coordinate}`;
    }
}