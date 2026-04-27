from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import subprocess
import tempfile
import os
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dictionnaire Darija → LSF
dictionary = {
    "سلام": "bonjour",
    "لاباس": "bonjour",
    "labas": "bonjour",
    "شكرا": "merci",
    "chokran": "merci",
    "إيه": "oui",
    "واخا": "oui",
    "لا": "non",
    "بسلامة": "aurevoir",
    "عاون": "aide",
    "كيداير": "comment",
    "عافاك": "stp",
    "أنا": "moi",
    "نتا": "toi",
}

WHISPER_PATH = r"C:\Users\dell\Downloads\whisper.cpp-master\whisper.cpp-master\build\bin\Release\whisper-cli.exe"
MODEL_PATH = r"C:\Users\dell\Downloads\whisper.cpp-master\whisper.cpp-master\ggml-small.bin"

def find_sign(text):
    text_lower = text.lower()
    for darija, sign in dictionary.items():
        if darija in text or darija.lower() in text_lower:
            return sign
    return None

@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        result = subprocess.run([
            WHISPER_PATH,
            "-m", MODEL_PATH,
            "-f", tmp_path,
            "-l", "ar",
            "--output-txt",
            "--no-timestamps"
        ], capture_output=True, text=True, timeout=30)

        text = result.stdout.strip()
        sign = find_sign(text)

        return {
            "text": text,
            "sign": sign,
            "success": True
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        os.unlink(tmp_path)

@app.post("/text-to-sign")
async def text_to_sign(data: dict):
    text = data.get("text", "").strip()
    sign = find_sign(text)
    return {
        "text": text,
        "sign": sign,
        "success": sign is not None
    }

@app.get("/dictionary")
async def get_dictionary():
    return dictionary

@app.get("/")
async def root():
    return {"message": "HandTalk Darija API"}