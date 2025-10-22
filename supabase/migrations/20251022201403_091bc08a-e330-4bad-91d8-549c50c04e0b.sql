-- Enable real-time for content_jobs table
ALTER TABLE public.content_jobs REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.content_jobs;