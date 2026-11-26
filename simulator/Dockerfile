FROM python:3.13-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY simulator.py .

USER nobody
CMD ["python", "simulator.py"]
