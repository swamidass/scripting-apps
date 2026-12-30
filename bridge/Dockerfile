FROM python:3.12-slim
WORKDIR /srv
RUN pip install --no-cache-dir pytboss==2026.12.1
COPY server.py .
USER 65534:65534
CMD ["python", "-B", "server.py"]
