import datetime, csv, io
from sqlalchemy.orm import Session, joinedload
from models import Classroom, Booking, MasterTimetable, BookingStatus, User, Course, StudentGroup
import schemas
# NEW: Import the AI generator
import ai_generator

def get_user_by_email(db: Session, email: str): return db.query(User).filter(User.email == email).first()

def _format_booking_slot(booking_obj: Booking | None, classroom: Classroom, time_slot: tuple, for_date: datetime.date) -> schemas.BookingSlot:
    start_time, end_time = time_slot
    if booking_obj:
        teacher_name = "N/A"; subject_name = "N/A"
        if booking_obj.master_timetable:
            if booking_obj.master_timetable.teacher: teacher_name = booking_obj.master_timetable.teacher.name
            if booking_obj.master_timetable.course: subject_name = booking_obj.master_timetable.course.subject_name
            elif booking_obj.master_timetable.subject_name: subject_name = booking_obj.master_timetable.subject_name
        elif booking_obj.requested_by:
            teacher_name = booking_obj.requested_by.name; subject_name = booking_obj.subject_name
        return schemas.BookingSlot(booking_id=booking_obj.id, status=booking_obj.status, start_time=booking_obj.start_time, end_time=booking_obj.end_time, subject=subject_name, teacher=teacher_name, requested_by=booking_obj.requested_by.name if booking_obj.requested_by else None, room_number=classroom.room_number, booking_date=booking_obj.booking_date, classroom_id=classroom.id)
    else:
        return schemas.BookingSlot(status=BookingStatus.AVAILABLE, start_time=start_time, end_time=end_time, room_number=classroom.room_number, booking_date=for_date, classroom_id=classroom.id)

def get_daily_schedule(db: Session, for_date: datetime.date):
    day_name = for_date.strftime("%A").upper()
    if not db.query(Booking).filter(Booking.booking_date == for_date, Booking.master_timetable_id != None).first() and db.query(MasterTimetable).count() > 0:
        master_lectures = db.query(MasterTimetable).filter(MasterTimetable.day_of_week == day_name).all()
        for ml in master_lectures:
            conflict = db.query(Booking).filter(Booking.booking_date == for_date, Booking.classroom_id == ml.classroom_id, Booking.start_time == ml.start_time).first()
            if not conflict:
                db.add(Booking(booking_date=for_date, start_time=ml.start_time, end_time=ml.end_time, classroom_id=ml.classroom_id, master_timetable_id=ml.id, status=BookingStatus.SCHEDULED))
        db.commit()
    time_slots = [(datetime.time(9, 30), datetime.time(10, 30)),(datetime.time(10, 30), datetime.time(11, 30)),(datetime.time(11, 30), datetime.time(12, 30)),(datetime.time(13, 30), datetime.time(14, 30)),(datetime.time(14, 30), datetime.time(15, 30)),(datetime.time(15, 30), datetime.time(16, 30))]
    all_classrooms = db.query(Classroom).order_by(Classroom.room_number).all()
    todays_bookings = db.query(Booking).filter(Booking.booking_date == for_date).options(joinedload(Booking.master_timetable).joinedload(MasterTimetable.teacher), joinedload(Booking.master_timetable).joinedload(MasterTimetable.course), joinedload(Booking.requested_by)).all()
    booking_map = {(b.classroom_id, b.start_time): b for b in todays_bookings}
    full_schedule = [schemas.ClassroomSchedule(classroom_id=room.id, room_number=room.room_number, schedule=[_format_booking_slot(booking_map.get((room.id, start)), room, (start, end), for_date) for start, end in time_slots]) for room in all_classrooms]
    return full_schedule

def request_booking(db: Session, request: schemas.BookingRequestCreate, user: User):
    if db.query(Booking).filter(Booking.booking_date == request.booking_date, Booking.classroom_id == request.classroom_id, Booking.start_time == request.start_time).first():
        raise ValueError("This time slot is already occupied or scheduled.")
    new_status = BookingStatus.PENDING; approved_by_id = None
    request_start_datetime = datetime.datetime.combine(request.booking_date, request.start_time)
    now = datetime.datetime.now()
    if now <= request_start_datetime <= (now + datetime.timedelta(minutes=60)):
        new_status = BookingStatus.APPROVED; approved_by_id = user.id 
    new_request = Booking(booking_date=request.booking_date, start_time=request.start_time, end_time=request.end_time, status=new_status, subject_name=request.subject_name, requested_by_id=user.id, approved_by_id=approved_by_id, classroom_id=request.classroom_id)
    db.add(new_request); db.commit(); db.refresh(new_request)
    return new_request

def get_pending_requests(db: Session): return db.query(Booking).options(joinedload(Booking.requested_by), joinedload(Booking.classroom)).filter(Booking.status == BookingStatus.PENDING).order_by(Booking.booking_date, Booking.start_time).all()

def approve_booking(db: Session, booking_id: int, hod: User):
    booking = db.query(Booking).get(booking_id)
    if not booking or booking.status != BookingStatus.PENDING: raise ValueError("Booking not found or not pending.")
    booking.status = BookingStatus.APPROVED; booking.approved_by_id = hod.id
    db.commit(); db.refresh(booking)
    return booking

