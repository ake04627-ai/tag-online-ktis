-- สร้างตารางสำหรับเก็บข้อมูล TAG
CREATE TABLE public.tags (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tag_no TEXT NOT NULL UNIQUE,
    reporter_name TEXT NOT NULL,
    division_id INTEGER NOT NULL,
    department_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    problem_desc TEXT,
    status TEXT DEFAULT 'open', -- 'open' หรือ 'closed'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ตั้งค่า Security (Row Level Security) เพื่อให้สามารถ Insert/Select ผ่าน Web App ได้
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

-- อนุญาตให้อ่านข้อมูลได้ทั้งหมด (สำหรับผู้ใช้ทั่วไป)
CREATE POLICY "Allow public read access" 
ON public.tags FOR SELECT 
USING (true);

-- อนุญาตให้เพิ่มข้อมูลได้ (สำหรับเปิด TAG ใหม่)
CREATE POLICY "Allow public insert access" 
ON public.tags FOR INSERT 
WITH CHECK (true);

-- อนุญาตให้แก้ไขข้อมูลได้ (สำหรับตอนปิด TAG)
CREATE POLICY "Allow public update access" 
ON public.tags FOR UPDATE 
USING (true);
