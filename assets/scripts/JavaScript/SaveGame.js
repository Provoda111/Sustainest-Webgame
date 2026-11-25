class SaveGame {
    saveUserDataAutomatically() {
        const user_stats = {
            user_money_income: document.getElementById("user_money_income").value,
            user_money_outcome: document.getElementById("user_money_outcome").value,
            user_money: document.getElementById("user_money").value,
            user_electricity_production: document.getElementById("user_electricity_production").value,
            user_electricity_consumption: document.getElementById("user_electricity_consumption").value,
            user_water_consumption: document.getElementById("user_water_consumption").value,
            user_water_production: document.getElementById("user_water_production").value,
            user_citizen_count: document.getElementById("user_citizen_count").value
        };

        localStorage.setItem("user_stats", JSON.stringify(user_stats));
    }

    loadUserDataAutomatically() {
        const saved = localStorage.getItem("user_stats");
        if (!saved) return;

        const user_stats = JSON.parse(saved);

        for (const [id, value] of Object.entries(user_stats)) {
            const el = document.getElementById(id);
            if (el && value !== undefined) {
                el.value = value;
            }
        }
    }
}