from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


POSTGRES_INTEGER_MAX = 2**31 - 1


class Base(DeclarativeBase):
    pass


class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    age: Mapped[int]
    email: Mapped[str]
    course: Mapped[str]
    marks: Mapped[int]

class StudentCreate(BaseModel):
    name: str
    age: int = Field(gt=0, le=POSTGRES_INTEGER_MAX)
    email: EmailStr
    course: str
    marks: int = Field(gt=0, le=POSTGRES_INTEGER_MAX)


class student(StudentCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int


class studentUpdate(StudentCreate):
    pass
