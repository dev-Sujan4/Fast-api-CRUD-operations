import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"), interpolate=False)

conn = psycopg.connect(
    host=os.environ["DB_HOST"],
    port=int(os.environ["DB_PORT"]),
    dbname=os.environ["DB_NAME"],
    user=os.environ["DB_USER"],
    password=os.environ["DB_PASSWORD"],
)
print("database connnected successfully")

cur = conn.cursor()
cur.execute("""
    INSERT INTO students (name, age, email, course, marks)
    VALUES ('Rahul', 21, 'rahul@gmail.com', 'Python', 85)
""")
conn.commit()
