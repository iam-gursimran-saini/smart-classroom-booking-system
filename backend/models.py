import enum
from sqlalchemy import Column, Integer, String, Time, Date, ForeignKey, Enum as SQLAlchemyEnum, Table
from sqlalchemy.orm import relationship
from database import Base

# --- Enums ---
class UserRole(str, enum.Enum):
    TEACHER = "TEACHER"
    HOD = "HOD"

class BookingStatus(str, enum.Enum):
    PENDING = "PENDING"; APPROVED = "APPROVED"; REJECTED = "REJECTED"
    SCHEDULED = "SCHEDULED"; CONFIRMED = "CONFIRMED"; RELEASED = "RELEASED"
    AVAILABLE = "AVAILABLE"
    
class RoomType(str, enum.Enum):
    LECTURE_HALL = "LECTURE_HALL"
    LAB = "LAB"

# --- NEW: Association Table for Many-to-Many relationship ---
teacher_qualifications = Table(
    'teacher_qualifications',
    Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id'), primary_key=True),
    Column('course_id', Integer, ForeignKey('courses.id'), primary_key=True)
)

# --- Core Tables ---
class Department(Base):
    __tablename__ = 'departments'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True)
    code = Column(String, unique=True)
    block = Column(String)

class Classroom(Base):
    __tablename__ = 'classrooms'
    id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String, unique=True, index=True)
    department_id = Column(Integer, ForeignKey('departments.id'))
    room_type = Column(SQLAlchemyEnum(RoomType), default=RoomType.LECTURE_HALL)
    capacity = Column(Integer, default=60)
    department = relationship("Department")

class User(Base): # This is the Teacher/HOD model
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    department_id = Column(Integer, ForeignKey('departments.id'))
    role = Column(SQLAlchemyEnum(UserRole), default=UserRole.TEACHER)
    department = relationship("Department")
    qualified_courses = relationship("Course", secondary=teacher_qualifications, back_populates="qualified_teachers")

# --- NEW: Tables for the AI Generator Ingredients ---
class StudentGroup(Base):
    __tablename__ = 'student_groups'
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True)
    semester = Column(Integer)
    section = Column(String)

class Course(Base):
    __tablename__ = 'courses'
    id = Column(Integer, primary_key=True, index=True)
    subject_name = Column(String, unique=True)
    course_code = Column(String, unique=True)
    qualified_teachers = relationship("User", secondary=teacher_qualifications, back_populates="qualified_courses")

# --- Operational Tables ---
class MasterTimetable(Base):
    __tablename__ = 'master_timetable'
    id = Column(Integer, primary_key=True, index=True)
    day_of_week = Column(String)
    start_time = Column(Time)
    end_time = Column(Time)
    classroom_id = Column(Integer, ForeignKey('classrooms.id'))
    teacher_id = Column(Integer, ForeignKey('users.id'))
    subject_name = Column(String)
    course_id = Column(Integer, ForeignKey('courses.id'), nullable=True) 
    student_group_id = Column(Integer, ForeignKey('student_groups.id'), nullable=True)
    semester = Column(Integer)
    section = Column(String)
    classroom = relationship("Classroom")
    teacher = relationship("User")
    course = relationship("Course")
    student_group = relationship("StudentGroup")

class Booking(Base):
    __tablename__ = 'bookings'
    id = Column(Integer, primary_key=True, index=True)
    booking_date = Column(Date)
    start_time = Column(Time)
    end_time = Column(Time)
    status = Column(SQLAlchemyEnum(BookingStatus))
    classroom_id = Column(Integer, ForeignKey('classrooms.id'))
    master_timetable_id = Column(Integer, ForeignKey('master_timetable.id'), nullable=True)
    master_timetable = relationship("MasterTimetable")
    subject_name = Column(String, nullable=True)
    requested_by_id = Column(Integer, ForeignKey('users.id'), nullable=True)
    approved_by_id = Column(Integer, ForeignKey('users.id'), nullable=True)
    classroom = relationship("Classroom")
    requested_by = relationship("User", foreign_keys=[requested_by_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])