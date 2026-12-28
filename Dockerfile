FROM python:3.14-slim

WORKDIR /app

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt && python -m pip check

COPY data_pipeline/ ./data_pipeline/

ENV PYTHONPATH=/app
