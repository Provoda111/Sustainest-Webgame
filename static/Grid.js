export default class Grid {
    static activeInfoBoxGrid = null;

    constructor(x_coordinate, y_coordinate, canPlace, hasBuilding, building = null) {
        this.x_coordinate = x_coordinate;
        this.y_coordinate = y_coordinate;
        this.gridID = `X:${this.x_coordinate}_Y:${this.y_coordinate}`;
        this.canPlace = canPlace;
        this.hasBuilding = hasBuilding;
        this.building = building;
        this.html_element = undefined;
        this.infoBoxElement = null;
    }

    initGrid(elementToAssign) {
        this.html_element = elementToAssign;
        this.html_element.className = 'grid-cell';
        this.html_element.id = this.gridID;
        this.html_element.dataset.x = String(this.x_coordinate);
        this.html_element.dataset.y = String(this.y_coordinate);

        this.html_element.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            this.createInfoBox();
        });
    }

    getBuilding() {
        return this.building;
    }

    removeBuilding() {
        if (!this.hasBuilding) {
            throw new Error(`Grid ${this.gridID} hasn't any building`);
        }
        this.hasBuilding = false;
        this.building = null;
        this.canPlace = true;
        if (this.html_element) {
            this.html_element.textContent = "";
            this.html_element.dataset.hasBuilding = "false";
            this.html_element.dataset.canPlace = "true";
            delete this.html_element.dataset.buildingId;
            delete this.html_element.dataset.buildingType;
        }
    }

    addBuilding(building) {
        if (this.hasBuilding) {
            throw new Error(`Grid ${this.gridID} already has a building`);
        }
        if (!this.canPlace) {
            throw new Error(`Grid ${this.gridID} cannot have any building`);
        }

        this.hasBuilding = true;
        this.canPlace = false;
        this.building = building;
    }

    createInfoBox() {
        if (Grid.activeInfoBoxGrid && Grid.activeInfoBoxGrid !== this) {
            Grid.activeInfoBoxGrid.removeInfoBox();
        }
        if (this.infoBoxElement) {
            this.removeInfoBox();
            return;
        }

        const rect = this.html_element.getBoundingClientRect();
        const offsetRight = 10;

        const info_box_outer = document.createElement("div");
        info_box_outer.className = "grid-cell-info-box";
        info_box_outer.style.minWidth = `${Math.max(rect.width * 3.2, 200)}px`;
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
        const placeableLabel = this.hasBuilding
            ? "Contains a building"
            : !this.canPlace
                ? "You cannot install a building on this grid cell"
                : "You can install a building on this grid cell";
        gridPlaceable_info_text.textContent = `Placeable: ${placeableLabel}`;

        info_box_outer.appendChild(info_box_outer_closeButton);
        info_box_outer.appendChild(gridID_info_text);
        info_box_outer.appendChild(gridBuilding_info_text);
        if (gridBuilding_description_text.textContent) {
            info_box_outer.appendChild(gridBuilding_description_text);
        }
        info_box_outer.appendChild(gridPlaceable_info_text);

        if (this.hasBuilding && this.building?.config?.effects) {
            const effects = this.building.config.effects;
            const effectEntries = Object.entries(effects);
            if (effectEntries.length > 0) {
                const effectLabels = {
                    city_population: ["Population", "citizens"],
                    water_production: ["Water production", "m³"],
                    water_consumption: ["Water usage", "m³"],
                    electricity_production: ["Electricity production", "MW"],
                    electricity_consumption: ["Electricity usage", "MW"],
                    money_income: ["Income", "€"],
                    money_outcome: ["Upkeep", "€"],
                    carbon_emission: ["CO2 emission", "t"]
                };

                const list = document.createElement("ul");
                list.className = "building-info-effects";
                for (const [key, value] of effectEntries) {
                    const [label, unit] = effectLabels[key] ?? [key, ""];
                    const li = document.createElement("li");
                    li.textContent = `${label}: ${value} ${unit}`.trim();
                    list.appendChild(li);
                }
                info_box_outer.appendChild(list);
            }
        }

        document.body.appendChild(info_box_outer);
        this.infoBoxElement = info_box_outer;
        Grid.activeInfoBoxGrid = this;

        const boxRect = info_box_outer.getBoundingClientRect();
        if (boxRect.right > window.innerWidth - 8) {
            info_box_outer.style.left = `${Math.max(8, rect.left - boxRect.width - offsetRight)}px`;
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
                this.removeInfoBox();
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
        if (Grid.activeInfoBoxGrid === this) {
            Grid.activeInfoBoxGrid = null;
        }
    }

    showInfo() {
        return `${this.gridID} — ${this.hasBuilding && this.building?.name ? this.building.name : "Empty"}`;
    }

    Coordinates() {
        return `| Coordinates: X: ${this.x_coordinate} Y: ${this.y_coordinate} |`;
    }
}