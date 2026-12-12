from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from psycopg import sql

from database import get_db_connection
from models import MenuItem, StudentCreate, student, studentUpdate

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_headers=["*"],
    allow_methods=["*"],
    allow_origins=["*"],
)


@app.get("/")
def greet():
    return {"hello"}


@app.get("/data", response_model=list[MenuItem])
def data():
    with get_db_connection() as connection:
        return connection.execute(
            """
            SELECT id, name, category, price, description, available
            FROM public.menu_items
            ORDER BY id
            """
        ).fetchall()


@app.get("/data/{dish}", response_model=list[MenuItem])
def get_dish(dish: str):
    with get_db_connection() as connection:
        return connection.execute(
            """
            SELECT id, name, category, price, description, available
            FROM public.menu_items
            WHERE lower(category) = lower(%s)
            ORDER BY id
            """,
            (dish,),
        ).fetchall()


@app.get("/students/{student_id}", response_model=student)
def get_student(student_id: int):
    with get_db_connection() as connection:
        record = connection.execute(
            """
            SELECT id, name, age, email, course, marks
            FROM public.students
            WHERE id = %s
            """,
            (student_id,),
        ).fetchone()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail=f"student with Id {student_id} is not available",
        )
    return record


@app.get("/filter", response_model=dict[int, student])
def filter_students(
    course: str | None = Query(
        None, description="show only students in this course", examples=["python"]
    ),
):
    with get_db_connection() as connection:
        records = connection.execute(
            """
            SELECT id, name, age, email, course, marks
            FROM public.students
            WHERE (%(course)s::text IS NULL OR lower(course) = lower(%(course)s))
            ORDER BY id
            """,
            {"course": course},
        ).fetchall()
    return {record["id"]: record for record in records}


@app.get("/student/sort", response_model=dict[int, student])
def sort_students(sort_by: str = "age", order: str = "asc"):
    if sort_by not in ("age", "marks"):
        raise HTTPException(status_code=400, detail="Sort by age or marks only")

    direction = order.upper()
    if direction not in ("ASC", "DESC"):
        raise HTTPException(status_code=400, detail="order must be asc or desc")

    query = sql.SQL(
        """
        SELECT id, name, age, email, course, marks
        FROM public.students
        ORDER BY {} {}, id
        """
    ).format(sql.Identifier(sort_by), sql.SQL(direction))
    with get_db_connection() as connection:
        records = connection.execute(query).fetchall()
    return {record["id"]: record for record in records}


@app.post("/students", response_model=student)
def create_student(new_student: StudentCreate):
    with get_db_connection() as connection:
        return connection.execute(
            """
            INSERT INTO public.students (name, age, email, course, marks)
            VALUES (%(name)s, %(age)s, %(email)s, %(course)s, %(marks)s)
            RETURNING id, name, age, email, course, marks
            """,
            new_student.model_dump(),
        ).fetchone()


@app.put("/students/{student_id}", response_model=student)
def update_student(student_id: int, updated_student: studentUpdate):
    updates = updated_student.model_dump(exclude_unset=True, exclude_none=True)
    with get_db_connection() as connection:
        if updates:
            assignments = sql.SQL(", ").join(
                sql.SQL("{} = {}").format(sql.Identifier(field), sql.Placeholder(field))
                for field in updates
            )
            query = sql.SQL(
                """
                UPDATE public.students
                SET {}
                WHERE id = %(student_id)s
                RETURNING id, name, age, email, course, marks
                """
            ).format(assignments)
            record = connection.execute(
                query, {**updates, "student_id": student_id}
            ).fetchone()
        else:
            record = connection.execute(
                """
                SELECT id, name, age, email, course, marks
                FROM public.students
                WHERE id = %s
                """,
                (student_id,),
            ).fetchone()

    if record is None:
        raise HTTPException(
            status_code=404, detail=f"Student with Id {student_id} not found"
        )
    return record


@app.delete("/students")
def delete_students(student_id: int | None = None, name: str | None = None):
    if student_id is None and not name:
        raise HTTPException(
            status_code=404, detail="please provide the correct student_id or name"
        )

    with get_db_connection() as connection:
        if student_id is not None:
            deleted_student = connection.execute(
                """
                DELETE FROM public.students
                WHERE id = %s
                RETURNING id, name, age, email, course, marks
                """,
                (student_id,),
            ).fetchone()
        else:
            deleted_student = connection.execute(
                """
                DELETE FROM public.students
                WHERE id = (
                    SELECT id
                    FROM public.students
                    WHERE lower(name) = lower(%s)
                    ORDER BY id
                    LIMIT 1
                    FOR UPDATE
                )
                RETURNING id, name, age, email, course, marks
                """,
                (name,),
            ).fetchone()

    if deleted_student is None:
        raise HTTPException(status_code=404, detail="student not found")

    return {"message": "student deleted successfully", "deleted": deleted_student}
