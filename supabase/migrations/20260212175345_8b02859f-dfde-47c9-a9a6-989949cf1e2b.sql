-- Create logos storage bucket if it doesn't exist
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

-- Create RLS policy for logos bucket - members can upload/view their company logos
create policy "Members can upload logos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'logos' 
  and (
    select is_company_member((storage.foldername(name))[1]::uuid)
  )
);

create policy "Members can view logos"
on storage.objects
for select
to authenticated
using (bucket_id = 'logos');

create policy "Members can delete their logos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'logos'
  and (
    select is_company_member((storage.foldername(name))[1]::uuid)
  )
);