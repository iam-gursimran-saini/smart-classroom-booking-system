from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# IMPORTANT: Remember to replace 'your_password' with your actual PostgreSQL password.
DATABASE_URL = "postgresql://postgres:$immu+1810@localhost/classroom_booking"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()