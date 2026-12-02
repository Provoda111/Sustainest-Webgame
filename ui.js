class UI {
    constructor() { // Tämä funktio ajetaan pelin alussa
        // Oletustyökalu pelin alkaessa
        this.selectedTool = 'road'; 

        // Haetaan HTML-elementit valmiiksi muistiin
        this.moneyEl = document.getElementById('stat-money');
        this.popEl = document.getElementById('stat-pop');
        this.powerEl = document.getElementById('stat-power');
        this.waterEl = document.getElementById('stat-water');
        this.co2El = document.getElementById('stat-co2');
        this.statusEl = document.getElementById('status-message');

        // Käynnistetään nappien kuuntelu
        this.initButtons();
    }

    initButtons() {  // Nappien kuuntelu
        const buttons = document.querySelectorAll('.tool-btn');

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                // 1. Poistetaan 'active'-tyyli kaikilta napeilta
                buttons.forEach(btn => btn.classList.remove('active'));

                // 2. Lisätään 'active'-tyyli juuri painetulle napille
                button.classList.add('active');

                // 3. Tallennetaan valittu työkalu muistiin
                this.selectedTool = button.dataset.tool;
                this.showMessage(`Valittu työkalu: ${button.textContent}`);
            });
        });
    }

    // Tätä metodia kutsutaan myöhemmin, kun Python-backend lähettää uudet luvut
    updateStats(stats) {
        this.moneyEl.textContent = stats.money;
        this.popEl.textContent = stats.population;
        this.powerEl.textContent = stats.power;
        this.waterEl.textContent = stats.water;
        this.co2El.textContent = stats.co2;
    }

    showMessage(text) {
        this.statusEl.textContent = text;
    }
}
