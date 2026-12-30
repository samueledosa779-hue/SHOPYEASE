FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m shop && mkdir /app/data && chown shop /app/data
COPY app.py ./
COPY backend ./backend
COPY frontend ./frontend
USER shop
ENV BIND=0.0.0.0 PORT=8175
EXPOSE 8175
VOLUME /app/data
CMD ["python","app.py"]
