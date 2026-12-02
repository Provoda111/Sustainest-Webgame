from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


path = "./../../data/saves"

@app.route("/save_game")
def save_game():

    CreateJSONFile("a", path)
    return "a"

def createJSONFile(file_name, path):
    """
    Creates a JSON save file for a user by his ID.

    :param file_name: Name of the JSON file (with or without .json extension)
    :param path: Directory path to search in
    """
    return "a"

def GenerateJSONFileName(user_id):
    json_file_name = ""
    json_file_name += str(user_id)
    json_file_name += "_city"
    return json_file_name

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=False)