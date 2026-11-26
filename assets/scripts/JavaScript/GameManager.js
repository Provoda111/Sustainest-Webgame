/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work
*/

import Grid from './Grid.js'

class GameManager {
    constructor() {
        this.grids = [];
        this.buildings = [];
        this.city_parameters = ['city_population', 'water_production', 'water_consumption', 'electricity_production',
        'electricity_consumption', 'carbon_emission', 'money_income', 'money_outcome'];
    }


    /**
     *
     */
    initialization() {
        // Creates all required city parameters into user's local storage
        for (let i = 0; i < this.city_parameters.length; i++) {
            localStorage.setItem(this.city_parameters[i], "0");
        }
    }

    async fetchWithServer(address, options = {}) {
        const server_url = 'http://127.0.0.1:3000';

        try {
            const response = await fetch(`${server_url}/${address}`);
            if (!response.ok) { throw new Error('Could not connect to the server'); }
            if (response.ok) {
                const data = await response.json();
                console.log(data);
                return data;
            }
        }
        catch (e) {

        }
    }


    async createGameWorld() {
        console.log('Started to create a game world');
        let game_width = NaN;
        let game_height = NaN;

        const data = await this.fetchWithServer('get_game_area');
        game_width = data.game_width;
        game_height = data.game_height;

        this.createGridCells(game_width, game_height);
    }

    createGridCells(game_width, game_height) {
        const gridsElement = document.getElementById("grids");
        const fragment = document.createDocumentFragment();
        const gridsSnapshot = [];

        gridsElement.style.setProperty('--game-width', String(game_width));
        gridsElement.style.setProperty('--game-height', String(game_height));
        gridsElement.replaceChildren();

        for (let y = 0; y < game_height; y++) {
            for (let x = 0; x < game_width; x++) {
                const new_grid = new Grid(x, y, true, false);
                new_grid.initGrid(document.createElement('div'));

                this.grids.push(new_grid);
                fragment.appendChild(new_grid.html_element);

                gridsSnapshot.push({
                    x: new_grid.x_coordinate,
                    y: new_grid.y_coordinate,
                    gridID: new_grid.gridID,
                    canPlace: new_grid.canPlace,
                    hasBuilding: new_grid.hasBuilding,
                    building: new_grid.hasBuilding && new_grid.building
                        ? (new_grid.building.name ?? new_grid.building)
                        : null
                });
            }
        }
        gridsElement.appendChild(fragment);
        localStorage.setItem("game_grids", JSON.stringify(gridsSnapshot));
    }

    /**
     *
     * @param {number} amount
     * @param {string} type
     */
    changeCityParameter(amount, type) {
        if (isNaN(amount)) { return; }
        let actualValue = parseFloat(localStorage.getItem(type))
        if (!actualValue) { return; }
        if (type === "city_population") {
            actualValue = parseInt(localStorage.getItem(type))
        }
        console.log(`Users ${type} has been changed. Before ${actualValue}`);
        if (amount < 0) {
            localStorage.setItem(type, String(actualValue - amount));
        }
        else if (amount > -1) {
            localStorage.setItem(type, String(actualValue + amount));
        }
        console.log(`Now: ${actualValue}`);
    }

    getGridFromStorage(gridID) {
        if (typeof gridID !== "string" || !gridID) return null;

        const raw = localStorage.getItem("game_grids");
        if (!raw) return null;

        try {
            const grids = JSON.parse(raw);
            if (!Array.isArray(grids)) return null;

            return grids.find((cell) => cell.gridID === gridID) ?? null;
        } catch (error) {
            console.error("Failed to parse game_grids from localStorage:", error);
            return null;
        }
    }


    countCarbonEmission() {
        // Matemaattinen laskenta, jolla saadan "custom" Carbon Emission-indeksi
        /*
        return this.carbonEmission = (this.electricity_consumption / 100) + (this.electricity_production / 100) +
            (this.water_consumption / 100) + (this.water_production / 100);

            */

    }

    checkCarbonEmission() {
        let carbon_emission_status = "None";
        // Add checkings if carbon emission index (countCarbonEmission()-function)
    }



    newBuildingOnMap(building) {
        this.buildings.push(building);
        // TODO down here:
        /**
         * if (building.produces
         */
        console.log('New building appeared on map')
    }

    removeBuildingOnMap(building) {

        //TODO down here:
        /**
         *
         */
        this.buildings.remove(building);
        console.log(`Building ${building.name} has been removed`);
    }

}

const game_manager = new GameManager();

game_manager.createGameWorld().then();

game_manager.changeCityParameter(5, 'city_population');

game_manager.initialization();