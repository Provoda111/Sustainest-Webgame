let gamevolume = 0.5;

function UpdateGame() {
    const volume = document.getElementById("volume").value;
    const brightness = document.getElementById("brightness").value;

    gamevolume = volume / 100;
    document.body.style.filter = `brightness(${0.2 + brightness / 100})`;
}

function DownloadSettings() {
    const volume = localStorage.getItem("volume") ?? 50;
    const brightness = localStorage.getItem("brightness") ?? 50;

    document.getElementById("volume").value = volume;
    document.getElementById("brightness").value = brightness;
    UpdateGame();
}

function SaveSettings() {
    const volume = Number(document.getElementById("volume").value);
    const brightness = Number(document.getElementById("brightness").value);

    localStorage.setItem("volume", volume);
    localStorage.setItem("brightness", brightness);
    alert("Saved!");
}

const main = document.getElementById("main-menu");
const stats = document.getElementById("stats-menu");
const settings = document.getElementById("settings-menu");

function Hideall() {
    main.style.display = "none";
    if (stats) stats.style.display = "none";
    settings.style.display = "none";
}

function Opensettings() {
    Hideall();
    settings.style.display = "block";
}

function Backtomain() {
    Hideall();
    main.style.display = "block";
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        const isOpen =
            main.style.display === "block" ||
            (stats && stats.style.display === "block") ||
            settings.style.display === "block";

        Hideall();
        if (!isOpen) main.style.display = "block";
    }
});

DownloadSettings();

window.UpdateGame = UpdateGame;
window.Opensettings = Opensettings;
window.Backtomain = Backtomain;
window.SaveSettings = SaveSettings;
window.DownloadSettings = DownloadSettings;