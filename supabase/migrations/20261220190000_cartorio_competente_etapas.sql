alter table public.etapas
  add column cartorio_registro text,
  add column protocolo_acesso_registro text,
  add constraint etapas_cartorio_registro_valido
    check (cartorio_registro is null or cartorio_registro in ('1','2','3','4','5','6','7','8','9')),
  add constraint etapas_protocolo_acesso_segundo_oficio
    check (protocolo_acesso_registro is null or
      (cartorio_registro is not distinct from '2' and char_length(protocolo_acesso_registro) between 1 and 100
        and protocolo_acesso_registro !~ '[[:cntrl:]]'));
