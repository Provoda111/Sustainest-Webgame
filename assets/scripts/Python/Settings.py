from flask import flask, jsonify, render_templates, request
import json
import os
app = flask(__name__)
TIEDOSTO = ""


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
    settings = download_settings
    settings.update = new_settings

    with open(TIEDOSTO, "w", encoding="utf-8") as f:
        json.dump(settings, f, indent=4)
    print("Asetukset ovat tallunteet")

@app.route("")
def index():
    return render_templates("")
@app.route("")
def get_settings():
    settings = download_settings()
    return jsonify(settings)
@app.route("")
def s():
    return