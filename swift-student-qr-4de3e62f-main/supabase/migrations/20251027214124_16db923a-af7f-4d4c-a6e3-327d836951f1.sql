-- Create exams table
CREATE TABLE public.exams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR NOT NULL,
  grade VARCHAR NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by VARCHAR DEFAULT 'admin'
);

-- Create exam questions table
CREATE TABLE public.exam_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer VARCHAR NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create exam results table
CREATE TABLE public.exam_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  answers JSONB
);

-- Create educational content table
CREATE TABLE public.educational_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR NOT NULL,
  description TEXT,
  content_type VARCHAR NOT NULL,
  content_url TEXT,
  grade VARCHAR NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by VARCHAR DEFAULT 'admin'
);

-- Create student questions table
CREATE TABLE public.student_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT,
  is_answered BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  answered_at TIMESTAMP WITH TIME ZONE
);

-- Create payments table
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  payment_method VARCHAR,
  status VARCHAR DEFAULT 'pending',
  notes TEXT
);

-- Enable RLS
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educational_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for exams
CREATE POLICY "Anyone can view exams" ON public.exams FOR SELECT USING (true);
CREATE POLICY "Anyone can insert exams" ON public.exams FOR INSERT WITH CHECK (true);

-- RLS Policies for exam_questions
CREATE POLICY "Anyone can view exam questions" ON public.exam_questions FOR SELECT USING (true);
CREATE POLICY "Anyone can insert exam questions" ON public.exam_questions FOR INSERT WITH CHECK (true);

-- RLS Policies for exam_results
CREATE POLICY "Anyone can view exam results" ON public.exam_results FOR SELECT USING (true);
CREATE POLICY "Anyone can insert exam results" ON public.exam_results FOR INSERT WITH CHECK (true);

-- RLS Policies for educational_content
CREATE POLICY "Anyone can view educational content" ON public.educational_content FOR SELECT USING (true);
CREATE POLICY "Anyone can insert educational content" ON public.educational_content FOR INSERT WITH CHECK (true);

-- RLS Policies for student_questions
CREATE POLICY "Anyone can view student questions" ON public.student_questions FOR SELECT USING (true);
CREATE POLICY "Anyone can insert student questions" ON public.student_questions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update student questions" ON public.student_questions FOR UPDATE USING (true);

-- RLS Policies for payments
CREATE POLICY "Anyone can view payments" ON public.payments FOR SELECT USING (true);
CREATE POLICY "Anyone can insert payments" ON public.payments FOR INSERT WITH CHECK (true);