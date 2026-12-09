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

        this.valueBoxes = [this.money_box, this.population_box, this.electricity_box, this.water_box,
        this.carbon_box];
        this.valueInfoBox = null;
        this.valueInfoBoxOwner = null;
        //endregion

        //region City parameter's value
        this.city_population = 0;
        this.money_balance = 0;
        this.parametersLoaded = false;
        this.money_income = 0;
        this.money_outcome = 0;
        this.carbon_emission = 0;
        this.carbon_emission_index = 0;
        this.electricity_production = 0;
        this.electricity_consumption = 0;
        this.water_production = 0;
        this.water_consumption = 0;
        //endregion

        this.initValueBoxes();
    }

    initValueBoxes() {
        for (const box of this.valueBoxes) {
            box.addEventListener('mouseenter', () => {
                this.showValueInfoBox(box);
            });
            box.addEventListener('mouseleave', () => {
                this.deleteValueInfoBox(box);
            });
        }
    }

    showValueInfoBox(value_box) {
        this.deleteValueInfoBox();

        const value_info_box_element = document.createElement('div');
        value_info_box_element.className = 'grid-cell-info-box value-info-box';
        value_info_box_element.style.minWidth = '200px';

        const value_info_box_title = document.createElement('h4');
        value_info_box_title.textContent = value_box.dataset.title || '';
        value_info_box_element.appendChild(value_info_box_title);

        const rows = [
            [value_box.dataset.var1title, value_box.dataset.var1],
            [value_box.dataset.var2title, value_box.dataset.var2],
            [value_box.dataset.var3title, value_box.dataset.var3]
        ];

        for (const [title, value] of rows) {
            if (!title || value === undefined || value === null || value === '') {
                continue;
            }

            const row = document.createElement('p');
            row.textContent = `${title}: ${value}`;
            value_info_box_element.appendChild(row);
        }

        // Position from the stat item's position before the browser paints,
        // then measure and clamp the box to the viewport.
        const value_box_rect = value_box.getBoundingClientRect();
        value_info_box_element.style.left = `${value_box_rect.left}px`;
        value_info_box_element.style.top = `${value_box_rect.top}px`;

        document.body.appendChild(value_info_box_element);
        this.valueInfoBox = value_info_box_element;
        this.valueInfoBoxOwner = value_box;

        const info_box_rect = value_info_box_element.getBoundingClientRect();
        const gap = 8;
        const max_left = Math.max(gap, window.innerWidth - info_box_rect.width - gap);
        const left = Math.min(
            Math.max(gap, value_box_rect.left + (value_box_rect.width - info_box_rect.width) / 2),
            max_left
        );

        let top = value_box_rect.top - info_box_rect.height - gap;
        if (top < gap) {
            top = value_box_rect.bottom + gap;
        }
        top = Math.max(gap, Math.min(top, window.innerHeight - info_box_rect.height - gap));

        value_info_box_element.style.left = `${left}px`;
        value_info_box_element.style.top = `${top}px`;
    }

    deleteValueInfoBox(value_box = null) {
        if (value_box && this.valueInfoBoxOwner !== value_box) {
            return;
        }

        if (this.valueInfoBox) {
            this.valueInfoBox.remove();
            this.valueInfoBox = null;
        }

        this.valueInfoBoxOwner = null;
    }

    canAfford(cost = 0) {
        return this.money_balance >= Number(cost);
    }

    roundMoney(value) {
        return Math.round(value * 100) / 100;
    }

    async applyDailySettlement(days = 1) {
        if (!this.parametersLoaded || days <= 0) {
            return;
        }

        // Daily change = income - upkeep.
        const delta = this.roundMoney((this.money_income - this.money_outcome) * days);
        if (delta === 0) {
            return;
        }

        try {
            const response = await this._game_manager.fetchWithServer("update_money_balance", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_cookie: this._game_manager.getServerUserId(),
                    delta: delta
                })
            });

            this.money_balance = this.roundMoney(
                typeof response.money_balance === "number"
                    ? response.money_balance
                    : this.money_balance + delta
            );
        } catch (error) {
            console.error("Money balance update failed:", error);
            this.money_balance = this.roundMoney(this.money_balance + delta);
        }

        this.updateAllElements();
    }

    updateParameter(parameterToUpdate) {

    }

    checkParameterBalance(parameter, parameter_element) {
        if (this.money_balance < 0) { this.money_box.style.backgroundColor = 'red'; }
        else { this.money_box.style.backgroundColor = '#d4d0c8'; }

        if (this.carbon_emission_index > 1500) { this.carbon_box.style.backgroundColor = 'red'; }
        else { this.carbon_box.style.backgroundColor = '#d4d0c8'; }

        if (this.electricity_production - this.electricity_consumption < 0) { this.electricity_box.style.backgroundColor = 'red'; }
        else { this.electricity_box.style.backgroundColor = '#d4d0c8'; }

        if (this.water_production - this.water_consumption < 0 ) { this.water_box.style.backgroundColor = 'red'; }
        else { this.water_box.style.backgroundColor = '#d4d0c8'; }
    }

    async getParameters(exact_parameter = undefined) {
        if (exact_parameter) {
            const response = await this._game_manager.fetchWithServer(
                `get_city_parameter?user_cookie=${encodeURIComponent(
                    this._game_manager.getServerUserId()
                )}&parameter=${exact_parameter}`
            );
            return response.parameters;
        }
        else {
            const response = await this._game_manager.fetchWithServer(
                `get_city_parameter?user_cookie=${encodeURIComponent(
                    this._game_manager.getServerUserId()
                )}`
            );
            console.log(response.parameters);
            return response.parameters;
        }
    }

    applyServerParameters(parameters) {
        this.carbon_emission = parameters.carbon_emission;
        this.carbon_emission_index = parameters.carbon_emission_index;
        this.city_population = parameters.city_population;
        this.electricity_consumption = parameters.electricity_consumption;
        this.electricity_production = parameters.electricity_production;
        this.water_consumption = parameters.water_consumption;
        this.water_production = parameters.water_production;
        this.money_income = parameters.money_income;
        this.money_outcome = parameters.money_outcome;
        this.money_balance = this.roundMoney(
            Number(parameters.money_balance ?? this.money_balance)
        );
        this.parametersLoaded = true;

        this.updateAllElements();
    }

    async updateAllParameter() {
        const parameters = await this.getParameters();
        this.applyServerParameters(parameters);
    }

    updateAllElements() {

        this.money_box.dataset.var1 = this.money_income;
        this.money_box.dataset.var2 = this.money_outcome;
        this.money_box.dataset.var3 = this.money_balance;
        this.money_box_value.textContent = String(this.money_balance);

        this.population_box.dataset.var1 = this.city_population;
        this.population_box_value.innerHTML = String(this.city_population);

        this.carbon_box.dataset.var1 = this.carbon_emission;
        this.carbon_box.dataset.var2 = this.carbon_emission_index;
        this.carbon_box_value.innerHTML = String(this.carbon_emission);

        this.electricity_box.dataset.var1 = this.electricity_consumption;
        this.electricity_box.dataset.var2 = this.electricity_production;
        this.electricity_box_value.innerHTML = String(this.electricity_production - this.electricity_consumption);

        this.water_box.dataset.var1 = this.water_consumption;
        this.water_box.dataset.var2 = this.water_production;
        this.water_box_value.innerHTML = String(this.water_production - this.water_consumption);

        this.checkParameterBalance();
    }
}