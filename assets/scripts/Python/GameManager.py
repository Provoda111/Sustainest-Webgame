from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

game_width = 32
game_height = 28

electricity_consumption = 0
electricity_production = 0
carbon_emission = 0
water_production = 0
water_consumption = 0
money_income = 0
money_outcome = 0


@app.route("/get_game_area")
def get_game_area():
    return jsonify({
        "success": True,
        "game_width": game_width,
        "game_height": game_height,
    })

@app.errorhandler(404)
def page_not_found(error):
    return jsonify({"success": False, "error": error}), 404


@app.route("/")
def home():
    return "Welcome to the homepage!"


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=False)