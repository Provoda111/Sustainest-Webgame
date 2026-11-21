/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work
*/
class GameManager {
    //server_url;
    constructor() {
        this.grids = [];
        //this.server_url = 'http://127.0.0.1:3000';

    }



//region server-side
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


    createGameWorld() {
        let game_width = NaN;
        let game_height = NaN;
        const gridsElement = document.getElementById("grids")
        try {
            const response = fetch('http://127.0.0.1:3000/get_game_area')
            if (!response.ok) { throw new Error('Could not connect to the server'); }
            if (response.ok) {
                const data = response.json();
                game_width = data.game_width;
                game_height = data.game_height;
            }
        }
        catch (e) { return e; }

        const fragment = document.createDocumentFragment();
        gridsElement.style.setProperty('--game-width', String(game_width));
        gridsElement.replaceChildren();

        for (let y = 0; y < game_height; y++) {
            for (let x = 0; x < game_width; x++) {
                const new_grid = new Grid(x, y, true, false);
                this.grids.push(new_grid);

                const cell = document.createElement('li');
                cell.id = new_grid.gridID;
                cell.dataset.x = String(x);
                cell.dataset.y = String(y);
                fragment.appendChild(cell);
            }
        }

        gridsElement.appendChild(fragment);
    }
//endregion

//region Electricity
//region Electricity_Production
    /**
     *
     * @param electricity_to_add
     * @returns {Promise<void>}
     */
    async postElectricityProduction(electricity_to_add) {
        const outputElement = document.getElementById("user_electricity_production");
        const currentValue = outputElement ? parseInt(outputElement.value) || 0 : 0;
        const new_electricity_production = currentValue + electricity_to_add;

        try {
            const response = await fetch(`http://127.0.0.1:3000/get_electricity_consumption?electricity=${new_electricity_production}`)
            const data = await response.json();
            return data;
        }
        catch (e) {
            console.error('Error: ', e);
        }
    }

    async getElectricityProduction() {
        try {
            const response = await fetch(`http://127.0.0.1:3000/post_electricity_production`);
            if (response.ok) {
                const data = await response.json();
                let electricity_production = data.electricity;

                // Update the HTML element safely
                const element = document.getElementById('user_electricity_production');
                if (element) {
                    element.innerHTML = electricity_production;
                }
                return electricity_production;
            } else {
                throw new Error('Virheellinen syöte');
            }
        }
        catch (e) {
            console.error('Error: ', e);
        }
    }
//endregion

//region Electricity_Consumption
    async postElectricityConsumption(electricity_to_add) {
        const outputElement = document.getElementById("user_electricity_consumption");
        const currentValue = outputElement ? parseFloat(outputElement.value) || 0 : 0;
        const new_electricity_consumption = currentValue + electricity_to_add;

        try {
            const response = await fetch(`http://127.0.0.1:3000/get_electricity_consumption?electricity=${new_electricity_consumption}`)
            if (!response.ok) { throw new Error('Virheellinen syöte'); }
            return await response.json();
        } catch (e) {
            console.error('error:', e);
        }
    }

    async getElectricityConsumption(electricityHTMLElement) {
        try {
            const response = await fetch(`http://127.0.0.1:3000/post_electricity_use`);
            if (response.ok) {
                const data = await response.json();
                let electricity_use = data.electricity;

                // Update the HTML element safely
                const element = document.getElementById(electricityHTMLElement);
                if (element) {
                    element.innerHTML = electricity_use;
                }
                return electricity_use;
            } else {
                throw new Error('Virheellinen syöte');
            }
        } catch (error) {
            console.error("Failed to fetch electricity use:", error);
        }
    }
//endregion

//endregion

}

const game_manager = new GameManager();

game_manager.createGameWorld();