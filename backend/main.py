import datetime, asyncio
from typing import Annotated, List
from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect, BackgroundTasks, UploadFile, File
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
import crud, models, schemas, auth
from database import SessionLocal
from connection_manager import manager

app = FastAPI(title="Professional Classroom Management API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

async def notify_clients(): await manager.broadcast("schedule_update")

async def release_scheduler():
    while True:
        await asyncio.sleep(60)
        db = SessionLocal()
        try:
            if crud.release_unconfirmed_bookings(db) > 0: await notify_clients()
        finally: db.close()

@app.on_event("startup")
async def on_startup(): asyncio.create_task(release_scheduler())

# --- Auth Endpoints ---
@app.post("/token", response_model=schemas.Token)
def login(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, email=form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    return {"access_token": auth.create_access_token(data={"sub": user.email}), "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.UserSchema)
def get_current_user(current_user: Annotated[models.User, Depends(auth.get_current_user)]):
    return current_user

# --- Schedule Endpoints ---
@app.get("/api/v1/schedule", response_model=List[schemas.ClassroomSchedule])
def get_schedule(db: Session = Depends(get_db)):
    return crud.get_daily_schedule(db, for_date=datetime.date.today())

@app.get("/api/v1/my-schedule", response_model=List[schemas.BookingSlot])
def get_my_schedule(user: Annotated[models.User, Depends(auth.get_current_user)], db: Session = Depends(get_db)):
    bookings = crud.get_schedule_for_teacher(db, user=user, for_date=datetime.date.today())
    return [crud._format_booking_slot(b, b.classroom, (b.start_time, b.end_time), b.booking_date) for b in bookings]

@app.post("/api/v1/bookings/request", response_model=schemas.BookingSlot)
async def request_booking(request: schemas.BookingRequestCreate, background_tasks: BackgroundTasks, user: Annotated[models.User, Depends(auth.get_current_user)], db: Session = Depends(get_db)):
    try:
        new_request = crud.request_booking(db, request=request, user=user)
        background_tasks.add_task(notify_clients)
        classroom = db.query(models.Classroom).get(new_request.classroom_id)
        return crud._format_booking_slot(new_request, classroom, (new_request.start_time, new_request.end_time), new_request.booking_date)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/v1/bookings/{booking_id}/confirm", response_model=schemas.BookingSlot)
async def confirm_booking_endpoint(booking_id: int, background_tasks: BackgroundTasks, user: Annotated[models.User, Depends(auth.get_current_user)], db: Session = Depends(get_db)):
    try:
        booking = crud.confirm_booking(db, booking_id=booking_id, user=user)
        background_tasks.add_task(notify_clients)
        classroom = db.query(models.Classroom).get(booking.classroom_id)
        return crud._format_booking_slot(booking, classroom, (booking.start_time, booking.end_time), booking.booking_date)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))

# --- HOD Admin Endpoints ---
@app.get("/api/v1/admin/pending-requests", response_model=List[schemas.BookingSlot])
def get_pending(hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    requests = crud.get_pending_requests(db)
    return [crud._format_booking_slot(req, req.classroom, (req.start_time, req.end_time), req.booking_date) for req in requests]

@app.post("/api/v1/admin/bookings/{booking_id}/approve", response_model=schemas.BookingSlot)
async def approve(booking_id: int, background_tasks: BackgroundTasks, hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    try:
        booking = crud.approve_booking(db, booking_id=booking_id, hod=hod)
        background_tasks.add_task(notify_clients)
        classroom = db.query(models.Classroom).get(booking.classroom_id)
        return crud._format_booking_slot(booking, classroom, (booking.start_time, booking.end_time), booking.booking_date)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
@app.post("/api/v1/admin/bookings/{booking_id}/reject")
async def reject(booking_id: int, background_tasks: BackgroundTasks, hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    crud.reject_booking(db, booking_id=booking_id, hod=hod)
    background_tasks.add_task(notify_clients)
    return {"message": "Booking rejected."}

@app.post("/api/v1/admin/upload-timetable")
async def upload_timetable(background_tasks: BackgroundTasks, hod: Annotated[models.User, Depends(auth.require_hod_role)], file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.csv'): raise HTTPException(status_code=400, detail="Please upload a CSV file.")
    try:
        contents = (await file.read()).decode('utf-8')
        crud.process_timetable_upload(db, file_contents=contents)
        today = datetime.date.today()
        db.query(models.Booking).filter(models.Booking.booking_date == today, models.Booking.master_timetable_id != None).delete(synchronize_session=False)
        db.commit()
        background_tasks.add_task(notify_clients)
        return {"message": "Timetable uploaded successfully. Schedule will now regenerate."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")

# --- AI Generator Ingredient Endpoints ---
@app.post("/api/v1/admin/courses", response_model=schemas.CourseSchema)
def create_course(course: schemas.CourseCreate, hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    try:
        return crud.create_course(db, course=course)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/v1/admin/courses", response_model=List[schemas.CourseSchema])
def get_courses(hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    return crud.get_courses(db)

@app.get("/api/v1/admin/teachers", response_model=List[schemas.UserSchema])
def get_teachers(hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    return crud.get_teachers(db)

@app.post("/api/v1/admin/student-groups", response_model=schemas.StudentGroupSchema)
def create_student_group(group: schemas.StudentGroupCreate, hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    try:
        return crud.create_student_group(db, group=group)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/v1/admin/student-groups", response_model=List[schemas.StudentGroupSchema])
def get_student_groups(hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    return crud.get_student_groups(db)

@app.post("/api/v1/admin/qualifications", response_model=schemas.UserSchema)
def assign_teacher_to_course(request: schemas.AssignTeacherRequest, hod: Annotated[models.User, Depends(auth.require_hod_role)], db: Session = Depends(get_db)):
    try:
        return crud.assign_teacher_to_course(db, teacher_id=request.teacher_id, course_id=request.course_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# --- NEW: AI Generator Task Endpoint ---
@app.post("/api/v1/admin/generator/start")
def start_ai_generator(
    background_tasks: BackgroundTasks,
    hod: Annotated[models.User, Depends(auth.require_hod_role)],
    db: Session = Depends(get_db)
):
    """
    Starts the AI timetable generator as a background task.
    """
    print("Received request to start AI generator...")
    background_tasks.add_task(crud.run_generator_task, db)
    background_tasks.add_task(notify_clients) # Notify clients to refetch
    return {"message": "AI timetable generator started in the background. Schedule will be published upon completion."}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True: await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)