from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine, Column, Integer, Text
from sqlalchemy.orm import declarative_base, sessionmaker
import pandas as pd
import io
import json

DB_USER = "root"
DB_PASSWORD = "charanfunny"
DB_HOST = "localhost"
DB_PORT = "3306"
DB_NAME = "liveinsight_db"

DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

class WorkspaceTable(Base):
    __tablename__ = "workspace_data"
    id = Column(Integer, primary_key=True, index=True)
    row_data = Column(Text, nullable=False)

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class WorkspacePayload(BaseModel):
    data: list[dict]

def save_rows_to_db(rows: list[dict]):
    db = SessionLocal()
    try:
        db.query(WorkspaceTable).delete()
        db.commit()

        for row in rows:
            db.add(WorkspaceTable(row_data=json.dumps(row)))

        db.commit()
    finally:
        db.close()

def load_rows_from_db():
    db = SessionLocal()
    try:
        records = db.query(WorkspaceTable).order_by(WorkspaceTable.id.asc()).all()
        return [json.loads(record.row_data) for record in records]
    finally:
        db.close()

@app.get("/")
def home():
    return {"message": "LiveInsight Backend Running with MySQL"}

@app.post("/upload/")
async def upload_file(file: UploadFile = File(...)):
    try:
        contents = await file.read()

        if file.filename.lower().endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        elif file.filename.lower().endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            return {"error": "Unsupported file type"}

        df = df.drop_duplicates()
        df = df.fillna("")

        rows = df.to_dict(orient="records")
        save_rows_to_db(rows)

        return {
            "message": "File uploaded, cleaned, and saved to MySQL successfully",
            "rows": len(rows),
            "columns": list(df.columns),
            "data": rows
        }

    except Exception as e:
        return {"error": str(e)}

@app.get("/data/")
def get_data():
    rows = load_rows_from_db()
    return {
        "rows": len(rows),
        "data": rows
    }

@app.post("/save-workspace/")
def save_workspace(payload: WorkspacePayload):
    try:
        save_rows_to_db(payload.data)
        return {
            "message": "Workspace saved to MySQL successfully",
            "rows": len(payload.data),
            "data": payload.data
        }
    except Exception as e:
        return {"error": str(e)}