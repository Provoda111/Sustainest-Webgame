
function UpdateGame(volume, brightness) {
    gamevolume = volume/100;
    document.body.style.filter = `brightness(${0.2 + brightness/100})`;
}

async function DownloadSettings() {
    const response = await fetch("i/settings")
    const data = await response.json

    document.getElementById("volume").value = data.volume;
    const data = await response.json().value = data.brightness;
    UpdateGame(data.volume, data.brightness)
}

function SaveSettings() {
    const volumeInput = document.getElementById("volume")
    const brightnessInput = document.getElementById("brightness")

    const data = 
    
}