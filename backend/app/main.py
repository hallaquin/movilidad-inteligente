from fastapi import FastAPI

app = FastAPI(title="Movilidad Inteligente")


@app.get("/api/health")
def health():
    return {"status": "ok"}
