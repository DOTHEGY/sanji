begin;
create or replace function public.sanji_partyum_copy_save(p_owner uuid,p_id uuid,p_version integer,p_subject text,p_body text)
returns public.sanji_template_library language plpgsql security definer set search_path='' as $$
declare r public.sanji_template_library;
begin
 if not exists(select 1 from public.sanji_members where user_id=p_owner) then raise exception '권한 없음'; end if;
 if p_subject is null or btrim(p_subject)='' or length(p_subject)>200 or p_subject ~ E'[\\r\\n]'
    or p_body is null or btrim(p_body)='' or length(p_body)>15000 then raise exception '제목과 본문을 확인하세요'; end if;
 update public.sanji_template_library set data=data||jsonb_build_object('subject',p_subject,'body',p_body),
   version=version+1,updated=now()
 where owner=p_owner and id=p_id and version=p_version and not archived
   and data->>'purpose'='youtube_project_copy_wedding'
 returning * into r;
 if not found then raise exception '더파티움 카피가 변경되었거나 접근할 수 없습니다. 다시 불러오세요'; end if;
 insert into public.sanji_template_library_versions(template_id,owner,version,data,archived)
 values(r.id,p_owner,r.version,r.data,r.archived);
 return r;
end $$;
revoke all on function public.sanji_partyum_copy_save(uuid,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.sanji_partyum_copy_save(uuid,uuid,integer,text,text) to service_role;
commit;
