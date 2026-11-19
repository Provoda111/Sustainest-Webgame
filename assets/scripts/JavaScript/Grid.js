

class Grid {
    /**
     * Purpose of this class is control what happens in its own grid.
     * Grid contains a building and has a parameter that sets a rule, can it have a building on it or no
     *
     * @param {number} x_coordinate x coordinate for grid
     * @param {number} y_coordinate y coordinate for grid
     * @param {Boolean} canPlace if T
     * @param {Boolean} hasBuilding
     * @param  building
     */
    constructor(x_coordinate, y_coordinate, canPlace, hasBuilding, building = NaN) {
        this.x_coordinate = x_coordinate;
        this.y_coordinate = y_coordinate;
        this.canPlace = canPlace;
        this.hasBuilding = hasBuilding;
        this.building = building;
    }

    getBuilding() {

    }

    removeBuilding() {
        if (!this.hasBuilding) { return Error.sendError()}
        this.hasBuilding = false;
        this.building = NaN;
    }

    addBuilding(building) {
        if (this.hasBuilding) { return Error.sendError("This grid has already a building"); }
        if (!this.canPlace) { return Error.sendError("Can't place any building in this grid"); }
        this.hasBuilding = true;
        this.building = building;
    }

    Coordinates() {
        return `x: ${this.x_coordinate} y: ${this.y_coordinate}`;
    }
}