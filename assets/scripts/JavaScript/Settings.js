
function UpdateGame(volume, brightness) {
    gamevolume = volume/100;
    document.body.style.filter = `brightness(${0.2 + brightness/100})`;
}

function DownloadSettings() {

}

async function SaveSettings() {
    const volumeInput = document.getElementById("volume")
    const brightnessInput = document.getElementById("brightness")

    const data = 
    
}