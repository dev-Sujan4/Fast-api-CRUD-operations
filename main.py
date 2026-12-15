from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, func, select, update

from database import SessionLocal
from models import Student, StudentCreate, student, studentUpdate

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
    return ["hello"]


@app.get("/students/{student_id}", response_model=student)
def get_student(student_id: int):
    session = SessionLocal()
    with session:
        record = session.get(Student, student_id)

    if record is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return record


@app.get("/filter", response_model=dict[int, student])
def filter_students(
    course: str | None = Query(
        None, description="show only students in this course", examples=["python"]
    ),
):
    statement = select(Student).order_by(Student.id)
    if course is not None:
        statement = statement.where(func.lower(Student.course) == func.lower(course))

    session = SessionLocal()
    with session:
        records = session.scalars(statement).all()
    return {record.id: record for record in records}


@app.get("/student/sort", response_model=list[student])
def sort_students(sort_by: str = "age", order: str = "asc"):
    sort_column = {"age": Student.age, "marks": Student.marks}.get(sort_by)
    if sort_column is None:
        raise HTTPException(status_code=400, detail="Sort by age or marks only")

    direction = order.upper()
    if direction not in ("ASC", "DESC"):
        raise HTTPException(status_code=400, detail="order must be asc or desc")

    order_column = sort_column.desc() if direction == "DESC" else sort_column.asc()
    statement = select(Student).order_by(order_column, Student.id)

    session = SessionLocal()
    with session:
        return session.scalars(statement).all()


@app.post("/students", response_model=student)
def create_student(new_student: StudentCreate):
    record = Student(**new_student.model_dump())
    session = SessionLocal()
    with session:
        session.add(record)
        session.commit()
    return record


@app.put("/students/{student_id}", response_model=student)
def update_student(student_id: int, updated_student: studentUpdate):
    statement = (
        update(Student)
        .where(Student.id == student_id)
        .values(**updated_student.model_dump())
        .returning(Student)
    )
    session = SessionLocal()
    with session:
        record = session.scalars(statement).one_or_none()
        session.commit()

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

    if student_id is not None:
        criterion = Student.id == student_id
    else:
        matching_id = (
            select(Student.id)
            .where(func.lower(Student.name) == func.lower(name))
            .order_by(Student.id)
            .limit(1)
            .with_for_update()
            .scalar_subquery()
        )
        criterion = Student.id == matching_id

    statement = delete(Student).where(criterion).returning(Student)
    session = SessionLocal()
    with session:
        deleted_student = session.scalars(statement).one_or_none()
        session.commit()

    if deleted_student is None:
        raise HTTPException(status_code=404, detail="student not found")

    return {"message": "student deleted successfully", "deleted": deleted_student}
