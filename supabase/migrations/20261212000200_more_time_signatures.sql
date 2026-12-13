-- Aceita mais compassos. Mantenha igual a TIME_SIGNATURES em src/lib/constants.ts.
alter table public.songs
  drop constraint songs_time_signature_check,
  add constraint songs_time_signature_check check (
    time_signature in ('2/2', '2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '3/8', '5/8', '6/8', '7/8', '9/8', '12/8')
  );
