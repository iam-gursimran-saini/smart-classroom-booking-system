from sqlalchemy.orm import Session
from sqlalchemy import text
from database import SessionLocal, engine, Base
from models import Department, User, Classroom, RoomType, UserRole, StudentGroup, Course
import auth

def reset_database():
    print("--- Resetting Database ---")
    with engine.connect() as connection:
        with connection.begin():
            connection.execute(text('DROP SCHEMA public CASCADE; CREATE SCHEMA public;'))
    print("--- Database Reset Complete ---")
    print("Creating all tables from models.py...")
    Base.metadata.create_all(bind=engine)
    print("Tables created.")

def seed_data():
    reset_database()
    db: Session = SessionLocal()
    try:
        print("Seeding Departments...")
        depts = {
            "CSE": Department(name="Computer Science", code="CSE", block="Block 1"),
            "CS&AI": Department(name="CS & AI", code="CSAI", block="Block 1")
        }
        db.add_all(depts.values()); db.commit()
        for dept in depts.values(): db.refresh(dept)
        
        print("Seeding Users (HOD and Teachers)...")
        hod = User(name="DR. RAHUL HANS", email="hod@dav.com", hashed_password=auth.get_password_hash("hodpass"), department_id=depts["CS&AI"].id, role=UserRole.HOD)
        db.add(hod); db.commit(); db.refresh(hod)
        
        teachers_data = [
            {"name": "DR. NAVEEN BILANDI", "email": "naveen@dav.com", "dept": "CSE"},
            {"name": "DR. RAHUL HANS", "email": "rahul@dav.com", "dept": "CS&AI"},
            {"name": "DR. RIDHI KAPOOR", "email": "ridhi@dav.com", "dept": "CSE"},
            {"name": "SANGEETA MAM", "email": "sangeeta.m@dav.com", "dept": "CSE"},
            {"name": "MR. LOVEPREET", "email": "lovepreet@dav.com", "dept": "CSE"},
            {"name": "MR. SANJEEV DHIMAN", "email": "sanjeev@dav.com", "dept": "CSE"},
            {"name": "MR. OM DANG", "email": "om@dav.com", "dept": "CSE"},
            {"name": "MS. ANANYA", "email": "ananya@dav.com", "dept": "CSE"},
            {"name": "MS. BHAVYA", "email": "bhavya@dav.com", "dept": "CS&AI"},
            {"name": "MS. SHIKHA", "email": "shikha@dav.com", "dept": "CS&AI"},
            {"name": "MS. SANGEETA", "email": "sangeeta@dav.com", "dept": "CSE"},
            {"name": "MS. PRAVEEN", "email": "praveen@dav.com", "dept": "CS&AI"},
            {"name": "MS. MEHAK KOHLI", "email": "mehak@dav.com", "dept": "CSE"},
            {"name": "MR. NAVNEET", "email": "navneet@dav.com", "dept": "CSE"},
            {"name": "MS. BINDU BANSAL", "email": "bindu@dav.com", "dept": "CSE"},
        ]
        
        teachers_map = {hod.email: hod}
        hashed_password = auth.get_password_hash("teacherpass")
        for t_data in teachers_data:
            if not db.query(User).filter(User.email == t_data["email"]).first():
                teacher = User(name=t_data["name"], email=t_data["email"], hashed_password=hashed_password, department_id=depts[t_data["dept"]].id, role=UserRole.TEACHER)
                teachers_map[t_data["email"]] = teacher
                db.add(teacher)
        db.commit()
        for t in teachers_map.values(): db.refresh(t)

        print("Seeding Classrooms...")
        classrooms_data = [
            {"room_number": "201", "dept": "CSE"}, {"room_number": "210", "dept": "CSE"},
            {"room_number": "211", "dept": "CSE"}, {"room_number": "212", "dept": "CSE"},
            {"room_number": "215", "dept": "CSE"}, {"room_number": "216", "dept": "CSE"},
            {"room_number": "217", "dept": "CSE"}, {"room_number": "301", "dept": "CSE"},
            {"room_number": "310", "dept": "CSE"}, {"room_number": "311", "dept": "CSE"},
            {"room_number": "312", "dept": "CSE"}, {"room_number": "315", "dept": "CSE"},
            {"room_number": "316", "dept": "CS&AI"}, {"room_number": "317", "dept": "CSE"},
            {"room_number": "401", "dept": "CSE"},
            {"room_number": "202", "type": RoomType.LAB, "dept": "CSE"},
            {"room_number": "302", "type": RoomType.LAB, "dept": "CSE"},
            {"room_number": "402A", "type": RoomType.LAB, "dept": "CSE"},
            {"room_number": "402B", "type": RoomType.LAB, "dept": "CSE"},
            {"room_number": "421", "type": RoomType.LECTURE_HALL, "dept": "CS&AI"}
        ]
        for c in classrooms_data:
            if not db.query(Classroom).filter(Classroom.room_number == c["room_number"]).first():
                db.add(Classroom(room_number=c["room_number"], department_id=depts[c["dept"]].id, room_type=c.get("type", RoomType.LECTURE_HALL), capacity=60))
        db.commit()

        print("Seeding Example Courses, Student Groups, and Qualifications...")
        course1 = Course(subject_name="DIGITAL ELECTRONICS", course_code="CSE201")
        course2 = Course(subject_name="DS", course_code="CSE202")
        course3 = Course(subject_name="COA", course_code="CSE203")
        
        group1 = StudentGroup(name="D03A", semester=3, section="A")
        
        db.add_all([course1, course2, course3, group1])
        db.commit()
        
        # Set qualifications
        teachers_map["sangeeta@dav.com"].qualified_courses.append(course1)
        teachers_map["sanjeev@dav.com"].qualified_courses.append(course2)
        teachers_map["lovepreet@dav.com"].qualified_courses.append(course3)
        db.commit()

        print("\n✅ Initial setup complete. AI Generator ingredients are ready.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()