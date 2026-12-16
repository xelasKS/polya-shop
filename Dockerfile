FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --create-home shop && mkdir -p /data /app/staticfiles && chown shop:shop /data /app/staticfiles
USER shop
EXPOSE 8000
CMD ["sh", "docker/start.sh"]
