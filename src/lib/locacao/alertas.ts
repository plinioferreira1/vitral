type Apolice = { contrato_id:string|null; referencia:string|null; prazo:string|null };
type Conta = { contrato_id:string; tipo:string; vencimento:string|null; competencia:string; id:string };
type Conferencia = { contrato_id:string; tipo:string; competencia:string; status:string; id:string };
export type Alerta = { id:string; titulo:string; detalhe:string; href:string; data:string|null };
export type Alertas = { seguros:Alerta[]; semSeguro:number; encargos:Alerta[]; conferencias:Alerta[] };

export function alertasCarteira(contratos:{id:string;numero:string}[], apolices:Apolice[], contas:Conta[],
  verificacoes:Conferencia[], hoje:string, limite:string):Alertas {
  const ativos = new Map(contratos.map(c=>[c.id,c.numero]));
  const seguros:Alerta[]=[], encargos:Alerta[]=[], conferencias:Alerta[]=[];
  let semSeguro=0;
  for(const c of contratos){
    const periodos=apolices.filter(p=>p.contrato_id===c.id && p.referencia && p.prazo && p.referencia<=p.prazo)
      .sort((a,b)=>a.referencia!.localeCompare(b.referencia!));
    if(!periodos.length){semSeguro++;continue;}
    const atual=periodos.filter(p=>p.referencia!<=hoje).map(p=>p.prazo!).sort().at(-1);
    let fim=atual;
    // Uma apólice futura só substitui a atual no alerta quando não há intervalo descoberto.
    if(fim && fim>=hoje) for(const p of periodos){
      if(Date.parse(p.referencia!)-Date.parse(fim)<=86400000 && p.prazo!>fim) fim=p.prazo!;
    }
    if(fim && fim>limite)continue;
    seguros.push({id:c.id,titulo:c.numero,data:fim??periodos[0].referencia,
      detalhe:!fim?"Cobertura a iniciar":fim<hoje?"Apólice vencida":"Vencimento da apólice",
      href:"/locacao/operacao?aba=seguro&contrato="+c.id});
  }
  for(const conta of contas){
    const titulo=ativos.get(conta.contrato_id);
    if(!titulo || !["condominio","iptu"].includes(conta.tipo))continue;
    const situacao=!conta.vencimento?"sem vencimento":conta.vencimento<hoje?"em atraso":"em aberto";
    encargos.push({id:conta.id,titulo,data:conta.vencimento,detalhe:(conta.tipo==="iptu"?"IPTU/TLP":"Condomínio")+" "+situacao+" · "+conta.competencia.slice(0,7).split("-").reverse().join("/"),
      href:"/locacao/"+conta.contrato_id+"#contas-contrato"});
  }
  for(const v of verificacoes){
    const titulo=ativos.get(v.contrato_id);
    if(!titulo || !["condominio","iptu_tlp"].includes(v.tipo))continue;
    const estado=v.status==="com_debitos"?"Débito identificado":v.status==="aguardando_administradora"?"Aguardando resposta":"A conferir";
    conferencias.push({id:v.id,titulo,data:v.competencia,detalhe:estado+" · "+(v.tipo==="condominio"?"Condomínio":"IPTU/TLP"),
      href:"/locacao/debitos?mes="+v.competencia.slice(0,7)+"&tipo="+v.tipo+"&detalhe="+v.contrato_id});
  }
  const ordenar=(a:Alerta,b:Alerta)=>(a.data??"9999").localeCompare(b.data??"9999");
  return {seguros:seguros.sort(ordenar),semSeguro,encargos:encargos.sort(ordenar),conferencias:conferencias.sort(ordenar)};
}
