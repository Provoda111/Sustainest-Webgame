class SaveGame {
    constructor() {
        this.userStats = {};
    }

    saveUserDataAutomatically() {
        const user_stats = {
            user_money_income: document.getElementById("user_money_income")?.value,
            user_money_outcome: document.getElementById("user_money_outcome")?.value,
            user_money: document.getElementById("user_money")?.value,
            user_electricity_production: document.getElementById("user_electricity_production")?.value,
            user_electricity_consumption: document.getElementById("user_electricity_consumption")?.value,
            user_water_consumption: document.getElementById("user_water_consumption")?.value,
            user_water_production: document.getElementById("user_water_production")?.value,
            user_citizen_count: document.getElementById("user_citizen_count")?.value
        };

        this.userStats = user_stats;
        return this.userStats;
    }

    loadUserDataAutomatically() {
        const user_stats = this.userStats;
        if (!user_stats) return;

        for (const [id, value] of Object.entries(user_stats)) {
            const el = document.getElementById(id);
            if (el && value !== undefined) {
                el.value = value;
            }
        }
    }
}