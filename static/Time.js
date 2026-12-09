export default class Time {
    constructor(game_manager, city) {
        this.game_manager = game_manager;
        this.city = city;
        this.gameOn = false;
        //game is disabled by default
        this.secondsToUpdate = 10;
        //game update interval
        this.isPlaying = false;
        //checks whether the Play() loop is running
        //saving hours spend in game
        this.gameElapsedHours = 0;
        this.lastDayIndex = null;
        this.lastTime = null;
        //timer
        this.updateTimer = 0;
        //update interval in real seconds
        this.secondsToUpdate = 10;
        this.seasons = [
            "Spring",
            "Summer",
            "Autumn",
            "Winter"
        ];

        this.current_date_element = document.getElementById("current-date");
        this.current_time_element = document.getElementById("current-time");
        this.current_season_element = document.getElementById("current-season");
    }

    async Play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        while (this.isPlaying) {
            if (this.gameOn) {
                const currentTime = Date.now();
                if (this.lastTime === null) {
                    this.lastTime = currentTime;
                }
                //real time passed
                const elapsedTime = currentTime - this.lastTime;
                this.lastTime = currentTime;
                // 1 real second = 1 game hour
                this.gameElapsedHours += elapsedTime / 1000;
                this.applyNewDaySettlement();
                //count time until next Update()
                this.updateTimer += elapsedTime;
                if (this.updateTimer >= this.secondsToUpdate * 1000) {
                    this.Update();
                    this.updateTimer %= this.secondsToUpdate * 1000;
                }
                this.Update();

            } else {
                //reset time while game is off
                this.lastTime = null;
            }
            //сheck game every 100 milliseconds
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    applyNewDaySettlement() {
        const dayIndex = Math.floor((12 + this.gameElapsedHours) / 24);

        if (this.lastDayIndex === null) {
            this.lastDayIndex = dayIndex;
            return;
        }
        if (dayIndex <= this.lastDayIndex) {
            return;
        }

        const daysPassed = dayIndex - this.lastDayIndex;
        this.lastDayIndex = dayIndex;
        this.city.applyDailySettlement(daysPassed);
    }

    //current game hour
    GetHours() {
        return Math.floor((12 + this.gameElapsedHours) % 24);
    }
    //current day of the season
    GetDay() {
        const totalHours = 12 + this.gameElapsedHours;
        const totalDays = Math.floor(totalHours / 24);
        return (totalDays % 30) + 1;
    }
    //current season
    GetSeason() {
        const totalHours = 12 + this.gameElapsedHours;
        const totalDays = Math.floor(totalHours / 24);
        const seasonIndex = Math.floor(totalDays / 30) % 4;
        return this.seasons[seasonIndex];
    }
    //current game year
    GetYear() {
        const totalHours = 12 + this.gameElapsedHours;
        const totalDays = Math.floor(totalHours / 24);
        return 2027 + Math.floor(totalDays / 120);
    }
    //complete game date
    GetDate() {
        return `${this.GetDay()} ${this.GetSeason()} ${this.GetYear()}`;
    }
    //game time
    GetTime() {
        return `${String(this.GetHours()).padStart(2, "0")}:00`;
    }
    Update() {
        this.current_date_element.textContent = this.GetDate();
        this.current_time_element.textContent = this.GetTime();
        this.city.updateAllParameter();
    }
    GameOn() {
        this.gameOn = true;
        console.log("Game is ON");
    }
    GameOff() {
        this.gameOn = false;
        console.log("Game is OFF");
    }
}