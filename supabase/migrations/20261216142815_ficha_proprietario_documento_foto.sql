-- Ficha do proprietário: além das 5 contas, documento com foto (frente e verso).
alter table public.fichas_cadastrais_proprietarios drop constraint fichas_cadastrais_proprietarios_documentos_check;
alter table public.fichas_cadastrais_proprietarios add constraint fichas_cadastrais_proprietarios_documentos_check
  check (jsonb_typeof(documentos) = 'array' and jsonb_array_length(documentos) <= 7);
