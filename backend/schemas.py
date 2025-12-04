from pydantic import BaseModel
from datetime import time, date
from models import BookingStatus, UserRole
from typing import List

# --- User & Auth Schemas ---
class UserBase(BaseModel):
    name: str
    email: str

class CourseSchemaNoUsers(BaseModel):
    id: int
    subject_name: str
    course_code: str
    class Config: from_attributes = True

class UserSchema(UserBase):
    id: int
    role: UserRole
    qualified_courses: List[CourseSchemaNoUsers] = []
    class Config: from_attributes = True

class Token(BaseModel):
    access_token: str; token_type: str

class TokenData(BaseModel):
    email: str | None = None

# --- Booking & Schedule Schemas ---
class BookingSlot(BaseModel):
    booking_id: int | None = None
    status: BookingStatus
    start_time: time; end_time: time
    subject: str | None = None
    teacher: str | None = None
    requested_by: str | None = None
    room_number: str; booking_date: date; classroom_id: int
    class Config: from_attributes = True

class ClassroomSchedule(BaseModel):
    classroom_id: int
    room_number: str
    schedule: list[BookingSlot]
    class Config: from_attributes = True

class BookingRequestCreate(BaseModel):
    classroom_id: int; booking_date: date
    start_time: time; end_time: time
    subject_name: str

# --- AI Generator Schemas ---
class CourseBase(BaseModel):
    subject_name: str
    course_code: str

class CourseCreate(CourseBase):
    pass

class CourseSchema(CourseBase):
    id: int
    qualified_teachers: List[UserSchema] = []
    class Config: from_attributes = True

class StudentGroupBase(BaseModel):
    name: str
    semester: int
    section: str

class StudentGroupCreate(StudentGroupBase):
    pass

class StudentGroupSchema(StudentGroupBase):
    id: int
    class Config: from_attributes = True
    
class AssignTeacherRequest(BaseModel):
    teacher_id: int
    course_id: int

UserSchema.model_rebuild()
CourseSchema.model_rebuild()