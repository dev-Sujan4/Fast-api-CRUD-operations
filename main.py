from fastapi import FastAPI, HTTPException, Query
import json
from models import student,studentUpdate
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_headers=["*"],
    allow_methods=["*"],
    allow_origins=["*"]
)



@app.get("/" )
def greet():
    return {"hello"}


@app.get("/data")
def data():
    with open("data.json", "r") as file:
        data = json.load(file)
        return data


@app.get("/data/{dish}")
def get_dish(dish: str):
    with open("data.json", "r") as file:
        data = json.load(file)
    result = [item for item in data if item["category"] == dish.lower()]
    return result


@app.get("/students/{student_id}", response_model= student)
def get_student(student_id: str):
    with open("students.json", "r") as file:
        data = json.load(file)
    if student_id in data:
        return data[student_id]
    else:
        raise HTTPException(
            status_code=404, detail=f"student with Id {student_id} is not available"
        )


@app.get("/filter")
def filter_students(
    course: str = Query(
        None, description="show only students in this course", examples=["python"]
    ),
):
    with open("students.json", "r") as file:
        data = json.load(file)
    if course == None:
        return data
    filtered = {
        key: value
        for key, value in data.items()
        if value["course"].lower() == course.lower()
    }
    return filtered



@app.get("/student/sort")
def sort_students(sort_by: str = "age", order: str = "asc"):

    with open("students.json", "r") as file:
        data = json.load(file)

    if sort_by not in ["age", "marks"]:
        raise HTTPException(
            status_code=400,
            detail="Sort by age or marks only"
        )
    if order.lower() == "asc":
        reverse = False
    elif order.lower() == "desc":
        reverse = True
    else:
        raise HTTPException(status_code=400, detail="order must be asc or desc")

    def get_sort_value(item):
        return item[1][sort_by]
    
    sorted_data = sorted(data.items(), key=get_sort_value, reverse=reverse)
    return dict(sorted_data)


@app.post("/students")
def create_student(new_student: student):

    with open("students.json", "r") as file:
        data = json.load(file)

    if new_student.id in data:
        raise HTTPException(
            status_code=400,
            detail="Student already exists"
        )

    data[new_student.id] = new_student.model_dump()

    with open("students.json", "w") as file:
        json.dump(data, file, indent=4)

    return new_student

@app.put("/students/{student_id}")
def update_student(student_id: str, updated_student: studentUpdate):

    with open("students.json", "r") as file:
        data = json.load(file) 

    if student_id not in data:
        raise HTTPException(
            status_code=404,
            detail=f"Student with Id {student_id} not found"
        )

    updates = updated_student.model_dump(exclude_unset=True, exclude_none=True)
    merged = {**data[student_id], **updates}
    
    
    data[student_id] = merged

    with open("students.json", "w") as file:
        json.dump(data, file, indent=4)

    return merged


@app.delete("/students")
def delete_students(student_id : str | None = None, name : str | None = None):
    with open ("students.json", "r") as file:
        data = json.load(file)
    if student_id:
        if student_id not in data:
            raise HTTPException(
                status_code=404,detail="student not found"
            )
        deleted_student = data.pop(student_id)
    elif name : 
        for key,value in data.items():
            if value["name"].lower()==name.lower():
                deleted_student= data.pop(key)
                break
        else:
            raise HTTPException(
                status_code=404,
                detail= "student not found"
            )
    else: 
        raise HTTPException(
            status_code=404,
            detail="please provide the correct student_id or name"
        )
    with open ("students.json", "w") as file:
        json.dump(data,file,indent = 4)

    return{
        "message": "student deleted successfully",
        "deleted" : deleted_student
    }
