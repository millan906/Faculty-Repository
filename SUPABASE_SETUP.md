# Supabase Setup

Run these SQL commands in your Supabase SQL editor:

```sql
-- Courses table
create table courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  instructor_id text not null,
  created_at timestamptz default now()
);

-- Course files table
create table course_files (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  name text not null,
  file_path text not null,
  url text not null,
  created_at timestamptz default now()
);

-- Discussion messages table
create table discussion_messages (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  author_name text not null,
  content text not null,
  is_instructor boolean default false,
  created_at timestamptz default now()
);
```

## Storage

1. Go to Storage in Supabase dashboard
2. Create a new bucket called `course-files`
3. Set it to **Public**
4. Add this storage policy to allow uploads:

```sql
-- Allow anyone to read
create policy "Public read" on storage.objects for select using (bucket_id = 'course-files');

-- Allow authenticated (instructor) to upload/delete
create policy "Auth upload" on storage.objects for insert with check (bucket_id = 'course-files');
create policy "Auth delete" on storage.objects for delete using (bucket_id = 'course-files');
```
