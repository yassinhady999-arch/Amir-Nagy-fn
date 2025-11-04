-- Add password column to students table for password recovery
ALTER TABLE public.students 
ADD COLUMN password TEXT;