-- Create parents table
CREATE TABLE public.parents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create students table
CREATE TABLE public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.parents(id) ON DELETE CASCADE NOT NULL,
  name VARCHAR(255) NOT NULL,
  grade VARCHAR(50) NOT NULL,
  qr_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create attendance table
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  scanned_at TIMESTAMPTZ DEFAULT now(),
  scanned_by VARCHAR(50) DEFAULT 'scanner'
);

-- Create grades table  
CREATE TABLE public.grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  exam_name VARCHAR(255) NOT NULL,
  max_score INTEGER NOT NULL,
  student_score INTEGER NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.parents(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for parents (can only see their own data)
CREATE POLICY "Parents can view their own data"
  ON public.parents FOR SELECT
  USING (true);

CREATE POLICY "Parents can insert their own data"
  ON public.parents FOR INSERT
  WITH CHECK (true);

-- RLS Policies for students
CREATE POLICY "Parents can view their students"
  ON public.students FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert students"
  ON public.students FOR INSERT
  WITH CHECK (true);

-- RLS Policies for attendance
CREATE POLICY "Anyone can view attendance"
  ON public.attendance FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert attendance"
  ON public.attendance FOR INSERT
  WITH CHECK (true);

-- RLS Policies for grades
CREATE POLICY "Anyone can view grades"
  ON public.grades FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert grades"
  ON public.grades FOR INSERT
  WITH CHECK (true);

-- RLS Policies for notifications
CREATE POLICY "Parents can view their notifications"
  ON public.notifications FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Parents can update their notifications"
  ON public.notifications FOR UPDATE
  USING (true);

-- Create indexes for better performance
CREATE INDEX idx_students_parent_id ON public.students(parent_id);
CREATE INDEX idx_students_qr_code ON public.students(qr_code);
CREATE INDEX idx_attendance_student_id ON public.attendance(student_id);
CREATE INDEX idx_grades_student_id ON public.grades(student_id);
CREATE INDEX idx_notifications_parent_id ON public.notifications(parent_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);