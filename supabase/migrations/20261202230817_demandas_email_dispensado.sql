ALTER TABLE public.demandas_email_pendentes
DROP CONSTRAINT demandas_email_pendentes_situacao_check;
ALTER TABLE public.demandas_email_pendentes
ADD CONSTRAINT demandas_email_pendentes_situacao_check
CHECK (situacao IN ('pendente','enviando','enviado','erro','dispensado'));
