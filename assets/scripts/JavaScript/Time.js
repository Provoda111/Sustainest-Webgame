export default class Time {
    constructor() {
        this.gameOn = false;
        //game is disabled by default
        this.secondsToUpdate = 10;
        //game update interval
        this.isPlaying = false;
        //checks whether the Play() loop is running
        //saving hours spend in game
        this.gameElapsedHours = 0;
        this.hoursGone = 0;

        this.lastTime = null;
         //timer
        this.updateTimer = 0;
        //update interval in real seconds
        this.secondsToUpdate = 10;

        this.seasons = [
            "Winter",
            "Spring",
            "Summer",
            "Autumn"
        ];
        this.months = {
            "January": "31",
            "February": "28",
            "March": "31",
            "April": "30",
            "May": "31",
            "June": "30",
            "July": "31",
            "August": "31",
            "September": "30",
            "October": "31",
            "November": "30",
            "December": "31"};

        this.daysGone = 0;


        this.startingDate = '01.01.2027'
        this.startingHour = Math.floor(5);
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
                this.gameElapsedHours += Math.floor(elapsedTime / 1000);
                //count time until next Update()
                this.updateTimer += elapsedTime;
                if (this.updateTimer >= this.secondsToUpdate * 1000) {
                    this.Update();
                    this.updateTimer %= this.secondsToUpdate * 1000;
                }
                this.updateDateMessage();
            } else {
                //reset time while game is off
                this.lastTime = null;
            }
            //сheck game every 100 milliseconds
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    test() {
        const dateSplited = this.startDate.split(".");

        console.log(dateSplited[0]);
        console.log(dateSplited[1]);
        console.log(dateSplited[2]);
    }
    test1() {
        /**
         * if (this.actualHour + 1 > 24) {
         *     this.actualHour = 0;
         *     this.actualDay++;
         *     this.daysGone = 0;
         * }
         *
         *
         */

    }
    //current game hour
    GetHours() {
        return Math.floor((this.startingHour + this.gameElapsedHours) % 24);
    }
    //current day of the season
    GetDay() {
        const totalHours = 12 + this.gameElapsedHours;
        const totalDays = Math.floor(totalHours / 24);
        const actualDay = (totalDays % 30) + 30;
        return actualDay;
    }
    GetMonth() {

    }

    test() {
        const actualDay = 30;
        if (actualDay + 1 > ) {

        }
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
        return `${this.GetDay()} ${this.GetMonth()} ${this.GetYear()} ${this.GetTime()} | Season: ${this.GetSeason()}`;
    }
    //game time
    GetTime() {
        return `${String(this.GetHours()).padStart(2, "0")}:00`;
    }
    ActualTime() {

    }
    updateDateMessage() {
        this.current_date_element.textContent = `${this.GetDay()}.${this.GetMonth()}.${this.GetYear()}`;
        this.current_time_element.textContent = `${this.GetTime()}`;
        this.current_season_element.textContent = `${this.GetSeason()}`;

    }
    Update() {
        console.log("Game updated");
    }
    GameOn() {
        this.gameOn = true;
        console.log("Game is ON");
    }
    GameOff() {
        this.gameOn = false;
        console.log("Game is OFF");
    }
    SaveCurrentTime() {

    }
}