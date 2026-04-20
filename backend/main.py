from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

storage = []

@app.get("/")
def home():
    return {"message": "Backend running"}

@app.post("/upload/")
async def upload_file(file: UploadFile = File(...)):
    global storage

    try:
        contents = await file.read()

        if file.filename.lower().endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        elif file.filename.lower().endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            return {"error": "Unsupported file type"}

        df = df.drop_duplicates().fillna("")
        storage = df.to_dict(orient="records")

        return {
            "message": "File uploaded successfully",
            "rows": len(storage),
            "columns": list(df.columns),
            "data": storage
        }

    except Exception as e:
        return {"error": str(e)}

@app.get("/data/")
def get_data():
    return {
        "rows": len(storage),
        "data": storage
    }

@app.post("/save-workspace/")
def save_workspace(payload: dict):
    global storage
    try:
        storage = payload.get("data", [])
        return {
            "message": "Workspace saved successfully",
            "rows": len(storage)
        }
    except Exception as e:
        return {"error": str(e)}