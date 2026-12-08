from flask import Flask, jsonify, send_from_directory, request
import json
import os

DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../"))

app = Flask(__name__, static_folder=DIR, static_url_path="")
TIEDOSTO = os.path.join(DIR, "asetukset.json")

default_settings = {
    "volume": 50,
    "brightness": 50,
}

def download_settings():
    #Lataa oletusasetukset#
    if os.path.exists(TIEDOSTO):
        with open(TIEDOSTO, "r", encoding="UTF-8") as f:
            return json.load(f)
    return default_settings

def save_settings(new_settings):
    settings = download_settings()
    settings.update(new_settings)

    with open(TIEDOSTO, "w", encoding="utf-8") as f:
        json.dump(settings, f, indent=4)
    print("Asetukset ovat tallunteet")

@app.route("/")
def index():
    return send_from_directory(DIR, "index.html")
@app.route("/api/settings", methods=["GET"])
def get_settings():
    settings = download_settings()
    return jsonify(settings)
@app.route("/api/settings", methods=["POST"])
def update_settings():
    data = request.json
    if data:
        save_settings(data)
        return jsonify({"status": "success", "settings": download_settings()})
    return jsonify({"status": "error", "message": "Virheellinen data"}), 400

if __name__ == "__main__":
    app.run(debug=True)