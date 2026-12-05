FROM python:3.13-slim
WORKDIR /app
COPY ai_service/requirements.txt ./ai_service/requirements.txt
RUN pip install --no-cache-dir -r ai_service/requirements.txt
COPY ai_engine ./ai_engine
COPY ai_service ./ai_service
ENV PYTHONPATH=/app
EXPOSE 8000
CMD ["python", "ai_service/run.py"]
