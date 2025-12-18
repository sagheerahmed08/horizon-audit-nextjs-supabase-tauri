-- Update SOP categories to match UI
-- Changes from: auditing, compliance, taxation, payroll, advisory, general
-- To: auditing, operations, compliance, documentation, training, quality assurance

-- First, update existing records to map old categories to new ones
update public.sops 
set category = case 
  when category = 'taxation' then 'compliance'
  when category = 'payroll' then 'operations'
  when category = 'advisory' then 'compliance'
  when category = 'general' then 'documentation'
  else category
end;

-- Now alter the check constraint
alter table public.sops 
drop constraint if exists sops_category_check;

alter table public.sops 
add constraint sops_category_check 
check (category in ('auditing','operations','compliance','documentation','training','quality assurance'));

-- Update default value
alter table public.sops 
alter column category set default 'auditing';

