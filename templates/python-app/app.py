from flask import Flask, jsonify
import socket

app = Flask(__name__)

@app.get("/api/hello")
def hello():
    return jsonify(message="hello from python", host=socket.gethostname())

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000)
