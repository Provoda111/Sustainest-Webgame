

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
        this.gridID = `X:${this.x_coordinate}_Y:${y_coordinate}`;
        this.canPlace = canPlace;
        this.hasBuilding = hasBuilding;
        this.building = building;
        this.html_element = undefined;
    }

    /**
     * Final initialization of the grid element. Sets up all required variables and data to an element.
     * initGrid() adds to HTML element class name, id, dataset "x" and dataset "y", eventListeners
     * @param {HTMLDivElement} elementToAssign
     * @returns
     */
    initGrid(elementToAssign) {

        // region Assigning parameters
        this.html_element = elementToAssign
        this.html_element.className = 'grid-cell';
        this.html_element.id = this.gridID
        this.html_element.dataset.x = String(this.x_coordinate);
        this.html_element.dataset.y = String(this.y_coordinate);
        // endregion

        // region Assigning eventListeners
        this.html_element.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            console.log('clicked on grid with ID ' + this.Coordinates());
            this.createInfoBox();
        })

        // endregion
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

    // region Grid info box
    createInfoBox() {
        if (this.infoBoxElement) {
            return console.log("lol");
        }
        const rect = this.html_element.getBoundingClientRect();
        const offsetRight = 10;

        const info_box_outer = document.createElement("div");
        info_box_outer.className = "grid-cell-info-box";
        // Bigger than the 50px cell and placed slightly to its right
        info_box_outer.style.minWidth = `${Math.max(rect.width * 3.2, 170)}px`;
        info_box_outer.style.left = `${rect.right + offsetRight}px`;
        info_box_outer.style.top = `${rect.top}px`;

        const info_box_outer_closeButton = document.createElement("button");
        info_box_outer_closeButton.type = "button";
        info_box_outer_closeButton.className = "grid-cell-info-box-closeButton";
        info_box_outer_closeButton.textContent = "✕";
        info_box_outer_closeButton.addEventListener("click", () => this.removeInfoBox());

        const gridID_info_text = document.createElement("p");
        gridID_info_text.textContent = `Grid: ${this.gridID}`;

        const gridBuilding_info_text = document.createElement("p");
        const buildingLabel = this.hasBuilding && this.building?.name
            ? `${this.building.icon ?? ''} ${this.building.name}`.trim()
            : "This grid cell does not contain any building";
        gridBuilding_info_text.textContent = `Building: ${buildingLabel}`;

        const gridBuilding_description_text = document.createElement("p");
        if (this.hasBuilding && this.building?.description) {
            gridBuilding_description_text.textContent = this.building.description;
        }

        const gridPlaceable_info_text = document.createElement("p");
        const placeableLabel = !this.canPlace
            ? "You cannot install a building on this grid cell"
            : this.hasBuilding
                ? "You can install a building on this grid cell, but it already contains a building"
                : "You can install a building on this grid cell";
        gridPlaceable_info_text.textContent = `Placeable: ${placeableLabel}`;


        // Adding to info box HTML element childrens with required info
        info_box_outer.appendChild(info_box_outer_closeButton);
        info_box_outer.appendChild(gridID_info_text);
        info_box_outer.appendChild(gridBuilding_info_text);
        if (gridBuilding_description_text.textContent) {
            info_box_outer.appendChild(gridBuilding_description_text);
        }
        info_box_outer.appendChild(gridPlaceable_info_text);

        document.body.appendChild(info_box_outer);
        this.infoBoxElement = info_box_outer;

        // Keep inside right/bottom viewport edges
        const boxRect = info_box_outer.getBoundingClientRect();
        if (boxRect.right > window.innerWidth - 8) {
            info_box_outer.style.left = `${Math.max(8, window.innerWidth - boxRect.width - 8)}px`;
        }
        if (boxRect.bottom > window.innerHeight - 8) {
            info_box_outer.style.top = `${Math.max(8, window.innerHeight - boxRect.height - 8)}px`;
        }
        if (this.hasBuilding) {
            const info_box_outer_removeButton = document.createElement("button");
            info_box_outer_removeButton.type = "button";
            info_box_outer_removeButton.className = "grid-cell-info-box-removeButton";
            info_box_outer_removeButton.textContent = "Remove building";
            info_box_outer_removeButton.addEventListener("click", () => {
                this.html_element.dispatchEvent(new CustomEvent("grid-remove-building", {
                    bubbles: true,
                    detail: {
                        x: this.x_coordinate,
                        y: this.y_coordinate
                    }
                }));
            });
            info_box_outer.appendChild(info_box_outer_removeButton);
        }
    }

    removeInfoBox() {
        if (this.infoBoxElement) {
            this.infoBoxElement.remove();
            this.infoBoxElement = null;
        }
    }

    //TODO: Implement some logic to this function
    showInfo() {
        return `${this.gridID} — ${this.hasBuilding && this.building?.name ? this.building.name : "Empty"}`;
    }
    // endregion

    /**
     *
     * @returns {string} Grid coordinates in format "x: {x coordinate} y: {y coordinate}"
     * @constructor
     */
    Coordinates() {
        return `| Coordinates: X: ${this.x_coordinate} Y: ${this.y_coordinate} |`;
    }
}