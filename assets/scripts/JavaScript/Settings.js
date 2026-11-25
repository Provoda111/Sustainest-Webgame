async function DownloadSettings() {
    try {
        const response = await fetch("/api/settings");
        const settings = response.json;

        console.log("Settings downloaded from Python", settings);

        const volumeInput = document.getElementById("volume");
        const brightnessInput = document.getElementById("brightness")
    } 
}