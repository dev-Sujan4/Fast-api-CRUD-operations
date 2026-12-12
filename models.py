from pydantic import BaseModel,EmailStr,Field

class MenuItem(BaseModel):
    id:int
    name:str
    category: str 
    price: float
    description: str
    available:bool

class MenuResponse(BaseModel):
    status: str = "Success"
    count : int 
    items : list[MenuItem]

class StudentCreate(BaseModel):
    name : str 
    age : int = Field(gt = 0)
    email : EmailStr
    course : str
    marks : int = Field(gt=0)

class student(StudentCreate):
    id: int

class studentUpdate(BaseModel):
    name :  str | None = None 
    age :   int | None  = Field(default=None, gt = 0)
    email:  EmailStr | None = None
    course: str | None = None
    marks : int | None = Field(default=None, gt=0)
