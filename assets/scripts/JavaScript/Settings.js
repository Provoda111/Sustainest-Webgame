
function UpdateGame(volume, brightness) {
    gamevolume = volume/100;
    document.body.style.filter = `brightness(${0.2 + brightness/100})`;
}

async function DownloadSettings() {
    const response = await fetch("api/settings")
    const data = await response.json()

    document.getElementById("volume").value = data.volume;
    document.getElementById("brightness").value = data.brightness;
    UpdateGame(data.volume, data.brightness)
}

async function SaveSettings() {
    const volume = Number(document.getElementById("volume").value);
    const brightness = Number(document.getElementById("brightness").value);

    await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({ volume, brightness})
        });
    alert("Saved!")
}

DownloadSettings();

document.getElementById("menu-btn").onclick = () => menu.style.display = "flex";
document.getElementById("play-btn").onclick = () => menu.style.display = "none";
document.getElementById("save-btn").onclick = SaveSettings;

volume.oninput = brightness.oninput = () => UpdateGame(volume.value, brightness.value);