/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work
*/

import Grid from './Grid.js'
class GameManager {
    //server_url;
    constructor() {
        this.grids = [];
        this.buildings = [];
        this.money_income = 0;
        this.money_outcome = 0;
        this.electricity_consumption = 0;
        this.electricity_production = 0;
        this.carbon_emission = 0;
        this.water_production = 0;
        this.water_consumption = 0;

        //this.server_url = 'http://127.0.0.1:3000';

    }




    /*
    TODO: Check if need this for few reasons: 1 - optimization. If we call fetch()-function everytime in classes where
    we need to get variables or other data in json format from server-side
    Because we don't have SQL or any other database to hold every user's data, then we don't to send local variables
    to server-side because it will overwrite other users data.
    Server-side should send only data that is common to every user.
     */
    async fetchWithServer(address, options = {}) {
        const server_url = 'http://127.0.0.1:3000';

        try {
            const response = await fetch(`${server_url}/${address}`);
            if (!response.ok) { throw new Error('Could not connect to the server'); }
            if (response.ok) {
                const data = await response.json();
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

        // This try sends and asks for a data of a game height and width
        try {
            const response = await fetch('http://127.0.0.1:3000/get_game_area')

            if (!response.ok) { throw new Error('Could not connect to the server');  }
            if (response.ok) {

                const data = await response.json();
                game_width = data.game_width;
                game_height = data.game_height;
                this.createGridCells(game_width, game_height)
            }
        }
        catch (e) { return e; }

    }

    createGridCells(game_width, game_height) {
        const gridsElement = document.getElementById("grids");
        const fragment = document.createDocumentFragment();

        gridsElement.style.setProperty('--game-width', String(game_width));
        gridsElement.style.setProperty('--game-height', String(game_height));
        gridsElement.replaceChildren();

        for (let y = 0; y < game_height; y++) {
            for (let x = 0; x < game_width; x++) {
                const new_grid = new Grid(x, y, true, false);
                this.grids.push(new_grid);

                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.id = new_grid.gridID;
                cell.dataset.x = String(x);
                cell.dataset.y = String(y);
                fragment.appendChild(cell);
            }
        }

        gridsElement.appendChild(fragment);
    }



    changeElectricityConsumption(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users electricity consumption decreased. Before ${this.electricity_consumption}`);
            this.electricity_consumption -= amount
            console.log(`Now: ${this.electricity_consumption}`);
        }
        else if (amount > -1) {
            console.log(`Users electricity consumption increased. Before ${this.electricity_consumption}`);
            this.electricity_consumption += amount;
            console.log(`Now: ${this.electricity_consumption}`);
        }
    }

    changeElectricityProduction(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users electricity production decreased. Before ${this.electricity_production}`);
            this.electricity_production -= amount;
            console.log(`Now: ${this.electricity_consumption}`);

        }
        else if (amount > -1) {
            console.log(`Users electricity production increased. Before ${this.electricity_production}`);
            this.electricity_production += amount;
            console.log(`Now: ${this.electricity_consumption}`);
        }
    }

    changeWaterProduction(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users water production decreased. Before ${this.electricity_consumption}`);
            this.water_consumption -= amount
            console.log(`Now: ${this.water_consumption}`);
        }
        else if (amount > -1) {
            this.water_production += amount
        }
    }

    changeWaterConsumption(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users water consumption decreased. Before ${this.water_consumption}`);
            this.water_consumption -= amount;
            console.log(`Now: ${this.water_consumption}`);
        }
        else if (amount > -1) {
            console.log(`Users water consumption increased. Before ${this.water_consumption}`);
            this.water_consumption += amount;
            console.log(`Now: ${this.water_consumption}`);
        }
    }

    countCarbonEmission() {

    }

    changeMoneyIncome(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users money income decreased. Before ${this.money_income}`);
            this.money_income -= amount
            console.log(`Now: ${this.money_income}`);
        }
        else if (amount > -1) {
            console.log(`Users money income increased. Before ${this.money_income}`);
            this.money_income += amount
            console.log(`Now: ${this.money_income}`);
        }
    }

    changeMoneyOutcome(amount) {
        if (isNaN(amount)) { return; }
        if (amount < 0) {
            console.log(`Users money outcome decreased. Before ${this.money_outcome}`);
            this.money_outcome -= amount;
            console.log(`Now: ${this.money_outcome}`);
        }
        else if (amount > -1) {
            console.log(`Users money outcome increased. Before ${this.money_outcome}`);
            this.money_outcome += amount
            console.log();
        }
    }



    newBuildingOnMap(building) {
        this.buildings.push(building);

    }


}

const game_manager = new GameManager();

game_manager.createGameWorld().then();