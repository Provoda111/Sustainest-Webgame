class City {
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
        this.city_population = 0;
    }

    updateValues() {
        this.money_income = localStorage.getItem('money_income');
        this.money_outcome = localStorage.getItem('money_outcome');
        this.electricity_consumption = localStorage.getItem('electricity_consumption');
        this.electricity_production = localStorage.getItem('electricity_production');
        this.carbon_emission = localStorage.getItem('carbon_emission');
        this.water_production = localStorage.getItem('water_production');
        this.water_consumption = localStorage.getItem('water_consumption');
        this.city_population = localStorage.getItem('city_population');
    }
}