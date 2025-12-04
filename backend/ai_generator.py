import random
from sqlalchemy.orm import Session
from sqlalchemy.orm import joinedload
from models import Course, StudentGroup, Classroom, User, MasterTimetable, Booking, RoomType
import datetime

# --- Constants ---
TIME_SLOTS = [
    (datetime.time(9, 30), datetime.time(10, 30)),
    (datetime.time(10, 30), datetime.time(11, 30)),
    (datetime.time(11, 30), datetime.time(12, 30)),
    (datetime.time(13, 30), datetime.time(14, 30)),
    (datetime.time(14, 30), datetime.time(15, 30)),
    (datetime.time(15, 30), datetime.time(16, 30)),
]
DAYS_OF_WEEK = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"]

# --- Genetic Algorithm Configuration ---
POPULATION_SIZE = 100
NUM_GENERATIONS = 500
MUTATION_RATE = 0.05

# --- Helper Classes ---
class Gene:
    """Represents a single class: (Group, Course, Teacher, Room, Day, Time)"""
    def __init__(self, group, course, teacher, room, day, time_slot):
        self.group = group
        self.course = course
        self.teacher = teacher
        self.room = room
        self.day = day
        self.time_slot = time_slot

class Chromosome:
    """Represents a full timetable (a list of Genes)"""
    def __init__(self, genes):
        self.genes = genes
        self.fitness = 0

# --- Core AI Functions ---

def create_random_chromosome(groups, courses, teachers, rooms):
    """Creates one random timetable."""
    genes = []
    # For each group, schedule all their required courses
    for group in groups:
        # This is a simplification; a real system would have a "courses_per_group" list
        for course in courses: 
            # Find a qualified teacher
            qualified_teachers = [t for t in teachers if course in t.qualified_courses]
            if not qualified_teachers:
                continue # Skip if no teacher can teach this

            gene = Gene(
                group=group,
                course=course,
                teacher=random.choice(qualified_teachers),
                room=random.choice(rooms),
                day=random.choice(DAYS_OF_WEEK),
                time_slot=random.choice(TIME_SLOTS)
            )
            genes.append(gene)
    return Chromosome(genes)

def calculate_fitness(chromosome: Chromosome):
    """The "Judge". Scores a timetable based on conflicts."""
    fitness = 0
    
    # Use sets for O(1) lookups, making this much faster
    teacher_time_slots = set()
    room_time_slots = set()
    group_time_slots = set()

    for gene in chromosome.genes:
        # --- Hard Constraints (Big Penalties) ---
        
        # 1. Teacher Conflict
        teacher_slot = (gene.teacher.id, gene.day, gene.time_slot)
        if teacher_slot in teacher_time_slots:
            fitness -= 1000
        else:
            teacher_time_slots.add(teacher_slot)

        # 2. Room Conflict
        room_slot = (gene.room.id, gene.day, gene.time_slot)
        if room_slot in room_time_slots:
            fitness -= 1000
        else:
            room_time_slots.add(room_slot)

        # 3. Group Conflict
        group_slot = (gene.group.id, gene.day, gene.time_slot)
        if group_slot in group_time_slots:
            fitness -= 1000
        else:
            group_time_slots.add(group_slot)
            
        # --- Soft Constraints (Small Bonuses) ---
        
        # 1. Prefer Lecture Halls for non-labs
        if gene.room.room_type == RoomType.LECTURE_HALL:
             fitness += 5
        
        # 2. Prefer labs for labs
        if "LAB" in gene.course.subject_name.upper() and gene.room.room_type == RoomType.LAB:
            fitness += 20

    chromosome.fitness = fitness
    return fitness

def selection(population):
    """Selects the top 50% of the population to be parents."""
    population.sort(key=lambda x: x.fitness, reverse=True)
    return population[:len(population) // 2]

def crossover(parent1, parent2):
    """Breeds two parents to create a new child."""
    crossover_point = random.randint(1, len(parent1.genes) - 1)
    child_genes = parent1.genes[:crossover_point] + parent2.genes[crossover_point:]
    return Chromosome(child_genes)

def mutate(chromosome, groups, courses, teachers, rooms):
    """Applies random changes to a timetable."""
    for i in range(len(chromosome.genes)):
        if random.random() < MUTATION_RATE:
            # Change a random aspect of this class
            chromosome.genes[i].room = random.choice(rooms)
            chromosome.genes[i].day = random.choice(DAYS_OF_WEEK)
            chromosome.genes[i].time_slot = random.choice(TIME_SLOTS)
    return chromosome

# --- Main Generator Function ---
def run_ai_generator(db: Session):
    """The main function that runs the full evolution process."""
    print("AI Generator: Starting...")
    
    # 1. Get all "ingredients" from the database
    groups = db.query(StudentGroup).all()
    courses = db.query(Course).all()
    teachers = db.query(User).filter(User.role == "TEACHER").options(joinedload(User.qualified_courses)).all()
    rooms = db.query(Classroom).all()
    
    if not all([groups, courses, teachers, rooms]):
        raise ValueError("Not enough ingredients in database to generate a timetable. Please check Courses, Groups, Teachers, and Rooms.")

    # 2. Create initial random population
    print("AI Generator: Creating initial population...")
    population = [create_random_chromosome(groups, courses, teachers, rooms) for _ in range(POPULATION_SIZE)]

    # 3. Run the evolution
    for gen in range(NUM_GENERATIONS):
        # Calculate fitness for all
        for chromo in population:
            calculate_fitness(chromo)
        
        # Select the best
        parents = selection(population)
        
        # Create the next generation
        next_generation = parents # Keep the best
        
        # Breed new children
        while len(next_generation) < POPULATION_SIZE:
            parent1 = random.choice(parents)
            parent2 = random.choice(parents)
            child = crossover(parent1, parent2)
            child = mutate(child, groups, courses, teachers, rooms)
            next_generation.append(child)
            
        population = next_generation
        
        if gen % 50 == 0:
            print(f"AI Generator: Generation {gen}... Best Fitness: {parents[0].fitness}")

    # 4. Get the best timetable
    for chromo in population:
        calculate_fitness(chromo)
    population.sort(key=lambda x: x.fitness, reverse=True)
    best_timetable = population[0]
    
    print(f"AI Generator: Finished. Best timetable fitness: {best_timetable.fitness}")
    
    # 5. Save the best timetable to the database
    # Clear the old MasterTimetable and daily bookings
    db.query(Booking).delete()
    db.query(MasterTimetable).delete()
    
    # FIX: Initialize the list before the loop
    new_master_entries = []
    for gene in best_timetable.genes:
        new_entry = MasterTimetable(
            day_of_week=gene.day,
            start_time=gene.time_slot[0],
            end_time=gene.time_slot[1],
            classroom_id=gene.room.id,
            teacher_id=gene.teacher.id,
            course_id=gene.course.id,
            student_group_id=gene.group.id,
            # Fill in other details from the course/group
            subject_name=gene.course.subject_name,
            semester=gene.group.semester,
            section=gene.group.section
        )
        # BUG FIX: Use 'new_master_entries' instead of 'new_entries'
        new_master_entries.append(new_entry) 
        
    db.add_all(new_master_entries) # BUG FIX: Use 'new_master_entries'
    db.commit()
    
    print(f"AI Generator: Successfully saved {len(new_master_entries)} classes to MasterTimetable.")
    return best_timetable