def reject_booking(db: Session, booking_id: int, hod: User):
    booking = db.query(Booking).get(booking_id)
    if not booking or booking.status != BookingStatus.PENDING: raise ValueError("Booking not found or not pending.")
    db.delete(booking); db.commit()

def confirm_booking(db: Session, booking_id: int, user: User):
    booking = db.query(Booking).options(joinedload(Booking.master_timetable)).get(booking_id)
    if not booking or booking.status != BookingStatus.SCHEDULED: raise ValueError("Booking not confirmable.")
    if booking.master_timetable and booking.master_timetable.teacher_id != user.id: raise ValueError("User not authorized.")
    booking.status = BookingStatus.CONFIRMED
    db.commit(); db.refresh(booking)
    return booking

def release_unconfirmed_bookings(db: Session):
    now = datetime.datetime.now(datetime.timezone.utc).date()
    current_time = datetime.datetime.now(datetime.timezone.utc).time()
    bookings_to_release = db.query(Booking).filter(Booking.booking_date == now, Booking.status == BookingStatus.SCHEDULED, Booking.start_time < current_time).all()
    if bookings_to_release:
        for booking in bookings_to_release: booking.status = BookingStatus.RELEASED
        db.commit()
    return len(bookings_to_release)

def process_timetable_upload(db: Session, file_contents: str):
    db.query(MasterTimetable).delete()
    db.commit()
    teachers = {t.name: t for t in db.query(User).all()}; classrooms = {c.room_number: c for c in db.query(Classroom).all()}
    courses = {c.subject_name: c for c in db.query(Course).all()}
    groups = {g.name: g for g in db.query(StudentGroup).all()}
    reader = csv.DictReader(io.StringIO(file_contents))
    new_entries = []
    for row in reader:
        teacher = teachers.get(row.get("Teacher"))
        classroom = classrooms.get(row.get("Room"))
        course = courses.get(row.get("Subject"))
        group_name = row.get("StudentGroup") # Use direct name from CSV
        group = groups.get(group_name)
        
        if teacher and classroom and course and group:
            new_entries.append(MasterTimetable(day_of_week=row["Day"].upper(), start_time=datetime.time.fromisoformat(row["StartTime"]), end_time=datetime.time.fromisoformat(row["EndTime"]), subject_name=row["Subject"], semester=int(row["Semester"]), section=row["Section"], classroom_id=classroom.id, teacher_id=teacher.id, course_id=course.id, student_group_id=group.id))
    if new_entries:
        db.add_all(new_entries); db.commit()
    return len(new_entries)

def create_course(db: Session, course: schemas.CourseCreate):
    db_course = db.query(Course).filter(Course.course_code == course.course_code).first()
    if db_course: raise ValueError("Course code already exists")
    db_course = Course(subject_name=course.subject_name, course_code=course.course_code)
    db.add(db_course); db.commit(); db.refresh(db_course)
    return db_course

def get_courses(db: Session): return db.query(Course).options(joinedload(Course.qualified_teachers)).all()

def create_student_group(db: Session, group: schemas.StudentGroupCreate):
    db_group = db.query(StudentGroup).filter(StudentGroup.name == group.name).first()
    if db_group: raise ValueError("Student group name already exists")
    db_group = StudentGroup(**group.model_dump())
    db.add(db_group); db.commit(); db.refresh(db_group)
    return db_group

def get_student_groups(db: Session): return db.query(StudentGroup).all()

def get_teachers(db: Session):
    return db.query(User).filter(User.role == "TEACHER").options(joinedload(User.qualified_courses)).all()

def assign_teacher_to_course(db: Session, teacher_id: int, course_id: int):
    teacher = db.query(User).options(joinedload(User.qualified_courses)).get(teacher_id)
    course = db.query(Course).get(course_id)
    if not teacher or not course: raise ValueError("Teacher or Course not found")
    if course in teacher.qualified_courses: raise ValueError("Teacher already assigned to this course")
    teacher.qualified_courses.append(course)
    db.commit()
    db.refresh(teacher)
    return teacher

def get_schedule_for_teacher(db: Session, user: User, for_date: datetime.date):
    scheduled_bookings = db.query(Booking).join(MasterTimetable).filter(Booking.booking_date == for_date, MasterTimetable.teacher_id == user.id).options(joinedload(Booking.classroom)).all()
    ad_hoc_bookings = db.query(Booking).filter(Booking.booking_date == for_date, Booking.requested_by_id == user.id).options(joinedload(Booking.classroom)).all()
    all_bookings = list(set(scheduled_bookings + ad_hoc_bookings))
    all_bookings.sort(key=lambda b: b.start_time) 
    return all_bookings

# --- NEW: AI Generator Function ---
def run_generator_task(db: Session):
    """Wrapper function to run the AI generator."""
    try:
        ai_generator.run_ai_generator(db)
    except Exception as e:
        print(f"Error during AI generation: {e}")
        db.rollback()