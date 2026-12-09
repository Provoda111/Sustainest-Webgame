export default class City {
    constructor(game_manager) {
        this._game_manager = game_manager;

        //region City parameter's HTML elements and their value
        this.money_box = document.getElementById('stat-money-box');
        this.money_box_value = document.getElementById('stat-money');

        this.population_box = document.getElementById('stat-population-box');
        this.population_box_value = document.getElementById('stat-population');

        this.electricity_box = document.getElementById('stat-electricity-box');
        this.electricity_box_value = document.getElementById('stat-electricity');

        this.water_box = document.getElementById('stat-water-box');
        this.water_box_value = document.getElementById('stat-water');

        this.carbon_box = document.getElementById('stat-co2-box');
        this.carbon_box_value = document.getElementById('stat-co2');
        //endregion

        //region City parameter's value
        this.city_population = 0;
        this.money_income = 0;
        this.money_outcome = 0;
        this.carbon_emission = 0;
        this.carbon_emission_index = 0;
        this.electricity_production = 0;
        this.electricity_consumption = 0;
        this.water_production = 0;
        this.water_consumption = 0;

        //endregion
    }

    placeBuilding() {

    }

    removeBuilding() {

    }

    checkParameterBalance(parameter, parameter_element) {

    }
    updateParameter() {

    }

    async getParameters() {
        const response = await this._game_manager.fetchWithServer(
            `get_city_parameter?user_cookie=${encodeURIComponent(
                this._game_manager.getServerUserId()
            )}`
        );

        return response.parameters;
    }

    async updateAllParameter() {
        const parameters = await this.getParameters();

        this.carbon_emission = parameters.carbon_emission;
        this.carbon_emission_index = parameters.carbon_emission_index;
        this.city_population = parameters.city_population;
        this.electricity_consumption = parameters.electricity_consumption;
        this.electricity_production = parameters.electricity_production;
        this.water_consumption = parameters.water_consumption;
        this.water_production = parameters.water_production;
        this.money_income = parameters.money_income;
        this.money_outcome = parameters.money_outcome;

        this.updateAllElements();
    }

    updateAllElements() {
        this.money_box_value.innerHTML = String(this.money_income - this.money_outcome);
        this.population_box_value.innerHTML = String(this.city_population);
        this.carbon_box_value.innerHTML = String(this.carbon_emission);
        this.electricity_box_value.innerHTML = String(this.electricity_production - this.electricity_consumption);
        this.water_box_value.innerHTML = String(this.water_production - this.water_consumption);
    }
}