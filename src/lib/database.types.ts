export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      autorizacao_signatarios: {
        Row: {
          assinado_em: string | null
          assinatura_imagem: string | null
          autorizacao_id: string
          id: string
          ip_assinatura: string | null
          link_expira_em: string | null
          link_revogado_em: string | null
          nome_digitado: string | null
          nome_esperado: string
          ordem: number
          token: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          autorizacao_id: string
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado: string
          ordem?: number
          token?: string
        }
        Update: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          autorizacao_id?: string
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado?: string
          ordem?: number
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "autorizacao_signatarios_autorizacao_id_fkey"
            columns: ["autorizacao_id"]
            isOneToOne: false
            referencedRelation: "autorizacoes_venda"
            referencedColumns: ["id"]
          },
        ]
      }
      autorizacoes_venda: {
        Row: {
          assinado_em: string | null
          comissao_percentual: number | null
          conjuge_id: string | null
          criado_em: string
          criado_por: string | null
          exclusividade: boolean
          foro: string
          id: string
          imovel_id: string
          observacoes: string | null
          prazo_dias: number | null
          processo_id: string | null
          responsavel_id: string | null
          status: string
          tenant_id: string
          valor_imovel: number | null
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          comissao_percentual?: number | null
          conjuge_id?: string | null
          criado_em?: string
          criado_por?: string | null
          exclusividade?: boolean
          foro?: string
          id?: string
          imovel_id: string
          observacoes?: string | null
          prazo_dias?: number | null
          processo_id?: string | null
          responsavel_id?: string | null
          status?: string
          tenant_id: string
          valor_imovel?: number | null
          vendedor_id: string
        }
        Update: {
          assinado_em?: string | null
          comissao_percentual?: number | null
          conjuge_id?: string | null
          criado_em?: string
          criado_por?: string | null
          exclusividade?: boolean
          foro?: string
          id?: string
          imovel_id?: string
          observacoes?: string | null
          prazo_dias?: number | null
          processo_id?: string | null
          responsavel_id?: string | null
          status?: string
          tenant_id?: string
          valor_imovel?: number | null
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "autorizacoes_venda_conjuge_id_fkey"
            columns: ["conjuge_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autorizacoes_venda_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_arquivos: {
        Row: {
          avaliacao_id: string
          caminho_storage: string
          capa: boolean
          criado_em: string
          criado_por: string | null
          id: string
          legenda: string | null
          mime_type: string
          nome_arquivo: string
          ordem: number
          tamanho_bytes: number
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          caminho_storage: string
          capa?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          legenda?: string | null
          mime_type: string
          nome_arquivo: string
          ordem?: number
          tamanho_bytes: number
          tenant_id: string
          tipo: string
        }
        Update: {
          avaliacao_id?: string
          caminho_storage?: string
          capa?: boolean
          criado_em?: string
          criado_por?: string | null
          id?: string
          legenda?: string | null
          mime_type?: string
          nome_arquivo?: string
          ordem?: number
          tamanho_bytes?: number
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_arquivos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_arquivos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_arquivos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_assinaturas: {
        Row: {
          autorizada_em: string
          consentimento: string
          imagem: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          autorizada_em?: string
          consentimento: string
          imagem: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          autorizada_em?: string
          consentimento?: string
          imagem?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_assinaturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_assinaturas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_comparaveis: {
        Row: {
          ajustes: NonNullable<Json>
          area_m2: number | null
          avaliacao_id: string
          criado_em: string
          data_atualizacao: string | null
          data_coleta: string | null
          diferencas: string | null
          duplicata: boolean
          excluido_em: string | null
          excluido_por: string | null
          finalidade: string
          fonte_nome: string | null
          fonte_tipo: string
          fonte_url: string | null
          foto_caminho: string | null
          id: string
          identificacao: string
          incluido: boolean
          inserido_por: string | null
          motivo_exclusao: string | null
          observacoes: string | null
          ordem: number
          preco: number | null
          quartos: number | null
          reconferir: boolean
          referencia_interna: string | null
          regiao: string | null
          status_anuncio: string | null
          suites: number | null
          tenant_id: string
          tipo_preco: string
          tipologia: string | null
          vagas: number | null
        }
        ComputedFields: never
        Insert: {
          ajustes?: NonNullable<Json>
          area_m2?: number | null
          avaliacao_id: string
          criado_em?: string
          data_atualizacao?: string | null
          data_coleta?: string | null
          diferencas?: string | null
          duplicata?: boolean
          excluido_em?: string | null
          excluido_por?: string | null
          finalidade: string
          fonte_nome?: string | null
          fonte_tipo: string
          fonte_url?: string | null
          foto_caminho?: string | null
          id?: string
          identificacao: string
          incluido?: boolean
          inserido_por?: string | null
          motivo_exclusao?: string | null
          observacoes?: string | null
          ordem?: number
          preco?: number | null
          quartos?: number | null
          reconferir?: boolean
          referencia_interna?: string | null
          regiao?: string | null
          status_anuncio?: string | null
          suites?: number | null
          tenant_id: string
          tipo_preco?: string
          tipologia?: string | null
          vagas?: number | null
        }
        Update: {
          ajustes?: NonNullable<Json>
          area_m2?: number | null
          avaliacao_id?: string
          criado_em?: string
          data_atualizacao?: string | null
          data_coleta?: string | null
          diferencas?: string | null
          duplicata?: boolean
          excluido_em?: string | null
          excluido_por?: string | null
          finalidade?: string
          fonte_nome?: string | null
          fonte_tipo?: string
          fonte_url?: string | null
          foto_caminho?: string | null
          id?: string
          identificacao?: string
          incluido?: boolean
          inserido_por?: string | null
          motivo_exclusao?: string | null
          observacoes?: string | null
          ordem?: number
          preco?: number | null
          quartos?: number | null
          reconferir?: boolean
          referencia_interna?: string | null
          regiao?: string | null
          status_anuncio?: string | null
          suites?: number | null
          tenant_id?: string
          tipo_preco?: string
          tipologia?: string | null
          vagas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_comparaveis_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_comparaveis_excluido_por_fkey"
            columns: ["excluido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_comparaveis_inserido_por_fkey"
            columns: ["inserido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_comparaveis_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          contato_email: string | null
          contato_telefone: string | null
          fontes_externas: NonNullable<Json>
          limiares: NonNullable<Json>
          responsavel_cnai: string | null
          responsavel_creci: string | null
          responsavel_curriculo: string | null
          responsavel_nome: string | null
          responsavel_usuario_id: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          contato_email?: string | null
          contato_telefone?: string | null
          fontes_externas?: NonNullable<Json>
          limiares?: NonNullable<Json>
          responsavel_cnai?: string | null
          responsavel_creci?: string | null
          responsavel_curriculo?: string | null
          responsavel_nome?: string | null
          responsavel_usuario_id?: string | null
          tenant_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          contato_email?: string | null
          contato_telefone?: string | null
          fontes_externas?: NonNullable<Json>
          limiares?: NonNullable<Json>
          responsavel_cnai?: string | null
          responsavel_creci?: string | null
          responsavel_curriculo?: string | null
          responsavel_nome?: string | null
          responsavel_usuario_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_config_responsavel_usuario_id_fkey"
            columns: ["responsavel_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_eventos: {
        Row: {
          autor_id: string | null
          autor_nome: string | null
          avaliacao_id: string
          criado_em: string
          dados: NonNullable<Json>
          descricao: string
          id: string
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          autor_nome?: string | null
          avaliacao_id: string
          criado_em?: string
          dados?: NonNullable<Json>
          descricao: string
          id?: string
          tenant_id: string
          tipo: string
        }
        Update: {
          autor_id?: string | null
          autor_nome?: string | null
          avaliacao_id?: string
          criado_em?: string
          dados?: NonNullable<Json>
          descricao?: string
          id?: string
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_eventos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_eventos_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_versoes: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          aprovado_por_nome: string | null
          avaliacao_id: string
          emitido_em: string
          emitido_por: string
          emitido_por_nome: string | null
          faixa_max: number | null
          faixa_min: number | null
          finalidade: string
          hash_conteudo: string
          id: string
          modalidade: string
          numero: number
          pdf_caminho: string
          snapshot: NonNullable<Json>
          tenant_id: string
          tipo_assinatura: string
          valor_calculado: number | null
          valor_sugerido: number | null
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_nome?: string | null
          avaliacao_id: string
          emitido_em?: string
          emitido_por: string
          emitido_por_nome?: string | null
          faixa_max?: number | null
          faixa_min?: number | null
          finalidade: string
          hash_conteudo: string
          id?: string
          modalidade: string
          numero: number
          pdf_caminho: string
          snapshot: NonNullable<Json>
          tenant_id: string
          tipo_assinatura?: string
          valor_calculado?: number | null
          valor_sugerido?: number | null
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          aprovado_por_nome?: string | null
          avaliacao_id?: string
          emitido_em?: string
          emitido_por?: string
          emitido_por_nome?: string | null
          faixa_max?: number | null
          faixa_min?: number | null
          finalidade?: string
          hash_conteudo?: string
          id?: string
          modalidade?: string
          numero?: number
          pdf_caminho?: string
          snapshot?: NonNullable<Json>
          tenant_id?: string
          tipo_assinatura?: string
          valor_calculado?: number | null
          valor_sugerido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_versoes_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_versoes_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_versoes_emitido_por_fkey"
            columns: ["emitido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_versoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacoes: {
        Row: {
          aprovado_em: string | null
          aprovado_hash: string | null
          aprovado_por: string | null
          area_m2: number | null
          atualizado_em: string
          bairro: string | null
          cidade: string | null
          codigo: string
          comentario_revisao: string | null
          criado_em: string
          criado_por: string
          dados: NonNullable<Json>
          data_base: string | null
          enviado_revisao_em: string | null
          enviado_revisao_por: string | null
          faixa_manual: boolean
          faixa_max: number | null
          faixa_min: number | null
          finalidade: string
          id: string
          imovel_id: string | null
          margem_negociacao_pct: number | null
          modalidade: string
          origem_id: string | null
          proprietario_nome: string | null
          revisao: number
          status: string
          tenant_id: string
          tipologia: string
          titulo: string
          valor_calculado: number | null
          valor_proprietario: number | null
          valor_sugerido: number | null
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_hash?: string | null
          aprovado_por?: string | null
          area_m2?: number | null
          atualizado_em?: string
          bairro?: string | null
          cidade?: string | null
          codigo: string
          comentario_revisao?: string | null
          criado_em?: string
          criado_por: string
          dados?: NonNullable<Json>
          data_base?: string | null
          enviado_revisao_em?: string | null
          enviado_revisao_por?: string | null
          faixa_manual?: boolean
          faixa_max?: number | null
          faixa_min?: number | null
          finalidade: string
          id?: string
          imovel_id?: string | null
          margem_negociacao_pct?: number | null
          modalidade: string
          origem_id?: string | null
          proprietario_nome?: string | null
          revisao?: number
          status?: string
          tenant_id: string
          tipologia: string
          titulo: string
          valor_calculado?: number | null
          valor_proprietario?: number | null
          valor_sugerido?: number | null
          versao_atual?: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_hash?: string | null
          aprovado_por?: string | null
          area_m2?: number | null
          atualizado_em?: string
          bairro?: string | null
          cidade?: string | null
          codigo?: string
          comentario_revisao?: string | null
          criado_em?: string
          criado_por?: string
          dados?: NonNullable<Json>
          data_base?: string | null
          enviado_revisao_em?: string | null
          enviado_revisao_por?: string | null
          faixa_manual?: boolean
          faixa_max?: number | null
          faixa_min?: number | null
          finalidade?: string
          id?: string
          imovel_id?: string | null
          margem_negociacao_pct?: number | null
          modalidade?: string
          origem_id?: string | null
          proprietario_nome?: string | null
          revisao?: number
          status?: string
          tenant_id?: string
          tipologia?: string
          titulo?: string
          valor_calculado?: number | null
          valor_proprietario?: number | null
          valor_sugerido?: number | null
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_enviado_revisao_por_fkey"
            columns: ["enviado_revisao_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bancos: {
        Row: {
          contato: string | null
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          contato?: string | null
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          contato?: string | null
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bancos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      carta_proposta_condicoes: {
        Row: {
          carta_proposta_id: string
          descricao: string
          id: string
          ordem: number
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          carta_proposta_id: string
          descricao: string
          id?: string
          ordem?: number
          valor?: number | null
        }
        Update: {
          carta_proposta_id?: string
          descricao?: string
          id?: string
          ordem?: number
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "carta_proposta_condicoes_carta_proposta_id_fkey"
            columns: ["carta_proposta_id"]
            isOneToOne: false
            referencedRelation: "cartas_proposta"
            referencedColumns: ["id"]
          },
        ]
      }
      carta_proposta_signatarios: {
        Row: {
          assinado_em: string | null
          assinatura_imagem: string | null
          carta_proposta_id: string
          id: string
          ip_assinatura: string | null
          link_expira_em: string | null
          link_revogado_em: string | null
          nome_digitado: string | null
          nome_esperado: string
          ordem: number
          token: string
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          carta_proposta_id: string
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado: string
          ordem?: number
          token?: string
        }
        Update: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          carta_proposta_id?: string
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado?: string
          ordem?: number
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "carta_proposta_signatarios_carta_proposta_id_fkey"
            columns: ["carta_proposta_id"]
            isOneToOne: false
            referencedRelation: "cartas_proposta"
            referencedColumns: ["id"]
          },
        ]
      }
      cartas_proposta: {
        Row: {
          assinado_em: string | null
          codigo_san: string | null
          criado_em: string
          criado_por: string | null
          id: string
          imovel_id: string
          observacoes: string | null
          prazo_dias_validade: number
          proponente_id: string
          responsavel_id: string | null
          segundo_proponente_id: string | null
          status: string
          tenant_id: string
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          codigo_san?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          imovel_id: string
          observacoes?: string | null
          prazo_dias_validade?: number
          proponente_id: string
          responsavel_id?: string | null
          segundo_proponente_id?: string | null
          status?: string
          tenant_id: string
          valor_total?: number | null
        }
        Update: {
          assinado_em?: string | null
          codigo_san?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          imovel_id?: string
          observacoes?: string | null
          prazo_dias_validade?: number
          proponente_id?: string
          responsavel_id?: string | null
          segundo_proponente_id?: string | null
          status?: string
          tenant_id?: string
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cartas_proposta_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartas_proposta_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartas_proposta_proponente_id_fkey"
            columns: ["proponente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartas_proposta_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartas_proposta_segundo_proponente_id_fkey"
            columns: ["segundo_proponente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartas_proposta_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      caucao_movimentacoes: {
        Row: {
          comprovante_url: string | null
          conta_referencia: string | null
          contrato_id: string
          criado_em: string
          criado_por: string
          data_movimento: string
          descricao: string
          id: string
          situacao: string
          tenant_id: string
          tipo: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          comprovante_url?: string | null
          conta_referencia?: string | null
          contrato_id: string
          criado_em?: string
          criado_por: string
          data_movimento: string
          descricao: string
          id?: string
          situacao?: string
          tenant_id: string
          tipo: string
          valor_centavos: number
        }
        Update: {
          comprovante_url?: string | null
          conta_referencia?: string | null
          contrato_id?: string
          criado_em?: string
          criado_por?: string
          data_movimento?: string
          descricao?: string
          id?: string
          situacao?: string
          tenant_id?: string
          tipo?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "caucao_movimentacoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caucao_movimentacoes_contrato_tenant_fk"
            columns: ["tenant_id", "contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      checklist_grupo_itens: {
        Row: {
          grupo_id: string
          id: string
          ordem: number
          texto: string
        }
        ComputedFields: never
        Insert: {
          grupo_id: string
          id?: string
          ordem?: number
          texto: string
        }
        Update: {
          grupo_id?: string
          id?: string
          ordem?: number
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_grupo_itens_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "checklist_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_grupos: {
        Row: {
          checklist_id: string
          id: string
          nome: string
          observacao: string | null
          ordem: number
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          id?: string
          nome: string
          observacao?: string | null
          ordem?: number
        }
        Update: {
          checklist_id?: string
          id?: string
          nome?: string
          observacao?: string | null
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "checklist_grupos_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists_modelo"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_itens: {
        Row: {
          concluido: boolean
          concluido_em: string | null
          concluido_por: string | null
          descricao: string
          etapa_id: string
          id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          concluido_em?: string | null
          concluido_por?: string | null
          descricao: string
          etapa_id: string
          id?: string
          ordem?: number
        }
        Update: {
          concluido?: boolean
          concluido_em?: string | null
          concluido_por?: string | null
          descricao?: string
          etapa_id?: string
          id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "checklist_itens_concluido_por_fkey"
            columns: ["concluido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_itens_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      checklists_modelo: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_processo"]
          criado_em: string
          descricao: string | null
          id: string
          nome: string
          ordem: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          descricao?: string | null
          id?: string
          nome: string
          ordem?: number
          tenant_id: string
        }
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklists_modelo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          cpf_cnpj: string | null
          criado_em: string
          email: string | null
          endereco: string | null
          id: string
          nome: string
          observacoes: string | null
          rg: string | null
          telefone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          cpf_cnpj?: string | null
          criado_em?: string
          email?: string | null
          endereco?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          rg?: string | null
          telefone?: string | null
          tenant_id: string
        }
        Update: {
          cpf_cnpj?: string | null
          criado_em?: string
          email?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          rg?: string | null
          telefone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comentarios: {
        Row: {
          criado_em: string
          etapa_id: string | null
          id: string
          processo_id: string
          texto: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          etapa_id?: string | null
          id?: string
          processo_id: string
          texto: string
          usuario_id?: string | null
        }
        Update: {
          criado_em?: string
          etapa_id?: string | null
          id?: string
          processo_id?: string
          texto?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comentarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          beneficiario_id: string | null
          beneficiario_nome: string | null
          criado_em: string
          data_prevista: string | null
          data_recebida: string | null
          grupo_rateio: string | null
          id: string
          observacoes: string | null
          parcela_numero: number | null
          parcela_total: number | null
          processo_id: string
          status: string
          tipo_beneficiario: string
          valor_previsto: number | null
          valor_recebido: number | null
        }
        ComputedFields: never
        Insert: {
          beneficiario_id?: string | null
          beneficiario_nome?: string | null
          criado_em?: string
          data_prevista?: string | null
          data_recebida?: string | null
          grupo_rateio?: string | null
          id?: string
          observacoes?: string | null
          parcela_numero?: number | null
          parcela_total?: number | null
          processo_id: string
          status?: string
          tipo_beneficiario?: string
          valor_previsto?: number | null
          valor_recebido?: number | null
        }
        Update: {
          beneficiario_id?: string | null
          beneficiario_nome?: string | null
          criado_em?: string
          data_prevista?: string | null
          data_recebida?: string | null
          grupo_rateio?: string | null
          id?: string
          observacoes?: string | null
          parcela_numero?: number | null
          parcela_total?: number | null
          processo_id?: string
          status?: string
          tipo_beneficiario?: string
          valor_previsto?: number | null
          valor_recebido?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_beneficiario_id_fkey"
            columns: ["beneficiario_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      condominio_administradoras: {
        Row: {
          ativa: boolean
          atualizado_em: string
          cnpj: string | null
          criado_em: string
          criado_por: string | null
          email_solicitacao: string | null
          id: string
          metodo_consulta: string
          nome: string
          observacoes: string | null
          portal_identificacao: string | null
          portal_login_proprio: boolean
          portal_orientacoes: string | null
          portal_url: string | null
          site: string | null
          telefone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          atualizado_em?: string
          cnpj?: string | null
          criado_em?: string
          criado_por?: string | null
          email_solicitacao?: string | null
          id?: string
          metodo_consulta?: string
          nome: string
          observacoes?: string | null
          portal_identificacao?: string | null
          portal_login_proprio?: boolean
          portal_orientacoes?: string | null
          portal_url?: string | null
          site?: string | null
          telefone?: string | null
          tenant_id: string
        }
        Update: {
          ativa?: boolean
          atualizado_em?: string
          cnpj?: string | null
          criado_em?: string
          criado_por?: string | null
          email_solicitacao?: string | null
          id?: string
          metodo_consulta?: string
          nome?: string
          observacoes?: string | null
          portal_identificacao?: string | null
          portal_login_proprio?: boolean
          portal_orientacoes?: string | null
          portal_url?: string | null
          site?: string | null
          telefone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "condominio_administradoras_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "condominio_administradoras_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_locacao: {
        Row: {
          atualizado_em: string
          competencia: string
          contrato_id: string
          id: string
          status: Database["public"]["Enums"]["status_conta_locacao"]
          tipo: Database["public"]["Enums"]["tipo_conta_locacao"]
          valor: number | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          competencia: string
          contrato_id: string
          id?: string
          status?: Database["public"]["Enums"]["status_conta_locacao"]
          tipo: Database["public"]["Enums"]["tipo_conta_locacao"]
          valor?: number | null
          vencimento?: string | null
        }
        Update: {
          atualizado_em?: string
          competencia?: string
          contrato_id?: string
          id?: string
          status?: Database["public"]["Enums"]["status_conta_locacao"]
          tipo?: Database["public"]["Enums"]["tipo_conta_locacao"]
          valor?: number | null
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contas_locacao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
        ]
      }
      contratos_locacao: {
        Row: {
          administradora_id: string | null
          agua_codigo_cliente: string | null
          agua_inscricao: string | null
          aluguel_dia_vencimento: number | null
          aluguel_valor: number | null
          ativo: boolean
          caucao_valor_centavos: number | null
          condominio_administradora: string | null
          condominio_bloco: string | null
          condominio_codigo_unidade: string | null
          condominio_contato: string | null
          condominio_email: string | null
          condominio_nome: string | null
          condominio_observacoes: string | null
          condominio_unidade: string | null
          criado_em: string
          data_encerramento: string | null
          desconto_pontualidade: number | null
          documento_origem_url: string | null
          emite_nf: boolean
          garantia_locaticia: string | null
          id: string
          imovel_id: string | null
          iptu_inscricao: string | null
          iptu_tipo: Database["public"]["Enums"]["tipo_iptu_locacao"] | null
          locador_id: string | null
          locatario_id: string | null
          locatarios_adicionais: NonNullable<Json>
          luz_codigo_cliente: string | null
          numero: string
          observacoes: string | null
          portal_administradora_login: string | null
          portal_administradora_senha: string | null
          portal_administradora_url: string | null
          possui_condominio: boolean | null
          prazo_indeterminado: boolean
          primeiro_aluguel_vencimento: string | null
          responsavel_agua:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_condominio:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_gas:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_id: string | null
          responsavel_iptu:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_luz:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          tenant_id: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          administradora_id?: string | null
          agua_codigo_cliente?: string | null
          agua_inscricao?: string | null
          aluguel_dia_vencimento?: number | null
          aluguel_valor?: number | null
          ativo?: boolean
          caucao_valor_centavos?: number | null
          condominio_administradora?: string | null
          condominio_bloco?: string | null
          condominio_codigo_unidade?: string | null
          condominio_contato?: string | null
          condominio_email?: string | null
          condominio_nome?: string | null
          condominio_observacoes?: string | null
          condominio_unidade?: string | null
          criado_em?: string
          data_encerramento?: string | null
          desconto_pontualidade?: number | null
          documento_origem_url?: string | null
          emite_nf?: boolean
          garantia_locaticia?: string | null
          id?: string
          imovel_id?: string | null
          iptu_inscricao?: string | null
          iptu_tipo?: Database["public"]["Enums"]["tipo_iptu_locacao"] | null
          locador_id?: string | null
          locatario_id?: string | null
          locatarios_adicionais?: NonNullable<Json>
          luz_codigo_cliente?: string | null
          numero: string
          observacoes?: string | null
          portal_administradora_login?: string | null
          portal_administradora_senha?: string | null
          portal_administradora_url?: string | null
          possui_condominio?: boolean | null
          prazo_indeterminado?: boolean
          primeiro_aluguel_vencimento?: string | null
          responsavel_agua?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_condominio?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_gas?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_id?: string | null
          responsavel_iptu?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_luz?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          tenant_id: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          administradora_id?: string | null
          agua_codigo_cliente?: string | null
          agua_inscricao?: string | null
          aluguel_dia_vencimento?: number | null
          aluguel_valor?: number | null
          ativo?: boolean
          caucao_valor_centavos?: number | null
          condominio_administradora?: string | null
          condominio_bloco?: string | null
          condominio_codigo_unidade?: string | null
          condominio_contato?: string | null
          condominio_email?: string | null
          condominio_nome?: string | null
          condominio_observacoes?: string | null
          condominio_unidade?: string | null
          criado_em?: string
          data_encerramento?: string | null
          desconto_pontualidade?: number | null
          documento_origem_url?: string | null
          emite_nf?: boolean
          garantia_locaticia?: string | null
          id?: string
          imovel_id?: string | null
          iptu_inscricao?: string | null
          iptu_tipo?: Database["public"]["Enums"]["tipo_iptu_locacao"] | null
          locador_id?: string | null
          locatario_id?: string | null
          locatarios_adicionais?: NonNullable<Json>
          luz_codigo_cliente?: string | null
          numero?: string
          observacoes?: string | null
          portal_administradora_login?: string | null
          portal_administradora_senha?: string | null
          portal_administradora_url?: string | null
          possui_condominio?: boolean | null
          prazo_indeterminado?: boolean
          primeiro_aluguel_vencimento?: string | null
          responsavel_agua?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_condominio?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_gas?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_id?: string | null
          responsavel_iptu?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          responsavel_luz?:
            | Database["public"]["Enums"]["responsavel_pagamento_locacao"]
            | null
          tenant_id?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contratos_locacao_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_locacao_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_locacao_locador_id_fkey"
            columns: ["locador_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_locacao_locatario_id_fkey"
            columns: ["locatario_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_locacao_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratos_locacao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      convites: {
        Row: {
          categorias: Database["public"]["Enums"]["categoria_processo"][]
          criado_em: string
          criado_por: string | null
          email: string
          expira_em: string
          id: string
          nivel_acesso: Database["public"]["Enums"]["nivel_acesso_usuario"]
          perfil: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id: string
          token: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          categorias?: Database["public"]["Enums"]["categoria_processo"][]
          criado_em?: string
          criado_por?: string | null
          email: string
          expira_em?: string
          id?: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          perfil?: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id: string
          token?: string
          usado_em?: string | null
        }
        Update: {
          categorias?: Database["public"]["Enums"]["categoria_processo"][]
          criado_em?: string
          criado_por?: string | null
          email?: string
          expira_em?: string
          id?: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          perfil?: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id?: string
          token?: string
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "convites_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      corretores: {
        Row: {
          id: string
          nome: string
          percentual_comissao_padrao: number | null
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          nome: string
          percentual_comissao_padrao?: number | null
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          id?: string
          nome?: string
          percentual_comissao_padrao?: number | null
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corretores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corretores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          dia_envio: number
          dia_geracao: number
          dias_alerta_sem_resposta: number
          email_assunto: string | null
          email_copia: string | null
          email_modelo: string | null
          email_responder_para: string | null
          envio_automatico: boolean
          geracao_automatica: boolean
          meses_iptu: number[]
          periodicidade_condominio_meses: number
          periodicidade_iptu_meses: number
          tenant_id: string
          url_consulta_iptu: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          dia_envio?: number
          dia_geracao?: number
          dias_alerta_sem_resposta?: number
          email_assunto?: string | null
          email_copia?: string | null
          email_modelo?: string | null
          email_responder_para?: string | null
          envio_automatico?: boolean
          geracao_automatica?: boolean
          meses_iptu?: number[]
          periodicidade_condominio_meses?: number
          periodicidade_iptu_meses?: number
          tenant_id: string
          url_consulta_iptu?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          dia_envio?: number
          dia_geracao?: number
          dias_alerta_sem_resposta?: number
          email_assunto?: string | null
          email_copia?: string | null
          email_modelo?: string | null
          email_responder_para?: string | null
          envio_automatico?: boolean
          geracao_automatica?: boolean
          meses_iptu?: number[]
          periodicidade_condominio_meses?: number
          periodicidade_iptu_meses?: number
          tenant_id?: string
          url_consulta_iptu?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debitos_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_disparos_automaticos: {
        Row: {
          administradora_id: string
          atualizado_em: string
          competencia: string
          criado_em: string
          destinatario: string
          erro: string | null
          id: string
          rodada: number
          solicitacao_id: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          administradora_id: string
          atualizado_em?: string
          competencia: string
          criado_em?: string
          destinatario: string
          erro?: string | null
          id?: string
          rodada: number
          solicitacao_id?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          administradora_id?: string
          atualizado_em?: string
          competencia?: string
          criado_em?: string
          destinatario?: string
          erro?: string | null
          id?: string
          rodada?: number
          solicitacao_id?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debitos_disparos_automaticos_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_disparos_automaticos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_eventos: {
        Row: {
          acao: string
          administradora_id: string | null
          anterior: Json | null
          contrato_id: string | null
          criado_em: string
          descricao: string
          id: string
          novo: Json | null
          solicitacao_id: string | null
          tenant_id: string
          usuario_id: string | null
          usuario_nome: string | null
          verificacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          administradora_id?: string | null
          anterior?: Json | null
          contrato_id?: string | null
          criado_em?: string
          descricao: string
          id?: string
          novo?: Json | null
          solicitacao_id?: string | null
          tenant_id: string
          usuario_id?: string | null
          usuario_nome?: string | null
          verificacao_id?: string | null
        }
        Update: {
          acao?: string
          administradora_id?: string | null
          anterior?: Json | null
          contrato_id?: string | null
          criado_em?: string
          descricao?: string
          id?: string
          novo?: Json | null
          solicitacao_id?: string | null
          tenant_id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
          verificacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debitos_eventos_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_eventos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_eventos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_eventos_verificacao_id_fkey"
            columns: ["verificacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_verificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_itens: {
        Row: {
          anexo_caminho: string | null
          anexo_nome: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          descricao: string | null
          id: string
          observacao: string | null
          parcela: string | null
          referencia: string | null
          situacao: string | null
          tenant_id: string
          valor: number | null
          vencimento: string | null
          verificacao_id: string
        }
        ComputedFields: never
        Insert: {
          anexo_caminho?: string | null
          anexo_nome?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          parcela?: string | null
          referencia?: string | null
          situacao?: string | null
          tenant_id: string
          valor?: number | null
          vencimento?: string | null
          verificacao_id: string
        }
        Update: {
          anexo_caminho?: string | null
          anexo_nome?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          parcela?: string | null
          referencia?: string | null
          situacao?: string | null
          tenant_id?: string
          valor?: number | null
          vencimento?: string | null
          verificacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debitos_itens_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_itens_verificacao_id_fkey"
            columns: ["verificacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_verificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_replicas: {
        Row: {
          autor_id: string
          autor_nome: string
          corpo: string
          criado_em: string
          enviada_em: string | null
          resposta_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          autor_nome: string
          corpo: string
          criado_em?: string
          enviada_em?: string | null
          resposta_id: string
          tenant_id: string
        }
        Update: {
          autor_id?: string
          autor_nome?: string
          corpo?: string
          criado_em?: string
          enviada_em?: string | null
          resposta_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debitos_replicas_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: true
            referencedRelation: "debitos_respostas_email"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_replicas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_respostas_email: {
        Row: {
          administradora_id: string | null
          assunto: string
          criado_em: string
          id: string
          mensagem_id: string
          recebido_em: string
          recebido_por: string
          remetente: string
          resumo: string | null
          solicitacao_id: string | null
          tem_anexo: boolean
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          administradora_id?: string | null
          assunto: string
          criado_em?: string
          id?: string
          mensagem_id: string
          recebido_em: string
          recebido_por?: string
          remetente: string
          resumo?: string | null
          solicitacao_id?: string | null
          tem_anexo?: boolean
          tenant_id: string
        }
        Update: {
          administradora_id?: string | null
          assunto?: string
          criado_em?: string
          id?: string
          mensagem_id?: string
          recebido_em?: string
          recebido_por?: string
          remetente?: string
          resumo?: string | null
          solicitacao_id?: string | null
          tem_anexo?: boolean
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debitos_respostas_email_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_respostas_email_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_respostas_email_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_solicitacao_itens: {
        Row: {
          contrato_id: string | null
          descricao_unidade: string
          id: string
          resultado: string | null
          solicitacao_id: string
          verificacao_id: string | null
        }
        ComputedFields: never
        Insert: {
          contrato_id?: string | null
          descricao_unidade: string
          id?: string
          resultado?: string | null
          solicitacao_id: string
          verificacao_id?: string | null
        }
        Update: {
          contrato_id?: string | null
          descricao_unidade?: string
          id?: string
          resultado?: string | null
          solicitacao_id?: string
          verificacao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debitos_solicitacao_itens_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_solicitacao_itens_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_solicitacao_itens_verificacao_id_fkey"
            columns: ["verificacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_verificacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_solicitacoes: {
        Row: {
          administradora_id: string | null
          administradora_nome: string
          assunto: string
          codigo_resposta: string | null
          competencia: string
          copia: string | null
          destinatario: string
          enviado_em: string
          enviado_por: string | null
          enviado_por_nome: string | null
          erro: string | null
          id: string
          mensagem: string
          origem: string
          respondido_em: string | null
          respondido_por: string | null
          resposta_observacao: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          administradora_id?: string | null
          administradora_nome: string
          assunto: string
          codigo_resposta?: string | null
          competencia: string
          copia?: string | null
          destinatario: string
          enviado_em?: string
          enviado_por?: string | null
          enviado_por_nome?: string | null
          erro?: string | null
          id?: string
          mensagem: string
          origem?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta_observacao?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          administradora_id?: string | null
          administradora_nome?: string
          assunto?: string
          codigo_resposta?: string | null
          competencia?: string
          copia?: string | null
          destinatario?: string
          enviado_em?: string
          enviado_por?: string | null
          enviado_por_nome?: string | null
          erro?: string | null
          id?: string
          mensagem?: string
          origem?: string
          respondido_em?: string | null
          respondido_por?: string | null
          resposta_observacao?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debitos_solicitacoes_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_solicitacoes_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_solicitacoes_respondido_por_fkey"
            columns: ["respondido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_solicitacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      debitos_verificacoes: {
        Row: {
          administradora_id: string | null
          competencia: string
          contrato_id: string
          criado_em: string
          id: string
          imovel_id: string | null
          observacao: string | null
          origem: string
          solicitacao_id: string | null
          status: string
          tenant_id: string
          tipo: string
          verificado_em: string | null
          verificado_por: string | null
          verificado_por_nome: string | null
        }
        ComputedFields: never
        Insert: {
          administradora_id?: string | null
          competencia: string
          contrato_id: string
          criado_em?: string
          id?: string
          imovel_id?: string | null
          observacao?: string | null
          origem?: string
          solicitacao_id?: string | null
          status?: string
          tenant_id: string
          tipo: string
          verificado_em?: string | null
          verificado_por?: string | null
          verificado_por_nome?: string | null
        }
        Update: {
          administradora_id?: string | null
          competencia?: string
          contrato_id?: string
          criado_em?: string
          id?: string
          imovel_id?: string | null
          observacao?: string | null
          origem?: string
          solicitacao_id?: string | null
          status?: string
          tenant_id?: string
          tipo?: string
          verificado_em?: string | null
          verificado_por?: string | null
          verificado_por_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debitos_verificacoes_administradora_id_fkey"
            columns: ["administradora_id"]
            isOneToOne: false
            referencedRelation: "condominio_administradoras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_verificacoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_verificacoes_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_verificacoes_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "debitos_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_verificacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debitos_verificacoes_verificado_por_fkey"
            columns: ["verificado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas: {
        Row: {
          atualizada_em: string
          categoria_id: string | null
          concluida_em: string | null
          criada_em: string
          descricao: string | null
          excluida_em: string | null
          excluida_por: string | null
          id: string
          lote_id: string | null
          lote_item: number | null
          prazo: string | null
          prioridade: string
          processo_id: string | null
          recorrencia_data: string | null
          recorrencia_id: string | null
          responsavel_id: string
          solicitante_id: string
          status: string
          tenant_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          categoria_id?: string | null
          concluida_em?: string | null
          criada_em?: string
          descricao?: string | null
          excluida_em?: string | null
          excluida_por?: string | null
          id?: string
          lote_id?: string | null
          lote_item?: number | null
          prazo?: string | null
          prioridade?: string
          processo_id?: string | null
          recorrencia_data?: string | null
          recorrencia_id?: string | null
          responsavel_id: string
          solicitante_id: string
          status?: string
          tenant_id: string
          titulo: string
        }
        Update: {
          atualizada_em?: string
          categoria_id?: string | null
          concluida_em?: string | null
          criada_em?: string
          descricao?: string | null
          excluida_em?: string | null
          excluida_por?: string | null
          id?: string
          lote_id?: string | null
          lote_item?: number | null
          prazo?: string | null
          prioridade?: string
          processo_id?: string | null
          recorrencia_data?: string | null
          recorrencia_id?: string | null
          responsavel_id?: string
          solicitante_id?: string
          status?: string
          tenant_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_categoria_empresa_fk"
            columns: ["tenant_id", "categoria_id"]
            isOneToOne: false
            referencedRelation: "demandas_categorias"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "demandas_excluida_por_fkey"
            columns: ["excluida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "demandas_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_atualizacoes: {
        Row: {
          autor_id: string | null
          comentario: string | null
          criada_em: string
          demanda_id: string
          id: string
          status_anterior: string | null
          status_novo: string | null
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          comentario?: string | null
          criada_em?: string
          demanda_id: string
          id?: string
          status_anterior?: string | null
          status_novo?: string | null
          tenant_id: string
          tipo: string
        }
        Update: {
          autor_id?: string | null
          comentario?: string | null
          criada_em?: string
          demanda_id?: string
          id?: string
          status_anterior?: string | null
          status_novo?: string | null
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_atualizacoes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_atualizacoes_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_atualizacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_audios: {
        Row: {
          autor_id: string
          caminho: string
          criada_em: string
          demanda_id: string
          id: string
          mime_type: string
          nome_original: string | null
          tamanho_bytes: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          caminho: string
          criada_em?: string
          demanda_id: string
          id?: string
          mime_type: string
          nome_original?: string | null
          tamanho_bytes: number
          tenant_id: string
        }
        Update: {
          autor_id?: string
          caminho?: string
          criada_em?: string
          demanda_id?: string
          id?: string
          mime_type?: string
          nome_original?: string | null
          tamanho_bytes?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_audios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_audios_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_audios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_categorias: {
        Row: {
          ativa: boolean
          criada_em: string
          criada_por: string | null
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          criada_em?: string
          criada_por?: string | null
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativa?: boolean
          criada_em?: string
          criada_por?: string | null
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_categorias_criada_por_fkey"
            columns: ["criada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_email_envios: {
        Row: {
          dia: string
          enviado_em: string | null
          erro: string | null
          id: string
          iniciado_em: string
          situacao: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          dia: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          iniciado_em?: string
          situacao?: string
          tenant_id: string
        }
        Update: {
          dia?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          iniciado_em?: string
          situacao?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_email_envios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_email_pendentes: {
        Row: {
          criada_em: string
          demanda_id: string
          destinatario_id: string
          enviada_em: string | null
          id: string
          proxima_tentativa: string
          situacao: string
          tenant_id: string
          tentativas: number
          tipo: string
          ultimo_erro: string | null
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          demanda_id: string
          destinatario_id: string
          enviada_em?: string | null
          id?: string
          proxima_tentativa?: string
          situacao?: string
          tenant_id: string
          tentativas?: number
          tipo?: string
          ultimo_erro?: string | null
        }
        Update: {
          criada_em?: string
          demanda_id?: string
          destinatario_id?: string
          enviada_em?: string | null
          id?: string
          proxima_tentativa?: string
          situacao?: string
          tenant_id?: string
          tentativas?: number
          tipo?: string
          ultimo_erro?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demandas_email_pendentes_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_email_pendentes_destinatario_id_fkey"
            columns: ["destinatario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_email_pendentes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_lote_audios: {
        Row: {
          autor_id: string
          caminho: string
          criada_em: string
          lote_id: string
          mime_type: string
          nome_original: string | null
          tamanho_bytes: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          caminho: string
          criada_em?: string
          lote_id: string
          mime_type: string
          nome_original?: string | null
          tamanho_bytes: number
          tenant_id: string
        }
        Update: {
          autor_id?: string
          caminho?: string
          criada_em?: string
          lote_id?: string
          mime_type?: string
          nome_original?: string | null
          tamanho_bytes?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_lote_audios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_lote_audios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_notificacoes: {
        Row: {
          criada_em: string
          demanda_id: string
          destinatario_id: string
          id: string
          lida_em: string | null
          mensagem: string
          tenant_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          demanda_id: string
          destinatario_id: string
          id?: string
          lida_em?: string | null
          mensagem: string
          tenant_id: string
          titulo: string
        }
        Update: {
          criada_em?: string
          demanda_id?: string
          destinatario_id?: string
          id?: string
          lida_em?: string | null
          mensagem?: string
          tenant_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_notificacoes_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_notificacoes_destinatario_id_fkey"
            columns: ["destinatario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_notificacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_push_assinaturas: {
        Row: {
          atualizada_em: string
          auth_secret: string
          criada_em: string
          endpoint: string
          id: string
          p256dh: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          auth_secret: string
          criada_em?: string
          endpoint: string
          id?: string
          p256dh: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          atualizada_em?: string
          auth_secret?: string
          criada_em?: string
          endpoint?: string
          id?: string
          p256dh?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_push_assinaturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_push_assinaturas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_recorrencias: {
        Row: {
          ativa: boolean
          atualizada_em: string
          categoria_id: string | null
          criada_em: string
          descricao: string | null
          dia_base: number
          id: string
          periodicidade: string
          prioridade: string
          proxima_data: string
          responsavel_id: string
          solicitante_id: string
          tenant_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          atualizada_em?: string
          categoria_id?: string | null
          criada_em?: string
          descricao?: string | null
          dia_base: number
          id?: string
          periodicidade: string
          prioridade?: string
          proxima_data: string
          responsavel_id: string
          solicitante_id: string
          tenant_id: string
          titulo: string
        }
        Update: {
          ativa?: boolean
          atualizada_em?: string
          categoria_id?: string | null
          criada_em?: string
          descricao?: string | null
          dia_base?: number
          id?: string
          periodicidade?: string
          prioridade?: string
          proxima_data?: string
          responsavel_id?: string
          solicitante_id?: string
          tenant_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandas_recorrencia_categoria_empresa_fk"
            columns: ["tenant_id", "categoria_id"]
            isOneToOne: false
            referencedRelation: "demandas_categorias"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "demandas_recorrencias_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_recorrencias_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandas_recorrencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demandas_resumos_individuais: {
        Row: {
          criado_em: string
          dia: string
          enviado_em: string | null
          erro: string | null
          id: string
          situacao: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dia: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          situacao?: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          dia?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          situacao?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: []
      }
      dp_ausencias: {
        Row: {
          abona: boolean
          anexo_caminho: string | null
          anexo_nome: string | null
          colaborador_id: string
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          data_fim: string
          data_inicio: string
          decidido_em: string | null
          decidido_por: string | null
          decidido_por_nome: string | null
          id: string
          observacao: string | null
          status: string
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          abona?: boolean
          anexo_caminho?: string | null
          anexo_nome?: string | null
          colaborador_id: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_fim: string
          data_inicio: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          id?: string
          observacao?: string | null
          status?: string
          tenant_id: string
          tipo: string
        }
        Update: {
          abona?: boolean
          anexo_caminho?: string | null
          anexo_nome?: string | null
          colaborador_id?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_fim?: string
          data_inicio?: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          id?: string
          observacao?: string | null
          status?: string
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "dp_ausencias_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ausencias_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ausencias_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ausencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_banco_ajustes: {
        Row: {
          colaborador_id: string
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          data: string
          id: string
          minutos: number
          motivo: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data: string
          id?: string
          minutos: number
          motivo: string
          tenant_id: string
        }
        Update: {
          colaborador_id?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data?: string
          id?: string
          minutos?: number
          motivo?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dp_banco_ajustes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_banco_ajustes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_banco_ajustes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_colaboradores: {
        Row: {
          atualizado_em: string
          carga_semanal_horas: number | null
          cargo: string | null
          criado_em: string
          criado_por: string | null
          data_admissao: string | null
          data_desligamento: string | null
          data_nascimento: string | null
          departamento: string | null
          dias_ferias_periodo: number
          email: string | null
          empresa: string | null
          foto_caminho: string | null
          gestor_id: string | null
          id: string
          jornada: Json | null
          nome: string
          observacoes: string | null
          ponto_inicio: string | null
          regime: string
          registra_ponto: boolean
          status: string
          telefone: string | null
          tem_ferias: boolean
          tenant_id: string
          usuario_id: string | null
          vinculo: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          carga_semanal_horas?: number | null
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          dias_ferias_periodo?: number
          email?: string | null
          empresa?: string | null
          foto_caminho?: string | null
          gestor_id?: string | null
          id?: string
          jornada?: Json | null
          nome: string
          observacoes?: string | null
          ponto_inicio?: string | null
          regime?: string
          registra_ponto?: boolean
          status?: string
          telefone?: string | null
          tem_ferias?: boolean
          tenant_id: string
          usuario_id?: string | null
          vinculo?: string | null
        }
        Update: {
          atualizado_em?: string
          carga_semanal_horas?: number | null
          cargo?: string | null
          criado_em?: string
          criado_por?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          data_nascimento?: string | null
          departamento?: string | null
          dias_ferias_periodo?: number
          email?: string | null
          empresa?: string | null
          foto_caminho?: string | null
          gestor_id?: string | null
          id?: string
          jornada?: Json | null
          nome?: string
          observacoes?: string | null
          ponto_inicio?: string | null
          regime?: string
          registra_ponto?: boolean
          status?: string
          telefone?: string | null
          tem_ferias?: boolean
          tenant_id?: string
          usuario_id?: string | null
          vinculo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dp_colaboradores_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_colaboradores_gestor_id_fkey"
            columns: ["gestor_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_colaboradores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_colaboradores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          banco_horas_ativo: boolean
          cargos: NonNullable<Json>
          departamentos: NonNullable<Json>
          documentos_alerta_dias: number
          empresas: NonNullable<Json>
          ferias_alerta_vencimento_dias: number
          ferias_antecedencia_dias: number
          ferias_aviso_proximas_dias: number
          hora_extra_limite_diario_min: number
          jornada: NonNullable<Json>
          tenant_id: string
          tipos_ausencia: NonNullable<Json>
          tipos_documento: NonNullable<Json>
          tolerancia_min: number
          vinculos: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          banco_horas_ativo?: boolean
          cargos?: NonNullable<Json>
          departamentos?: NonNullable<Json>
          documentos_alerta_dias?: number
          empresas?: NonNullable<Json>
          ferias_alerta_vencimento_dias?: number
          ferias_antecedencia_dias?: number
          ferias_aviso_proximas_dias?: number
          hora_extra_limite_diario_min?: number
          jornada?: NonNullable<Json>
          tenant_id: string
          tipos_ausencia?: NonNullable<Json>
          tipos_documento?: NonNullable<Json>
          tolerancia_min?: number
          vinculos?: NonNullable<Json>
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          banco_horas_ativo?: boolean
          cargos?: NonNullable<Json>
          departamentos?: NonNullable<Json>
          documentos_alerta_dias?: number
          empresas?: NonNullable<Json>
          ferias_alerta_vencimento_dias?: number
          ferias_antecedencia_dias?: number
          ferias_aviso_proximas_dias?: number
          hora_extra_limite_diario_min?: number
          jornada?: NonNullable<Json>
          tenant_id?: string
          tipos_ausencia?: NonNullable<Json>
          tipos_documento?: NonNullable<Json>
          tolerancia_min?: number
          vinculos?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "dp_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_documentos: {
        Row: {
          caminho: string
          categoria: string
          colaborador_id: string
          criado_em: string
          data_documento: string | null
          enviado_por: string | null
          enviado_por_nome: string | null
          id: string
          nome_arquivo: string
          observacao: string | null
          tenant_id: string
          titulo: string
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          caminho: string
          categoria: string
          colaborador_id: string
          criado_em?: string
          data_documento?: string | null
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          nome_arquivo: string
          observacao?: string | null
          tenant_id: string
          titulo: string
          vencimento?: string | null
        }
        Update: {
          caminho?: string
          categoria?: string
          colaborador_id?: string
          criado_em?: string
          data_documento?: string | null
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          nome_arquivo?: string
          observacao?: string | null
          tenant_id?: string
          titulo?: string
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dp_documentos_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_documentos_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_eventos: {
        Row: {
          acao: string
          anterior: Json | null
          colaborador_id: string | null
          criado_em: string
          descricao: string
          entidade: string
          id: string
          justificativa: string | null
          novo: Json | null
          registro_id: string | null
          tenant_id: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          anterior?: Json | null
          colaborador_id?: string | null
          criado_em?: string
          descricao: string
          entidade: string
          id?: string
          justificativa?: string | null
          novo?: Json | null
          registro_id?: string | null
          tenant_id: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          anterior?: Json | null
          colaborador_id?: string | null
          criado_em?: string
          descricao?: string
          entidade?: string
          id?: string
          justificativa?: string | null
          novo?: Json | null
          registro_id?: string | null
          tenant_id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dp_eventos_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_ponto_correcoes: {
        Row: {
          anexo_caminho: string | null
          anexo_nome: string | null
          colaborador_id: string
          criado_em: string
          data: string
          decidido_em: string | null
          decidido_por: string | null
          decidido_por_nome: string | null
          horario_original: string | null
          horario_solicitado: string
          id: string
          justificativa: string
          motivo_recusa: string | null
          solicitado_por: string | null
          solicitado_por_nome: string | null
          status: string
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexo_caminho?: string | null
          anexo_nome?: string | null
          colaborador_id: string
          criado_em?: string
          data: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          horario_original?: string | null
          horario_solicitado: string
          id?: string
          justificativa: string
          motivo_recusa?: string | null
          solicitado_por?: string | null
          solicitado_por_nome?: string | null
          status?: string
          tenant_id: string
          tipo: string
        }
        Update: {
          anexo_caminho?: string | null
          anexo_nome?: string | null
          colaborador_id?: string
          criado_em?: string
          data?: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          horario_original?: string | null
          horario_solicitado?: string
          id?: string
          justificativa?: string
          motivo_recusa?: string | null
          solicitado_por?: string | null
          solicitado_por_nome?: string | null
          status?: string
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "dp_ponto_correcoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_correcoes_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_correcoes_solicitado_por_fkey"
            columns: ["solicitado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_correcoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      dp_ponto_registros: {
        Row: {
          ativo: boolean
          colaborador_id: string
          correcao_id: string | null
          criado_em: string
          data: string
          horario: string
          id: string
          ip: string | null
          origem: string
          registrado_por: string | null
          substitui_id: string | null
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          colaborador_id: string
          correcao_id?: string | null
          criado_em?: string
          data: string
          horario: string
          id?: string
          ip?: string | null
          origem?: string
          registrado_por?: string | null
          substitui_id?: string | null
          tenant_id: string
          tipo: string
        }
        Update: {
          ativo?: boolean
          colaborador_id?: string
          correcao_id?: string | null
          criado_em?: string
          data?: string
          horario?: string
          id?: string
          ip?: string | null
          origem?: string
          registrado_por?: string | null
          substitui_id?: string | null
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "dp_ponto_registros_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "dp_colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_registros_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_registros_substitui_id_fkey"
            columns: ["substitui_id"]
            isOneToOne: false
            referencedRelation: "dp_ponto_registros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dp_ponto_registros_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas: {
        Row: {
          data_prevista: string | null
          data_realizada: string | null
          especial: boolean
          etapa_dependencia_id: string | null
          google_event_id: string | null
          id: string
          modelo_etapa_id: string | null
          nome: string
          numero_registro: string | null
          ordem: number
          processo_id: string
          responsavel_id: string | null
          status: string
          valor_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          data_prevista?: string | null
          data_realizada?: string | null
          especial?: boolean
          etapa_dependencia_id?: string | null
          google_event_id?: string | null
          id?: string
          modelo_etapa_id?: string | null
          nome: string
          numero_registro?: string | null
          ordem?: number
          processo_id: string
          responsavel_id?: string | null
          status?: string
          valor_centavos?: number | null
        }
        Update: {
          data_prevista?: string | null
          data_realizada?: string | null
          especial?: boolean
          etapa_dependencia_id?: string | null
          google_event_id?: string | null
          id?: string
          modelo_etapa_id?: string | null
          nome?: string
          numero_registro?: string | null
          ordem?: number
          processo_id?: string
          responsavel_id?: string | null
          status?: string
          valor_centavos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "etapas_etapa_dependencia_id_fkey"
            columns: ["etapa_dependencia_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_modelo_etapa_id_fkey"
            columns: ["modelo_etapa_id"]
            isOneToOne: false
            referencedRelation: "modelos_etapa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas_padrao: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_processo"]
          criado_em: string
          id: string
          nome: string
          ordem: number
          tenant_id: string
          tipo: Database["public"]["Enums"]["tipo_etapa_padrao"]
        }
        ComputedFields: never
        Insert: {
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          id?: string
          nome: string
          ordem?: number
          tenant_id: string
          tipo?: Database["public"]["Enums"]["tipo_etapa_padrao"]
        }
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["tipo_etapa_padrao"]
        }
        Relationships: [
          {
            foreignKeyName: "etapas_padrao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      ferias_ajustes: {
        Row: {
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          dias: number
          id: string
          motivo: string
          periodo_inicio: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          dias: number
          id?: string
          motivo: string
          periodo_inicio: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          dias?: number
          id?: string
          motivo?: string
          periodo_inicio?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferias_ajustes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_ajustes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_ajustes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ferias_colaboradores: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          data_admissao: string | null
          departamento: string | null
          dias_por_periodo: number
          gestor_id: string | null
          observacoes: string | null
          participa: boolean
          regime: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          data_admissao?: string | null
          departamento?: string | null
          dias_por_periodo?: number
          gestor_id?: string | null
          observacoes?: string | null
          participa?: boolean
          regime?: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          data_admissao?: string | null
          departamento?: string | null
          dias_por_periodo?: number
          gestor_id?: string | null
          observacoes?: string | null
          participa?: boolean
          regime?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferias_colaboradores_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_colaboradores_gestor_id_fkey"
            columns: ["gestor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_colaboradores_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_colaboradores_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ferias_eventos: {
        Row: {
          acao: string
          comentario: string | null
          criado_em: string
          data_fim: string | null
          data_inicio: string | null
          dias: number | null
          id: string
          intervencao: boolean
          papel: string
          solicitacao_id: string
          tenant_id: string
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          comentario?: string | null
          criado_em?: string
          data_fim?: string | null
          data_inicio?: string | null
          dias?: number | null
          id?: string
          intervencao?: boolean
          papel: string
          solicitacao_id: string
          tenant_id: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          comentario?: string | null
          criado_em?: string
          data_fim?: string | null
          data_inicio?: string | null
          dias?: number | null
          id?: string
          intervencao?: boolean
          papel?: string
          solicitacao_id?: string
          tenant_id?: string
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ferias_eventos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "ferias_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ferias_notificacoes: {
        Row: {
          criado_em: string
          email_enviado_em: string | null
          id: string
          lida_em: string | null
          mensagem: string
          solicitacao_id: string | null
          tenant_id: string
          tipo: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          email_enviado_em?: string | null
          id?: string
          lida_em?: string | null
          mensagem: string
          solicitacao_id?: string | null
          tenant_id: string
          tipo: string
          titulo: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          email_enviado_em?: string | null
          id?: string
          lida_em?: string | null
          mensagem?: string
          solicitacao_id?: string | null
          tenant_id?: string
          tipo?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferias_notificacoes_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "ferias_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_notificacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_notificacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ferias_solicitacoes: {
        Row: {
          abono_dias: number
          adiantamento_13: boolean
          atualizado_em: string
          aviso_proximas_em: string | null
          criado_em: string
          data_fim: string
          data_inicio: string
          data_retorno: string
          decidido_em: string | null
          decidido_por: string | null
          decidido_por_nome: string | null
          dias: number
          gestor_id: string | null
          id: string
          motivo_recusa: string | null
          observacao: string | null
          origem_id: string | null
          periodo_aquisitivo_inicio: string
          status: string
          tenant_id: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          abono_dias?: number
          adiantamento_13?: boolean
          atualizado_em?: string
          aviso_proximas_em?: string | null
          criado_em?: string
          data_fim: string
          data_inicio: string
          data_retorno: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          dias: number
          gestor_id?: string | null
          id?: string
          motivo_recusa?: string | null
          observacao?: string | null
          origem_id?: string | null
          periodo_aquisitivo_inicio: string
          status?: string
          tenant_id: string
          tipo?: string
          usuario_id: string
        }
        Update: {
          abono_dias?: number
          adiantamento_13?: boolean
          atualizado_em?: string
          aviso_proximas_em?: string | null
          criado_em?: string
          data_fim?: string
          data_inicio?: string
          data_retorno?: string
          decidido_em?: string | null
          decidido_por?: string | null
          decidido_por_nome?: string | null
          dias?: number
          gestor_id?: string | null
          id?: string
          motivo_recusa?: string | null
          observacao?: string | null
          origem_id?: string | null
          periodo_aquisitivo_inicio?: string
          status?: string
          tenant_id?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferias_solicitacoes_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_solicitacoes_gestor_id_fkey"
            columns: ["gestor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_solicitacoes_origem_id_fkey"
            columns: ["origem_id"]
            isOneToOne: false
            referencedRelation: "ferias_solicitacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_solicitacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ferias_solicitacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ficha_locacao_documentos: {
        Row: {
          caminho_storage: string
          criado_em: string
          ficha_id: string
          id: string
          mime_type: string
          nome_arquivo: string
          tamanho_bytes: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          caminho_storage: string
          criado_em?: string
          ficha_id: string
          id?: string
          mime_type: string
          nome_arquivo: string
          tamanho_bytes: number
          tipo: string
        }
        Update: {
          caminho_storage?: string
          criado_em?: string
          ficha_id?: string
          id?: string
          mime_type?: string
          nome_arquivo?: string
          tamanho_bytes?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "ficha_locacao_documentos_ficha_id_fkey"
            columns: ["ficha_id"]
            isOneToOne: false
            referencedRelation: "fichas_cadastrais_locacao"
            referencedColumns: ["id"]
          },
        ]
      }
      fichas_cadastrais_locacao: {
        Row: {
          assinatura_imagem: string | null
          atualizado_em: string
          codigo_proposta: string
          concluido_em: string | null
          consentimento_lgpd: boolean
          criado_em: string
          criado_por: string | null
          dados: NonNullable<Json>
          expira_em: string
          ficha_principal_id: string | null
          id: string
          imovel_referencia: string | null
          ip_conclusao: string | null
          ip_criacao_hash: string | null
          nome_titular_informado: string | null
          numero_fiador: number | null
          proponente_email: string | null
          proponente_nome: string | null
          status: string
          tenant_id: string
          tipo_locatario: string
          token: string
          user_agent_conclusao: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_imagem?: string | null
          atualizado_em?: string
          codigo_proposta?: string
          concluido_em?: string | null
          consentimento_lgpd?: boolean
          criado_em?: string
          criado_por?: string | null
          dados?: NonNullable<Json>
          expira_em?: string
          ficha_principal_id?: string | null
          id?: string
          imovel_referencia?: string | null
          ip_conclusao?: string | null
          ip_criacao_hash?: string | null
          nome_titular_informado?: string | null
          numero_fiador?: number | null
          proponente_email?: string | null
          proponente_nome?: string | null
          status?: string
          tenant_id: string
          tipo_locatario?: string
          token?: string
          user_agent_conclusao?: string | null
        }
        Update: {
          assinatura_imagem?: string | null
          atualizado_em?: string
          codigo_proposta?: string
          concluido_em?: string | null
          consentimento_lgpd?: boolean
          criado_em?: string
          criado_por?: string | null
          dados?: NonNullable<Json>
          expira_em?: string
          ficha_principal_id?: string | null
          id?: string
          imovel_referencia?: string | null
          ip_conclusao?: string | null
          ip_criacao_hash?: string | null
          nome_titular_informado?: string | null
          numero_fiador?: number | null
          proponente_email?: string | null
          proponente_nome?: string | null
          status?: string
          tenant_id?: string
          tipo_locatario?: string
          token?: string
          user_agent_conclusao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fichas_cadastrais_locacao_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fichas_cadastrais_locacao_ficha_principal_id_fkey"
            columns: ["ficha_principal_id"]
            isOneToOne: false
            referencedRelation: "fichas_cadastrais_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fichas_cadastrais_locacao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fichas_cadastrais_proprietarios: {
        Row: {
          assinatura_imagem: string | null
          criado_em: string
          dados: NonNullable<Json>
          declaracao: string | null
          documentos: NonNullable<Json>
          id: string
          imovel_referencia: string | null
          ip_criacao_hash: string
          proprietario_nome: string | null
          recebido_em: string | null
          segredo_hash: string
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          assinatura_imagem?: string | null
          criado_em?: string
          dados?: NonNullable<Json>
          declaracao?: string | null
          documentos?: NonNullable<Json>
          id?: string
          imovel_referencia?: string | null
          ip_criacao_hash: string
          proprietario_nome?: string | null
          recebido_em?: string | null
          segredo_hash: string
          status?: string
          tenant_id: string
        }
        Update: {
          assinatura_imagem?: string | null
          criado_em?: string
          dados?: NonNullable<Json>
          declaracao?: string | null
          documentos?: NonNullable<Json>
          id?: string
          imovel_referencia?: string | null
          ip_criacao_hash?: string
          proprietario_nome?: string | null
          recebido_em?: string | null
          segredo_hash?: string
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fichas_cadastrais_proprietarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_anexos: {
        Row: {
          caminho: string
          criado_em: string
          criado_por: string | null
          lancamento_id: string
          mime: string
          nome: string
          tamanho: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          criado_em?: string
          criado_por?: string | null
          lancamento_id: string
          mime: string
          nome: string
          tamanho: number
          tenant_id: string
        }
        Update: {
          caminho?: string
          criado_em?: string
          criado_por?: string | null
          lancamento_id?: string
          mime?: string
          nome?: string
          tamanho?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_anexos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_anexos_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: true
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_anexos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_baixas: {
        Row: {
          conta_bancaria_id: string | null
          criado_em: string
          criado_por: string | null
          data: string
          extrato_conta_anterior: string | null
          extrato_data_anterior: string | null
          extrato_linha_id: string | null
          extrato_vinculo_existente: boolean
          forma_pagamento: string | null
          gerar_recibo: boolean
          id: string
          lancamento_id: string
          observacoes: string | null
          recibo_documento: string | null
          recibo_emitido_para: string | null
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data: string
          extrato_conta_anterior?: string | null
          extrato_data_anterior?: string | null
          extrato_linha_id?: string | null
          extrato_vinculo_existente?: boolean
          forma_pagamento?: string | null
          gerar_recibo?: boolean
          id?: string
          lancamento_id: string
          observacoes?: string | null
          recibo_documento?: string | null
          recibo_emitido_para?: string | null
          tenant_id: string
          valor: number
        }
        Update: {
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data?: string
          extrato_conta_anterior?: string | null
          extrato_data_anterior?: string | null
          extrato_linha_id?: string | null
          extrato_vinculo_existente?: boolean
          forma_pagamento?: string | null
          gerar_recibo?: boolean
          id?: string
          lancamento_id?: string
          observacoes?: string | null
          recibo_documento?: string | null
          recibo_emitido_para?: string | null
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_baixas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_extrato_conta_anterior_fkey"
            columns: ["extrato_conta_anterior"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_extrato_linha_id_fkey"
            columns: ["extrato_linha_id"]
            isOneToOne: false
            referencedRelation: "financeiro_extrato_linhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_baixas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_cartoes: {
        Row: {
          ativo: boolean
          banco: string | null
          criado_em: string
          final_digitos: string | null
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          banco?: string | null
          criado_em?: string
          final_digitos?: string | null
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          banco?: string | null
          criado_em?: string
          final_digitos?: string | null
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_cartoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_categorias: {
        Row: {
          centro_custo_padrao_id: string | null
          criado_em: string
          grupo: string | null
          id: string
          nome: string
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
        }
        ComputedFields: never
        Insert: {
          centro_custo_padrao_id?: string | null
          criado_em?: string
          grupo?: string | null
          id?: string
          nome: string
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
        }
        Update: {
          centro_custo_padrao_id?: string | null
          criado_em?: string
          grupo?: string | null
          id?: string
          nome?: string
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["financeiro_tipo_categoria"]
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_categorias_centro_custo_padrao_id_fkey"
            columns: ["centro_custo_padrao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_centros_custo: {
        Row: {
          criado_em: string
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_centros_custo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_comissoes_financiamento: {
        Row: {
          atualizado_em: string
          banco_recebido: number
          banco_recebido_em: string | null
          comissao_banco: number | null
          contrato_gerado_em: string | null
          criado_em: string
          id: string
          indicacao_percentual: number
          indicador_id: string | null
          indicador_pago: number
          indicador_pago_em: string | null
          jefte_captou: boolean
          jefte_conduziu: boolean
          jefte_pago: number
          jefte_pago_em: string | null
          jefte_percentual: number | null
          mes_previsao: string | null
          modalidade_caixa: string | null
          modo_calculo: string
          observacoes: string | null
          plinio_direto: boolean
          plinio_pago: number
          plinio_pago_em: string | null
          plinio_percentual: number
          processo_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          banco_recebido?: number
          banco_recebido_em?: string | null
          comissao_banco?: number | null
          contrato_gerado_em?: string | null
          criado_em?: string
          id?: string
          indicacao_percentual?: number
          indicador_id?: string | null
          indicador_pago?: number
          indicador_pago_em?: string | null
          jefte_captou?: boolean
          jefte_conduziu?: boolean
          jefte_pago?: number
          jefte_pago_em?: string | null
          jefte_percentual?: number | null
          mes_previsao?: never
          modalidade_caixa?: string | null
          modo_calculo?: string
          observacoes?: string | null
          plinio_direto?: boolean
          plinio_pago?: number
          plinio_pago_em?: string | null
          plinio_percentual?: number
          processo_id: string
          tenant_id: string
        }
        Update: {
          atualizado_em?: string
          banco_recebido?: number
          banco_recebido_em?: string | null
          comissao_banco?: number | null
          contrato_gerado_em?: string | null
          criado_em?: string
          id?: string
          indicacao_percentual?: number
          indicador_id?: string | null
          indicador_pago?: number
          indicador_pago_em?: string | null
          jefte_captou?: boolean
          jefte_conduziu?: boolean
          jefte_pago?: number
          jefte_pago_em?: string | null
          jefte_percentual?: number | null
          mes_previsao?: never
          modalidade_caixa?: string | null
          modo_calculo?: string
          observacoes?: string | null
          plinio_direto?: boolean
          plinio_pago?: number
          plinio_pago_em?: string | null
          plinio_percentual?: number
          processo_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_comissoes_financiamento_indicador_id_fkey"
            columns: ["indicador_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_comissoes_financiamento_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_comissoes_financiamento_auditoria: {
        Row: {
          antes: Json | null
          criado_em: string
          depois: NonNullable<Json>
          id: string
          processo_id: string
          registro_id: string
          tenant_id: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          antes?: Json | null
          criado_em?: string
          depois: NonNullable<Json>
          id?: string
          processo_id: string
          registro_id: string
          tenant_id: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          antes?: Json | null
          criado_em?: string
          depois?: NonNullable<Json>
          id?: string
          processo_id?: string
          registro_id?: string
          tenant_id?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      financeiro_comissoes_pessoais: {
        Row: {
          atualizado_em: string
          codigo_san: string | null
          criado_em: string
          data_prevista: string | null
          data_recebida: string | null
          id: string
          imovel: string
          observacoes: string | null
          parcela_numero: number
          parcelas_total: number
          usuario_id: string
          valor_previsto: number
          valor_recebido: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          codigo_san?: string | null
          criado_em?: string
          data_prevista?: string | null
          data_recebida?: string | null
          id?: string
          imovel: string
          observacoes?: string | null
          parcela_numero?: number
          parcelas_total?: number
          usuario_id?: string
          valor_previsto: number
          valor_recebido?: number
        }
        Update: {
          atualizado_em?: string
          codigo_san?: string | null
          criado_em?: string
          data_prevista?: string | null
          data_recebida?: string | null
          id?: string
          imovel?: string
          observacoes?: string | null
          parcela_numero?: number
          parcelas_total?: number
          usuario_id?: string
          valor_previsto?: number
          valor_recebido?: number
        }
        Relationships: []
      }
      financeiro_comissoes_previstas: {
        Row: {
          codigo_referencia: string
          competencia: string | null
          condicao_pagamento: string
          criado_em: string
          documento_url: string
          id: string
          imovel_nome: string
          lancamento_id: string | null
          observacoes: string | null
          parcela_numero: number
          parcelas_total: number
          processo_id: string | null
          tenant_id: string
          valor: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          codigo_referencia: string
          competencia?: string | null
          condicao_pagamento: string
          criado_em?: string
          documento_url: string
          id?: string
          imovel_nome: string
          lancamento_id?: string | null
          observacoes?: string | null
          parcela_numero: number
          parcelas_total: number
          processo_id?: string | null
          tenant_id: string
          valor: number
          vencimento?: string | null
        }
        Update: {
          codigo_referencia?: string
          competencia?: string | null
          condicao_pagamento?: string
          criado_em?: string
          documento_url?: string
          id?: string
          imovel_nome?: string
          lancamento_id?: string | null
          observacoes?: string | null
          parcela_numero?: number
          parcelas_total?: number
          processo_id?: string | null
          tenant_id?: string
          valor?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_comissoes_previstas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: true
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_comissoes_previstas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_comissoes_previstas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_contas_bancarias: {
        Row: {
          agencia: string | null
          ativa: boolean
          banco: string | null
          criado_em: string
          data_abertura: string | null
          id: string
          nome: string
          numero_conta: string | null
          saldo_inicial: number
          tenant_id: string
          tipo: string | null
          titular: string | null
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          ativa?: boolean
          banco?: string | null
          criado_em?: string
          data_abertura?: string | null
          id?: string
          nome: string
          numero_conta?: string | null
          saldo_inicial?: number
          tenant_id: string
          tipo?: string | null
          titular?: string | null
        }
        Update: {
          agencia?: string | null
          ativa?: boolean
          banco?: string | null
          criado_em?: string
          data_abertura?: string | null
          id?: string
          nome?: string
          numero_conta?: string | null
          saldo_inicial?: number
          tenant_id?: string
          tipo?: string | null
          titular?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_contas_bancarias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_documentos_pdf: {
        Row: {
          arquivo_caminho: string
          arquivo_nome: string
          arquivo_sha256: string
          arquivo_tamanho: number
          cartao_id: string | null
          conta_bancaria_id: string | null
          criado_em: string
          criado_por: string | null
          dados_extraidos: NonNullable<Json>
          extrato_importacao_id: string | null
          fatura_id: string | null
          id: string
          observacoes: string | null
          quantidade_linhas: number
          revisado_em: string | null
          status: string
          tenant_id: string
          tipo: string
          valor_total_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          arquivo_caminho: string
          arquivo_nome: string
          arquivo_sha256: string
          arquivo_tamanho: number
          cartao_id?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extraidos?: NonNullable<Json>
          extrato_importacao_id?: string | null
          fatura_id?: string | null
          id?: string
          observacoes?: string | null
          quantidade_linhas?: number
          revisado_em?: string | null
          status?: string
          tenant_id: string
          tipo: string
          valor_total_centavos?: number | null
        }
        Update: {
          arquivo_caminho?: string
          arquivo_nome?: string
          arquivo_sha256?: string
          arquivo_tamanho?: number
          cartao_id?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          dados_extraidos?: NonNullable<Json>
          extrato_importacao_id?: string | null
          fatura_id?: string | null
          id?: string
          observacoes?: string | null
          quantidade_linhas?: number
          revisado_em?: string | null
          status?: string
          tenant_id?: string
          tipo?: string
          valor_total_centavos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_documentos_pdf_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_cartoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_documentos_pdf_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_documentos_pdf_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_documentos_pdf_extrato_importacao_id_fkey"
            columns: ["extrato_importacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_extrato_importacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_documentos_pdf_fatura_id_fkey"
            columns: ["fatura_id"]
            isOneToOne: false
            referencedRelation: "financeiro_faturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_documentos_pdf_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_email_destinatarios: {
        Row: {
          ativo: boolean
          criado_em: string
          email: string
          id: string
          nome: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          email: string
          id?: string
          nome?: string | null
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          email?: string
          id?: string
          nome?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_email_destinatarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_email_envios: {
        Row: {
          destinatarios: string[]
          enviado_em: string
          erro: string | null
          id: string
          resumo: Json | null
          sucesso: boolean
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          destinatarios: string[]
          enviado_em?: string
          erro?: string | null
          id?: string
          resumo?: Json | null
          sucesso: boolean
          tenant_id: string
          tipo?: string
        }
        Update: {
          destinatarios?: string[]
          enviado_em?: string
          erro?: string | null
          id?: string
          resumo?: Json | null
          sucesso?: boolean
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_email_envios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_extrato_importacoes: {
        Row: {
          arquivo_nome: string | null
          conta_bancaria_id: string
          criado_em: string
          criado_por: string | null
          id: string
          linhas_novas: number
          linhas_repetidas: number
          origem: string
          periodo_fim: string | null
          periodo_inicio: string | null
          saldo_data: string | null
          saldo_final: number | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          conta_bancaria_id: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          linhas_novas?: number
          linhas_repetidas?: number
          origem: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          saldo_data?: string | null
          saldo_final?: number | null
          tenant_id: string
        }
        Update: {
          arquivo_nome?: string | null
          conta_bancaria_id?: string
          criado_em?: string
          criado_por?: string | null
          id?: string
          linhas_novas?: number
          linhas_repetidas?: number
          origem?: string
          periodo_fim?: string | null
          periodo_inicio?: string | null
          saldo_data?: string | null
          saldo_final?: number | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_extrato_importacoes_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_importacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_importacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_extrato_linhas: {
        Row: {
          chave: string
          conta_bancaria_id: string
          criado_em: string
          data: string
          descricao: string
          id: string
          importacao_id: string | null
          lancamento_criado_id: string | null
          nota: string | null
          status: string
          tenant_id: string
          tratado_em: string | null
          tratado_por: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          chave: string
          conta_bancaria_id: string
          criado_em?: string
          data: string
          descricao?: string
          id?: string
          importacao_id?: string | null
          lancamento_criado_id?: string | null
          nota?: string | null
          status?: string
          tenant_id: string
          tratado_em?: string | null
          tratado_por?: string | null
          valor: number
        }
        Update: {
          chave?: string
          conta_bancaria_id?: string
          criado_em?: string
          data?: string
          descricao?: string
          id?: string
          importacao_id?: string | null
          lancamento_criado_id?: string | null
          nota?: string | null
          status?: string
          tenant_id?: string
          tratado_em?: string | null
          tratado_por?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_extrato_linhas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_linhas_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_extrato_importacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_linhas_lancamento_criado_id_fkey"
            columns: ["lancamento_criado_id"]
            isOneToOne: false
            referencedRelation: "financeiro_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_linhas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_extrato_linhas_tratado_por_fkey"
            columns: ["tratado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_fatura_itens: {
        Row: {
          categoria_id: string | null
          centro_custo_id: string | null
          criado_em: string
          data: string
          descricao: string | null
          estabelecimento: string
          fatura_id: string
          id: string
          parcela_atual: number | null
          parcela_total: number | null
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          centro_custo_id?: string | null
          criado_em?: string
          data: string
          descricao?: string | null
          estabelecimento: string
          fatura_id: string
          id?: string
          parcela_atual?: number | null
          parcela_total?: number | null
          tenant_id: string
          valor: number
        }
        Update: {
          categoria_id?: string | null
          centro_custo_id?: string | null
          criado_em?: string
          data?: string
          descricao?: string | null
          estabelecimento?: string
          fatura_id?: string
          id?: string
          parcela_atual?: number | null
          parcela_total?: number | null
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_fatura_itens_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fatura_itens_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fatura_itens_fatura_id_fkey"
            columns: ["fatura_id"]
            isOneToOne: false
            referencedRelation: "financeiro_faturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_fatura_itens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_faturas: {
        Row: {
          cartao_id: string
          competencia: string
          criado_em: string
          id: string
          tenant_id: string
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          cartao_id: string
          competencia: string
          criado_em?: string
          id?: string
          tenant_id: string
          vencimento?: string | null
        }
        Update: {
          cartao_id?: string
          competencia?: string
          criado_em?: string
          id?: string
          tenant_id?: string
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_faturas_cartao_id_fkey"
            columns: ["cartao_id"]
            isOneToOne: false
            referencedRelation: "financeiro_cartoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_faturas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_lancamentos: {
        Row: {
          categoria_id: string | null
          centro_custo_id: string | null
          competencia: string | null
          conta_bancaria_id: string | null
          criado_em: string
          criado_por: string | null
          descricao: string
          forma_pagamento: string | null
          id: string
          numero_documento: string | null
          observacoes: string | null
          pessoa_id: string | null
          recorrencia_id: string | null
          status: Database["public"]["Enums"]["financeiro_status_lancamento"]
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          unidade_id: string | null
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria_id?: string | null
          centro_custo_id?: string | null
          competencia?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao: string
          forma_pagamento?: string | null
          id?: string
          numero_documento?: string | null
          observacoes?: string | null
          pessoa_id?: string | null
          recorrencia_id?: string | null
          status?: Database["public"]["Enums"]["financeiro_status_lancamento"]
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          unidade_id?: string | null
          valor: number
          vencimento: string
        }
        Update: {
          categoria_id?: string | null
          centro_custo_id?: string | null
          competencia?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          numero_documento?: string | null
          observacoes?: string | null
          pessoa_id?: string | null
          recorrencia_id?: string | null
          status?: Database["public"]["Enums"]["financeiro_status_lancamento"]
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          unidade_id?: string | null
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_recorrencia_id_fkey"
            columns: ["recorrencia_id"]
            isOneToOne: false
            referencedRelation: "financeiro_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_lancamentos_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "financeiro_unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_pessoas: {
        Row: {
          categoria_fornecedor: string | null
          cpf_cnpj: string | null
          criado_em: string
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          papel: Database["public"]["Enums"]["financeiro_papel_pessoa"]
          telefone: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          categoria_fornecedor?: string | null
          cpf_cnpj?: string | null
          criado_em?: string
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          papel?: Database["public"]["Enums"]["financeiro_papel_pessoa"]
          telefone?: string | null
          tenant_id: string
        }
        Update: {
          categoria_fornecedor?: string | null
          cpf_cnpj?: string | null
          criado_em?: string
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          papel?: Database["public"]["Enums"]["financeiro_papel_pessoa"]
          telefone?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_pessoas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_recorrencias: {
        Row: {
          ativa: boolean
          categoria_id: string | null
          centro_custo_id: string | null
          conta_bancaria_id: string | null
          criado_em: string
          criado_por: string | null
          data_fim: string | null
          data_inicio: string
          descricao: string
          dia_util: number | null
          frequencia: Database["public"]["Enums"]["financeiro_frequencia"]
          id: string
          numero_ocorrencias: number | null
          pessoa_id: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          tipo_vencimento: string
          unidade_id: string | null
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          categoria_id?: string | null
          centro_custo_id?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio: string
          descricao: string
          dia_util?: number | null
          frequencia?: Database["public"]["Enums"]["financeiro_frequencia"]
          id?: string
          numero_ocorrencias?: number | null
          pessoa_id?: string | null
          tenant_id: string
          tipo: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          tipo_vencimento?: string
          unidade_id?: string | null
          valor: number
        }
        Update: {
          ativa?: boolean
          categoria_id?: string | null
          centro_custo_id?: string | null
          conta_bancaria_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_fim?: string | null
          data_inicio?: string
          descricao?: string
          dia_util?: number | null
          frequencia?: Database["public"]["Enums"]["financeiro_frequencia"]
          id?: string
          numero_ocorrencias?: number | null
          pessoa_id?: string | null
          tenant_id?: string
          tipo?: Database["public"]["Enums"]["financeiro_tipo_categoria"]
          tipo_vencimento?: string
          unidade_id?: string | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_recorrencias_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "financeiro_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "financeiro_pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_recorrencias_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "financeiro_unidades"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_transferencias: {
        Row: {
          conta_destino_id: string
          conta_origem_id: string
          criado_em: string
          criado_por: string | null
          data: string
          descricao: string | null
          extrato_linha_id: string | null
          id: string
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conta_destino_id: string
          conta_origem_id: string
          criado_em?: string
          criado_por?: string | null
          data: string
          descricao?: string | null
          extrato_linha_id?: string | null
          id?: string
          tenant_id: string
          valor: number
        }
        Update: {
          conta_destino_id?: string
          conta_origem_id?: string
          criado_em?: string
          criado_por?: string | null
          data?: string
          descricao?: string | null
          extrato_linha_id?: string | null
          id?: string
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_transferencias_conta_destino_id_fkey"
            columns: ["conta_destino_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_conta_origem_id_fkey"
            columns: ["conta_origem_id"]
            isOneToOne: false
            referencedRelation: "financeiro_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_extrato_linha_id_fkey"
            columns: ["extrato_linha_id"]
            isOneToOne: false
            referencedRelation: "financeiro_extrato_linhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financeiro_transferencias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro_unidades: {
        Row: {
          criado_em: string
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_unidades_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      historico: {
        Row: {
          acao: string
          criado_em: string
          detalhe: Json | null
          etapa_id: string | null
          id: string
          processo_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          detalhe?: Json | null
          etapa_id?: string | null
          id?: string
          processo_id: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          criado_em?: string
          detalhe?: Json | null
          etapa_id?: string | null
          id?: string
          processo_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historico_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      imoveis: {
        Row: {
          area_construida: string | null
          area_lote: string | null
          cep: string | null
          endereco: string
          id: string
          inscricao_iptu: string | null
          matricula: string | null
          proprietario_id: string | null
          regiao_administrativa: string | null
          tenant_id: string
          tipo: string | null
          valor: number | null
          valor_condominio: number | null
        }
        ComputedFields: never
        Insert: {
          area_construida?: string | null
          area_lote?: string | null
          cep?: string | null
          endereco: string
          id?: string
          inscricao_iptu?: string | null
          matricula?: string | null
          proprietario_id?: string | null
          regiao_administrativa?: string | null
          tenant_id: string
          tipo?: string | null
          valor?: number | null
          valor_condominio?: number | null
        }
        Update: {
          area_construida?: string | null
          area_lote?: string | null
          cep?: string | null
          endereco?: string
          id?: string
          inscricao_iptu?: string | null
          matricula?: string | null
          proprietario_id?: string | null
          regiao_administrativa?: string | null
          tenant_id?: string
          tipo?: string | null
          valor?: number | null
          valor_condominio?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "imoveis_proprietario_id_fkey"
            columns: ["proprietario_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imoveis_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      links_assinatura_auditoria: {
        Row: {
          acao: string
          criado_em: string
          documento_tipo: string
          executado_por: string
          expira_em_anterior: string | null
          expira_em_novo: string | null
          id: string
          revogado_em_anterior: string | null
          revogado_em_novo: string | null
          signatario_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          documento_tipo: string
          executado_por: string
          expira_em_anterior?: string | null
          expira_em_novo?: string | null
          id?: string
          revogado_em_anterior?: string | null
          revogado_em_novo?: string | null
          signatario_id: string
          tenant_id: string
        }
        Update: {
          acao?: string
          criado_em?: string
          documento_tipo?: string
          executado_por?: string
          expira_em_anterior?: string | null
          expira_em_novo?: string | null
          id?: string
          revogado_em_anterior?: string | null
          revogado_em_novo?: string | null
          signatario_id?: string
          tenant_id?: string
        }
        Relationships: []
      }
      locacao_anuncios: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string
          id: string
          imovel: string
          observacoes: string
          portais: string
          proprietario: string
          publicado_em: string
          status: string
          tenant_id: string
          valor_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string
          id?: string
          imovel: string
          observacoes?: string
          portais?: string
          proprietario: string
          publicado_em?: string
          status?: string
          tenant_id: string
          valor_centavos?: number | null
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string
          id?: string
          imovel?: string
          observacoes?: string
          portais?: string
          proprietario?: string
          publicado_em?: string
          status?: string
          tenant_id?: string
          valor_centavos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "locacao_anuncios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_anuncios_semanas: {
        Row: {
          anuncio_id: string
          atualizado_em: string
          contatos: number
          criado_em: string
          criado_por: string
          feedback_enviado_em: string | null
          id: string
          percepcoes: string
          propostas: number
          proximos_passos: string
          semana_inicio: string
          tenant_id: string
          visitas_agendadas: number
          visitas_realizadas: number
          visualizacoes: number | null
        }
        ComputedFields: never
        Insert: {
          anuncio_id: string
          atualizado_em?: string
          contatos: number
          criado_em?: string
          criado_por?: string
          feedback_enviado_em?: string | null
          id?: string
          percepcoes?: string
          propostas: number
          proximos_passos?: string
          semana_inicio: string
          tenant_id: string
          visitas_agendadas: number
          visitas_realizadas: number
          visualizacoes?: number | null
        }
        Update: {
          anuncio_id?: string
          atualizado_em?: string
          contatos?: number
          criado_em?: string
          criado_por?: string
          feedback_enviado_em?: string | null
          id?: string
          percepcoes?: string
          propostas?: number
          proximos_passos?: string
          semana_inicio?: string
          tenant_id?: string
          visitas_agendadas?: number
          visitas_realizadas?: number
          visualizacoes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "locacao_anuncios_semanas_anuncio_fkey"
            columns: ["tenant_id", "anuncio_id"]
            isOneToOne: false
            referencedRelation: "locacao_anuncios"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "locacao_anuncios_semanas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_comunicado_envios: {
        Row: {
          cliente_id: string | null
          comunicado_id: string
          contratos: NonNullable<Json>
          email: string
          enviado_em: string | null
          erro: string | null
          id: string
          nome: string
          papeis: string[]
          reservado_em: string | null
          situacao: string
          tenant_id: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          comunicado_id: string
          contratos?: NonNullable<Json>
          email: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          nome: string
          papeis?: string[]
          reservado_em?: string | null
          situacao?: string
          tenant_id: string
          tentativas?: number
        }
        Update: {
          cliente_id?: string | null
          comunicado_id?: string
          contratos?: NonNullable<Json>
          email?: string
          enviado_em?: string | null
          erro?: string | null
          id?: string
          nome?: string
          papeis?: string[]
          reservado_em?: string | null
          situacao?: string
          tenant_id?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "locacao_comunicado_envios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_comunicado_envios_comunicado_id_fkey"
            columns: ["comunicado_id"]
            isOneToOne: false
            referencedRelation: "locacao_comunicados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_comunicado_envios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_comunicados: {
        Row: {
          anexos: NonNullable<Json>
          assunto: string
          concluido_em: string | null
          criado_em: string
          criado_por: string | null
          id: string
          mensagem: string
          publico: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          assunto: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          mensagem: string
          publico: string
          tenant_id: string
        }
        Update: {
          anexos?: NonNullable<Json>
          assunto?: string
          concluido_em?: string | null
          criado_em?: string
          criado_por?: string | null
          id?: string
          mensagem?: string
          publico?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_comunicados_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_comunicados_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_documentos: {
        Row: {
          arquivo_caminho: string
          arquivo_nome_original: string
          contrato_id: string
          criado_em: string
          criado_por: string | null
          data_documento: string | null
          id: string
          mime: string
          nome: string
          observacao: string | null
          tamanho: number
          tenant_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          arquivo_caminho: string
          arquivo_nome_original: string
          contrato_id: string
          criado_em?: string
          criado_por?: string | null
          data_documento?: string | null
          id?: string
          mime: string
          nome: string
          observacao?: string | null
          tamanho: number
          tenant_id: string
          tipo: string
        }
        Update: {
          arquivo_caminho?: string
          arquivo_nome_original?: string
          contrato_id?: string
          criado_em?: string
          criado_por?: string | null
          data_documento?: string | null
          id?: string
          mime?: string
          nome?: string
          observacao?: string | null
          tamanho?: number
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_documentos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_documentos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_documentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_manutencao_orcamentos: {
        Row: {
          criado_em: string
          criado_por: string
          id: string
          observacoes: string
          operacao_id: string
          prestador: string
          status: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string
          id?: string
          observacoes?: string
          operacao_id: string
          prestador: string
          status?: string
          valor_centavos: number
        }
        Update: {
          criado_em?: string
          criado_por?: string
          id?: string
          observacoes?: string
          operacao_id?: string
          prestador?: string
          status?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "locacao_manutencao_orcamentos_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "locacao_operacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_operacao_eventos: {
        Row: {
          acao: string
          autor_id: string | null
          criado_em: string
          estado_anterior: string | null
          estado_novo: string | null
          id: string
          operacao_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          autor_id?: string | null
          criado_em?: string
          estado_anterior?: string | null
          estado_novo?: string | null
          id?: string
          operacao_id: string
        }
        Update: {
          acao?: string
          autor_id?: string | null
          criado_em?: string
          estado_anterior?: string | null
          estado_novo?: string | null
          id?: string
          operacao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_operacao_eventos_operacao_id_fkey"
            columns: ["operacao_id"]
            isOneToOne: false
            referencedRelation: "locacao_operacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_operacoes: {
        Row: {
          anuncio_id: string | null
          atualizado_em: string
          contrato_id: string | null
          criado_em: string
          criado_por: string
          dados: NonNullable<Json>
          descricao: string
          estado: string
          ficha_proprietario_id: string | null
          id: string
          imovel_ref: string
          prazo: string | null
          prioridade: string
          referencia: string | null
          responsavel: string
          tenant_id: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          anuncio_id?: string | null
          atualizado_em?: string
          contrato_id?: string | null
          criado_em?: string
          criado_por?: string
          dados?: NonNullable<Json>
          descricao?: string
          estado: string
          ficha_proprietario_id?: string | null
          id?: string
          imovel_ref?: string
          prazo?: string | null
          prioridade?: string
          referencia?: string | null
          responsavel?: string
          tenant_id: string
          tipo: string
          titulo: string
        }
        Update: {
          anuncio_id?: string | null
          atualizado_em?: string
          contrato_id?: string | null
          criado_em?: string
          criado_por?: string
          dados?: NonNullable<Json>
          descricao?: string
          estado?: string
          ficha_proprietario_id?: string | null
          id?: string
          imovel_ref?: string
          prazo?: string | null
          prioridade?: string
          referencia?: string | null
          responsavel?: string
          tenant_id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_operacoes_anuncio_id_fkey"
            columns: ["anuncio_id"]
            isOneToOne: false
            referencedRelation: "locacao_anuncios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_operacoes_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_operacoes_ficha_proprietario_id_fkey"
            columns: ["ficha_proprietario_id"]
            isOneToOne: false
            referencedRelation: "fichas_cadastrais_proprietarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_operacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_portal_senha_eventos: {
        Row: {
          acao: string
          contrato_id: string
          criado_em: string
          id: string
          tenant_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          contrato_id: string
          criado_em?: string
          id?: string
          tenant_id: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          contrato_id?: string
          criado_em?: string
          id?: string
          tenant_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "locacao_portal_senha_eventos_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_portal_senha_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_portal_senha_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      locacao_portal_senhas: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          contrato_id: string
          senha_cifrada: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          contrato_id: string
          senha_cifrada: string
          tenant_id: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          contrato_id?: string
          senha_cifrada?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locacao_portal_senhas_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_portal_senhas_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: true
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locacao_portal_senhas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos_checklist_item: {
        Row: {
          descricao: string
          id: string
          modelo_etapa_id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          descricao: string
          id?: string
          modelo_etapa_id: string
          ordem?: number
        }
        Update: {
          descricao?: string
          id?: string
          modelo_etapa_id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "modelos_checklist_item_modelo_etapa_id_fkey"
            columns: ["modelo_etapa_id"]
            isOneToOne: false
            referencedRelation: "modelos_etapa"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos_etapa: {
        Row: {
          dias_offset: number
          etapa_referencia_id: string | null
          id: string
          modelo_processo_id: string
          nome: string
          obrigatoria: boolean
          ordem: number
          responsavel_padrao_perfil:
            | Database["public"]["Enums"]["perfil_usuario"]
            | null
          tipo_regra_data: Database["public"]["Enums"]["tipo_regra_data"]
        }
        ComputedFields: never
        Insert: {
          dias_offset?: number
          etapa_referencia_id?: string | null
          id?: string
          modelo_processo_id: string
          nome: string
          obrigatoria?: boolean
          ordem: number
          responsavel_padrao_perfil?:
            | Database["public"]["Enums"]["perfil_usuario"]
            | null
          tipo_regra_data?: Database["public"]["Enums"]["tipo_regra_data"]
        }
        Update: {
          dias_offset?: number
          etapa_referencia_id?: string | null
          id?: string
          modelo_processo_id?: string
          nome?: string
          obrigatoria?: boolean
          ordem?: number
          responsavel_padrao_perfil?:
            | Database["public"]["Enums"]["perfil_usuario"]
            | null
          tipo_regra_data?: Database["public"]["Enums"]["tipo_regra_data"]
        }
        Relationships: [
          {
            foreignKeyName: "modelos_etapa_etapa_referencia_id_fkey"
            columns: ["etapa_referencia_id"]
            isOneToOne: false
            referencedRelation: "modelos_etapa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelos_etapa_modelo_processo_id_fkey"
            columns: ["modelo_processo_id"]
            isOneToOne: false
            referencedRelation: "modelos_processo"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos_processo: {
        Row: {
          ativo: boolean
          categoria: Database["public"]["Enums"]["categoria_processo"]
          criado_em: string
          descricao: string | null
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          descricao?: string | null
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          criado_em?: string
          descricao?: string | null
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "modelos_processo_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_dispensadas: {
        Row: {
          criado_em: string
          data_prevista: string
          etapa_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_prevista: string
          etapa_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          data_prevista?: string
          etapa_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_dispensadas_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_etapas: {
        Row: {
          descricao: string | null
          id: string
          link: string | null
          nome: string
          ordem: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: string
          link?: string | null
          nome: string
          ordem?: number
          tenant_id: string
        }
        Update: {
          descricao?: string | null
          id?: string
          link?: string | null
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_status: {
        Row: {
          concluida: boolean
          concluida_em: string | null
          etapa_id: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          concluida?: boolean
          concluida_em?: string | null
          etapa_id: string
          id?: string
          usuario_id: string
        }
        Update: {
          concluida?: boolean
          concluida_em?: string | null
          etapa_id?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_status_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "onboarding_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_status_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_atualizacoes_corretor: {
        Row: {
          autor_id: string
          criado_em: string
          id: string
          mensagem: string
          processo_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id: string
          criado_em?: string
          id?: string
          mensagem: string
          processo_id: string
        }
        Update: {
          autor_id?: string
          criado_em?: string
          id?: string
          mensagem?: string
          processo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "processo_atualizacoes_corretor_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_atualizacoes_corretor_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_certidoes: {
        Row: {
          caminho: string
          cliente_id: string | null
          criado_em: string
          criado_por: string | null
          emitida_em: string
          id: string
          mime: string
          nome_arquivo: string
          parte: string
          processo_id: string
          resultado: string
          tamanho: number
          tenant_id: string
          tipo: string
          valida_ate: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          cliente_id?: string | null
          criado_em?: string
          criado_por?: string | null
          emitida_em: string
          id?: string
          mime: string
          nome_arquivo: string
          parte: string
          processo_id: string
          resultado?: string
          tamanho: number
          tenant_id: string
          tipo: string
          valida_ate: string
        }
        Update: {
          caminho?: string
          cliente_id?: string | null
          criado_em?: string
          criado_por?: string | null
          emitida_em?: string
          id?: string
          mime?: string
          nome_arquivo?: string
          parte?: string
          processo_id?: string
          resultado?: string
          tamanho?: number
          tenant_id?: string
          tipo?: string
          valida_ate?: string
        }
        Relationships: [
          {
            foreignKeyName: "processo_certidoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_certidoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_certidoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_certidoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      processo_checklist_marcas: {
        Row: {
          item_id: string
          marcado_em: string
          marcado_por: string | null
          processo_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          marcado_em?: string
          marcado_por?: string | null
          processo_id: string
          tenant_id: string
        }
        Update: {
          item_id?: string
          marcado_em?: string
          marcado_por?: string | null
          processo_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "processo_checklist_marcas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "checklist_grupo_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_checklist_marcas_marcado_por_fkey"
            columns: ["marcado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_checklist_marcas_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processo_checklist_marcas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      processos: {
        Row: {
          banco_id: string | null
          captador_id: string | null
          categoria: Database["public"]["Enums"]["categoria_processo"]
          codigo_san: string | null
          comprador_id: string | null
          corretor_id: string | null
          criado_em: string
          data_assinatura: string | null
          data_conclusao: string | null
          data_criacao: string
          data_final_contrato: string | null
          data_venda: string | null
          fonte_lead: string | null
          fonte_lead_observacoes: string | null
          google_alerta_contrato: NonNullable<Json>
          id: string
          imovel_id: string | null
          indicacao_id: string | null
          mes_venda: string | null
          modalidade_financiamento: string | null
          modelo_processo_id: string | null
          numero_processo: string
          numero_proposta_contrato: string | null
          origem: string | null
          participacao_vgv_revisada: boolean
          responsavel_id: string | null
          situacao_comercial: string | null
          status: string
          tenant_id: string
          tipo: string | null
          valor_financiado: number | null
          valor_total: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          banco_id?: string | null
          captador_id?: string | null
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          codigo_san?: string | null
          comprador_id?: string | null
          corretor_id?: string | null
          criado_em?: string
          data_assinatura?: string | null
          data_conclusao?: string | null
          data_criacao?: string
          data_final_contrato?: string | null
          data_venda?: string | null
          fonte_lead?: string | null
          fonte_lead_observacoes?: string | null
          google_alerta_contrato?: NonNullable<Json>
          id?: string
          imovel_id?: string | null
          indicacao_id?: string | null
          mes_venda?: string | null
          modalidade_financiamento?: string | null
          modelo_processo_id?: string | null
          numero_processo: string
          numero_proposta_contrato?: string | null
          origem?: string | null
          participacao_vgv_revisada?: boolean
          responsavel_id?: string | null
          situacao_comercial?: string | null
          status?: string
          tenant_id: string
          tipo?: string | null
          valor_financiado?: number | null
          valor_total?: number | null
          vendedor_id?: string | null
        }
        Update: {
          banco_id?: string | null
          captador_id?: string | null
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          codigo_san?: string | null
          comprador_id?: string | null
          corretor_id?: string | null
          criado_em?: string
          data_assinatura?: string | null
          data_conclusao?: string | null
          data_criacao?: string
          data_final_contrato?: string | null
          data_venda?: string | null
          fonte_lead?: string | null
          fonte_lead_observacoes?: string | null
          google_alerta_contrato?: NonNullable<Json>
          id?: string
          imovel_id?: string | null
          indicacao_id?: string | null
          mes_venda?: string | null
          modalidade_financiamento?: string | null
          modelo_processo_id?: string | null
          numero_processo?: string
          numero_proposta_contrato?: string | null
          origem?: string | null
          participacao_vgv_revisada?: boolean
          responsavel_id?: string | null
          situacao_comercial?: string | null
          status?: string
          tenant_id?: string
          tipo?: string | null
          valor_financiado?: number | null
          valor_total?: number | null
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processos_banco_id_fkey"
            columns: ["banco_id"]
            isOneToOne: false
            referencedRelation: "bancos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_captador_id_fkey"
            columns: ["captador_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_comprador_id_fkey"
            columns: ["comprador_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_indicacao_id_fkey"
            columns: ["indicacao_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_modelo_processo_id_fkey"
            columns: ["modelo_processo_id"]
            isOneToOne: false
            referencedRelation: "modelos_processo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_clientes: {
        Row: {
          atualizado_em: string
          criado_em: string
          email: string
          id: string
          interesse: string
          nome: string
          proxima_acao: string
          proximo_contato: string
          responsavel_id: string
          situacao: Database["public"]["Enums"]["radar_situacao"]
          telefone: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          email?: string
          id?: string
          interesse?: string
          nome: string
          proxima_acao: string
          proximo_contato: string
          responsavel_id: string
          situacao?: Database["public"]["Enums"]["radar_situacao"]
          telefone?: string
          tenant_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          email?: string
          id?: string
          interesse?: string
          nome?: string
          proxima_acao?: string
          proximo_contato?: string
          responsavel_id?: string
          situacao?: Database["public"]["Enums"]["radar_situacao"]
          telefone?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_clientes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_clientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      radar_contatos: {
        Row: {
          autor_id: string
          cliente_id: string
          criado_em: string
          id: string
          resumo: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          cliente_id: string
          criado_em?: string
          id?: string
          resumo: string
        }
        Update: {
          autor_id?: string
          cliente_id?: string
          criado_em?: string
          id?: string
          resumo?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_contatos_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "radar_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      rescisao_checklist_itens: {
        Row: {
          concluido: boolean
          descricao: string
          etapa_id: string
          id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          descricao: string
          etapa_id: string
          id?: string
          ordem?: number
        }
        Update: {
          concluido?: boolean
          descricao?: string
          etapa_id?: string
          id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "rescisao_checklist_itens_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "rescisao_etapas"
            referencedColumns: ["id"]
          },
        ]
      }
      rescisao_etapas: {
        Row: {
          data_prevista: string | null
          data_realizada: string | null
          id: string
          nome: string
          ordem: number
          rescisao_id: string
          responsavel_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          data_prevista?: string | null
          data_realizada?: string | null
          id?: string
          nome: string
          ordem?: number
          rescisao_id: string
          responsavel_id?: string | null
          status?: string
        }
        Update: {
          data_prevista?: string | null
          data_realizada?: string | null
          id?: string
          nome?: string
          ordem?: number
          rescisao_id?: string
          responsavel_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "rescisao_etapas_rescisao_id_fkey"
            columns: ["rescisao_id"]
            isOneToOne: false
            referencedRelation: "rescisoes_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rescisao_etapas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      rescisoes_locacao: {
        Row: {
          cancelada_em: string | null
          cancelada_por: string | null
          concluida_em: string | null
          contrato_id: string
          criado_em: string
          data_aviso: string
          id: string
          motivo_cancelamento: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          concluida_em?: string | null
          contrato_id: string
          criado_em?: string
          data_aviso?: string
          id?: string
          motivo_cancelamento?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          cancelada_em?: string | null
          cancelada_por?: string | null
          concluida_em?: string | null
          contrato_id?: string
          criado_em?: string
          data_aviso?: string
          id?: string
          motivo_cancelamento?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rescisoes_locacao_contrato_id_fkey"
            columns: ["contrato_id"]
            isOneToOne: false
            referencedRelation: "contratos_locacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rescisoes_locacao_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      simulacoes_custas: {
        Row: {
          criado_em: string
          id: string
          instrumento_particular: boolean
          primeiro_imovel: boolean
          tenant_id: string
          tipo_imovel: string
          total: number
          usuario_id: string
          valor: number
          valor_financiado: number | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          instrumento_particular?: boolean
          primeiro_imovel?: boolean
          tenant_id: string
          tipo_imovel: string
          total: number
          usuario_id: string
          valor: number
          valor_financiado?: number | null
        }
        Update: {
          criado_em?: string
          id?: string
          instrumento_particular?: boolean
          primeiro_imovel?: boolean
          tenant_id?: string
          tipo_imovel?: string
          total?: number
          usuario_id?: string
          valor?: number
          valor_financiado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "simulacoes_custas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulacoes_custas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_mensais: {
        Row: {
          dia_fixo: number | null
          id: string
          nome: string
          ordem: number
          periodicidade: string
          recorrencia_demanda_id: string | null
          regra: string | null
          tenant_id: string
          tipo_regra: string
        }
        ComputedFields: never
        Insert: {
          dia_fixo?: number | null
          id?: string
          nome: string
          ordem?: number
          periodicidade?: string
          recorrencia_demanda_id?: string | null
          regra?: string | null
          tenant_id: string
          tipo_regra?: string
        }
        Update: {
          dia_fixo?: number | null
          id?: string
          nome?: string
          ordem?: number
          periodicidade?: string
          recorrencia_demanda_id?: string | null
          regra?: string | null
          tenant_id?: string
          tipo_regra?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_mensais_recorrencia_demanda_id_fkey"
            columns: ["recorrencia_demanda_id"]
            isOneToOne: true
            referencedRelation: "demandas_recorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_mensais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas_mensais_status: {
        Row: {
          competencia: string
          concluida: boolean
          concluida_em: string | null
          concluida_por: string | null
          id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          competencia: string
          concluida?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          id?: string
          tarefa_id: string
        }
        Update: {
          competencia?: string
          concluida?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          id?: string
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_mensais_status_concluida_por_fkey"
            columns: ["concluida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_mensais_status_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas_mensais"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          criado_em: string
          id: string
          nome: string
          whatsapp_contato: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          nome: string
          whatsapp_contato?: string | null
        }
        Update: {
          criado_em?: string
          id?: string
          nome?: string
          whatsapp_contato?: string | null
        }
        Relationships: []
      }
      termo_entrega_anexos: {
        Row: {
          caminho: string
          criado_em: string
          encargo_id: string | null
          enviado_por: string | null
          enviado_por_nome: string | null
          id: string
          nome: string
          tamanho: number | null
          tenant_id: string
          termo_id: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          criado_em?: string
          encargo_id?: string | null
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          nome: string
          tamanho?: number | null
          tenant_id: string
          termo_id: string
        }
        Update: {
          caminho?: string
          criado_em?: string
          encargo_id?: string | null
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          nome?: string
          tamanho?: number | null
          tenant_id?: string
          termo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_anexos_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_anexos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_anexos_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_config: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          cidade: string
          clausula_padrao: string | null
          margem_inferior: number
          margem_superior: number
          multa_diaria_centavos: number
          observacoes_padrao: string | null
          prazo_transferencia_dias: number
          tenant_id: string
          texto_complementar: string | null
          timbrado_caminho: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          cidade?: string
          clausula_padrao?: string | null
          margem_inferior?: number
          margem_superior?: number
          multa_diaria_centavos?: number
          observacoes_padrao?: string | null
          prazo_transferencia_dias?: number
          tenant_id: string
          texto_complementar?: string | null
          timbrado_caminho?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          cidade?: string
          clausula_padrao?: string | null
          margem_inferior?: number
          margem_superior?: number
          multa_diaria_centavos?: number
          observacoes_padrao?: string | null
          prazo_transferencia_dias?: number
          tenant_id?: string
          texto_complementar?: string | null
          timbrado_caminho?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_encargos: {
        Row: {
          atualizado_em: string
          categoria: string
          competencia: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          descricao: string
          dias_comprador: number | null
          dias_total: number | null
          dias_vendedor: number | null
          id: string
          manual_comprador_centavos: number
          manual_vendedor_centavos: number
          memoria_calculo: string | null
          observacao: string | null
          ordem: number
          pago_por: string
          parte_comprador_centavos: number
          parte_vendedor_centavos: number
          periodo_fim: string | null
          periodo_inicio: string | null
          regra_calculo: string | null
          responsavel: string
          ressarcimento_centavos: number
          ressarcimento_de: string | null
          tenant_id: string
          termo_id: string
          tipo_calculo: string
          valor_total_centavos: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          categoria: string
          competencia?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao: string
          dias_comprador?: number | null
          dias_total?: number | null
          dias_vendedor?: number | null
          id?: string
          manual_comprador_centavos?: number
          manual_vendedor_centavos?: number
          memoria_calculo?: string | null
          observacao?: string | null
          ordem?: number
          pago_por: string
          parte_comprador_centavos?: number
          parte_vendedor_centavos?: number
          periodo_fim?: string | null
          periodo_inicio?: string | null
          regra_calculo?: string | null
          responsavel: string
          ressarcimento_centavos?: number
          ressarcimento_de?: string | null
          tenant_id: string
          termo_id: string
          tipo_calculo: string
          valor_total_centavos?: number
          vencimento?: string | null
        }
        Update: {
          atualizado_em?: string
          categoria?: string
          competencia?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          descricao?: string
          dias_comprador?: number | null
          dias_total?: number | null
          dias_vendedor?: number | null
          id?: string
          manual_comprador_centavos?: number
          manual_vendedor_centavos?: number
          memoria_calculo?: string | null
          observacao?: string | null
          ordem?: number
          pago_por?: string
          parte_comprador_centavos?: number
          parte_vendedor_centavos?: number
          periodo_fim?: string | null
          periodo_inicio?: string | null
          regra_calculo?: string | null
          responsavel?: string
          ressarcimento_centavos?: number
          ressarcimento_de?: string | null
          tenant_id?: string
          termo_id?: string
          tipo_calculo?: string
          valor_total_centavos?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_encargos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_encargos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_encargos_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_eventos: {
        Row: {
          acao: string
          anterior: Json | null
          criado_em: string
          descricao: string
          id: string
          novo: Json | null
          tenant_id: string
          termo_id: string | null
          usuario_id: string | null
          usuario_nome: string | null
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          anterior?: Json | null
          criado_em?: string
          descricao: string
          id?: string
          novo?: Json | null
          tenant_id: string
          termo_id?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          versao?: number | null
        }
        Update: {
          acao?: string
          anterior?: Json | null
          criado_em?: string
          descricao?: string
          id?: string
          novo?: Json | null
          tenant_id?: string
          termo_id?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_eventos_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_partes: {
        Row: {
          cliente_id: string | null
          cpf_cnpj: string | null
          email: string | null
          id: string
          nome: string
          ordem: number
          papel: string
          rg: string | null
          tenant_id: string
          termo_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          cpf_cnpj?: string | null
          email?: string | null
          id?: string
          nome: string
          ordem?: number
          papel: string
          rg?: string | null
          tenant_id: string
          termo_id: string
        }
        Update: {
          cliente_id?: string | null
          cpf_cnpj?: string | null
          email?: string | null
          id?: string
          nome?: string
          ordem?: number
          papel?: string
          rg?: string | null
          tenant_id?: string
          termo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_partes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_partes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_partes_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_signatarios: {
        Row: {
          assinado_em: string | null
          assinatura_imagem: string | null
          email: string | null
          email_enviado_em: string | null
          id: string
          ip_assinatura: string | null
          link_expira_em: string | null
          link_revogado_em: string | null
          nome_digitado: string | null
          nome_esperado: string
          ordem: number
          papel: string
          parte_id: string | null
          tenant_id: string
          termo_id: string
          token: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          email?: string | null
          email_enviado_em?: string | null
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado: string
          ordem?: number
          papel: string
          parte_id?: string | null
          tenant_id: string
          termo_id: string
          token?: string
          versao: number
        }
        Update: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          email?: string | null
          email_enviado_em?: string | null
          id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          nome_digitado?: string | null
          nome_esperado?: string
          ordem?: number
          papel?: string
          parte_id?: string | null
          tenant_id?: string
          termo_id?: string
          token?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_signatarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_signatarios_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      termo_entrega_versoes: {
        Row: {
          gerado_em: string
          gerado_por: string | null
          gerado_por_nome: string | null
          hash: string
          id: string
          retrato: NonNullable<Json>
          tenant_id: string
          termo_id: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          gerado_em?: string
          gerado_por?: string | null
          gerado_por_nome?: string | null
          hash: string
          id?: string
          retrato: NonNullable<Json>
          tenant_id: string
          termo_id: string
          versao: number
        }
        Update: {
          gerado_em?: string
          gerado_por?: string | null
          gerado_por_nome?: string | null
          hash?: string
          id?: string
          retrato?: NonNullable<Json>
          tenant_id?: string
          termo_id?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "termo_entrega_versoes_gerado_por_fkey"
            columns: ["gerado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_versoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termo_entrega_versoes_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      termos_entrega: {
        Row: {
          assinado_em: string | null
          atualizado_em: string
          atualizado_por: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          clausula: NonNullable<Json>
          codigo: string
          comprador_deve_centavos: number
          compradores_nomes: string | null
          criado_em: string
          criado_por: string | null
          criado_por_nome: string | null
          data_documento: string | null
          data_entrega: string | null
          demais_encargos: NonNullable<Json>
          duplicado_de: string | null
          enviado_em: string | null
          gerado_em: string | null
          hora_entrega: string | null
          id: string
          imovel_area_privativa: string | null
          imovel_cartorio: string | null
          imovel_endereco: string | null
          imovel_inscricao_iptu: string | null
          imovel_matricula: string | null
          imovel_outros: string | null
          local_assinatura: string | null
          marco: string
          marco_data: string | null
          processo_id: string | null
          regra_calculo: string | null
          responsavel_id: string | null
          ressarcimento: NonNullable<Json>
          saldo_a_favor: string | null
          saldo_centavos: number
          status: string
          tenant_id: string
          vendedor_deve_centavos: number
          vendedores_nomes: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          clausula?: NonNullable<Json>
          codigo: string
          comprador_deve_centavos?: number
          compradores_nomes?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_documento?: string | null
          data_entrega?: string | null
          demais_encargos?: NonNullable<Json>
          duplicado_de?: string | null
          enviado_em?: string | null
          gerado_em?: string | null
          hora_entrega?: string | null
          id?: string
          imovel_area_privativa?: string | null
          imovel_cartorio?: string | null
          imovel_endereco?: string | null
          imovel_inscricao_iptu?: string | null
          imovel_matricula?: string | null
          imovel_outros?: string | null
          local_assinatura?: string | null
          marco?: string
          marco_data?: string | null
          processo_id?: string | null
          regra_calculo?: string | null
          responsavel_id?: string | null
          ressarcimento?: NonNullable<Json>
          saldo_a_favor?: string | null
          saldo_centavos?: number
          status?: string
          tenant_id: string
          vendedor_deve_centavos?: number
          vendedores_nomes?: string | null
          versao?: number
        }
        Update: {
          assinado_em?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          clausula?: NonNullable<Json>
          codigo?: string
          comprador_deve_centavos?: number
          compradores_nomes?: string | null
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string | null
          data_documento?: string | null
          data_entrega?: string | null
          demais_encargos?: NonNullable<Json>
          duplicado_de?: string | null
          enviado_em?: string | null
          gerado_em?: string | null
          hora_entrega?: string | null
          id?: string
          imovel_area_privativa?: string | null
          imovel_cartorio?: string | null
          imovel_endereco?: string | null
          imovel_inscricao_iptu?: string | null
          imovel_matricula?: string | null
          imovel_outros?: string | null
          local_assinatura?: string | null
          marco?: string
          marco_data?: string | null
          processo_id?: string | null
          regra_calculo?: string | null
          responsavel_id?: string | null
          ressarcimento?: NonNullable<Json>
          saldo_a_favor?: string | null
          saldo_centavos?: number
          status?: string
          tenant_id?: string
          vendedor_deve_centavos?: number
          vendedores_nomes?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "termos_entrega_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_cancelado_por_fkey"
            columns: ["cancelado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_duplicado_de_fkey"
            columns: ["duplicado_de"]
            isOneToOne: false
            referencedRelation: "termos_entrega"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_entrega_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      termos_visita: {
        Row: {
          assinado_em: string | null
          assinatura_imagem: string | null
          cliente_cpf: string | null
          cliente_cpf_informado: string | null
          cliente_id: string
          cliente_rg: string | null
          cliente_rg_informado: string | null
          codigo_imovel: string | null
          corretor_creci: string | null
          corretor_creci_j: string | null
          corretor_id: string | null
          criado_em: string
          criado_por: string | null
          data_visita: string
          feedback: string | null
          hora_visita: string | null
          id: string
          imobiliaria_parceira: string | null
          imoveis_visitados: NonNullable<Json>
          imovel_id: string
          ip_assinatura: string | null
          link_expira_em: string | null
          link_revogado_em: string | null
          multa_percentual: number
          nome_digitado: string | null
          nota: number | null
          observacoes: string | null
          processo_id: string | null
          status: string
          tenant_id: string
          token: string
          valor_imovel: number | null
        }
        ComputedFields: never
        Insert: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          cliente_cpf?: string | null
          cliente_cpf_informado?: string | null
          cliente_id: string
          cliente_rg?: string | null
          cliente_rg_informado?: string | null
          codigo_imovel?: string | null
          corretor_creci?: string | null
          corretor_creci_j?: string | null
          corretor_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_visita?: string
          feedback?: string | null
          hora_visita?: string | null
          id?: string
          imobiliaria_parceira?: string | null
          imoveis_visitados?: NonNullable<Json>
          imovel_id: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          multa_percentual?: number
          nome_digitado?: string | null
          nota?: number | null
          observacoes?: string | null
          processo_id?: string | null
          status?: string
          tenant_id: string
          token?: string
          valor_imovel?: number | null
        }
        Update: {
          assinado_em?: string | null
          assinatura_imagem?: string | null
          cliente_cpf?: string | null
          cliente_cpf_informado?: string | null
          cliente_id?: string
          cliente_rg?: string | null
          cliente_rg_informado?: string | null
          codigo_imovel?: string | null
          corretor_creci?: string | null
          corretor_creci_j?: string | null
          corretor_id?: string | null
          criado_em?: string
          criado_por?: string | null
          data_visita?: string
          feedback?: string | null
          hora_visita?: string | null
          id?: string
          imobiliaria_parceira?: string | null
          imoveis_visitados?: NonNullable<Json>
          imovel_id?: string
          ip_assinatura?: string | null
          link_expira_em?: string | null
          link_revogado_em?: string | null
          multa_percentual?: number
          nome_digitado?: string | null
          nota?: number | null
          observacoes?: string | null
          processo_id?: string | null
          status?: string
          tenant_id?: string
          token?: string
          valor_imovel?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "termos_visita_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_visita_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_visita_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_visita_imovel_id_fkey"
            columns: ["imovel_id"]
            isOneToOne: false
            referencedRelation: "imoveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_visita_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_visita_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tutoriais: {
        Row: {
          categoria: string
          conteudo: string | null
          criado_em: string
          descricao: string | null
          id: string
          link: string | null
          ordem: number
          tenant_id: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          conteudo?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          link?: string | null
          ordem?: number
          tenant_id: string
          tipo: string
          titulo: string
        }
        Update: {
          categoria?: string
          conteudo?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          link?: string | null
          ordem?: number
          tenant_id?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutoriais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_categorias: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_processo"]
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          categoria: Database["public"]["Enums"]["categoria_processo"]
          usuario_id: string
        }
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_processo"]
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_categorias_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          ativo: boolean
          cargo: string | null
          criado_em: string
          email: string
          foto_url: string | null
          id: string
          nivel_acesso: Database["public"]["Enums"]["nivel_acesso_usuario"]
          nome: string
          perfil: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo?: string | null
          criado_em?: string
          email: string
          foto_url?: string | null
          id: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          nome: string
          perfil?: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id?: string | null
        }
        Update: {
          ativo?: boolean
          cargo?: string | null
          criado_em?: string
          email?: string
          foto_url?: string | null
          id?: string
          nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          nome?: string
          perfil?: Database["public"]["Enums"]["perfil_usuario"]
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "usuarios_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_fontes_historicas: {
        Row: {
          criado_em: string
          fonte_lead: string | null
          fonte_lead_observacoes: string | null
          id: string
          imovel_nome: string
          mes_venda: string
          situacao_comercial: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          fonte_lead?: string | null
          fonte_lead_observacoes?: string | null
          id?: string
          imovel_nome: string
          mes_venda: string
          situacao_comercial?: string
          tenant_id: string
        }
        Update: {
          criado_em?: string
          fonte_lead?: string | null
          fonte_lead_observacoes?: string | null
          id?: string
          imovel_nome?: string
          mes_venda?: string
          situacao_comercial?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_fontes_historicas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_fontes_personalizadas: {
        Row: {
          ativo: boolean
          categoria: string
          criado_em: string
          id: string
          nome: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string
          criado_em?: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          criado_em?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_fontes_personalizadas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_investimentos_canais: {
        Row: {
          atualizado_em: string
          canal: string
          criado_em: string
          id: string
          mes: string
          observacoes: string | null
          tenant_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          canal: string
          criado_em?: string
          id?: string
          mes: string
          observacoes?: string | null
          tenant_id: string
          valor?: number
        }
        Update: {
          atualizado_em?: string
          canal?: string
          criado_em?: string
          id?: string
          mes?: string
          observacoes?: string | null
          tenant_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "vendas_investimentos_canais_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_lembretes: {
        Row: {
          criado_em: string
          data_referencia: string
          email_enviado_em: string | null
          etapa_id: string | null
          id: string
          lida_em: string | null
          marco: number
          mensagem: string
          processo_id: string
          tenant_id: string
          tipo: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data_referencia: string
          email_enviado_em?: string | null
          etapa_id?: string | null
          id?: string
          lida_em?: string | null
          marco: number
          mensagem: string
          processo_id: string
          tenant_id: string
          tipo: string
          titulo: string
          usuario_id: string
        }
        Update: {
          criado_em?: string
          data_referencia?: string
          email_enviado_em?: string | null
          etapa_id?: string | null
          id?: string
          lida_em?: string | null
          marco?: number
          mensagem?: string
          processo_id?: string
          tenant_id?: string
          tipo?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_lembretes_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_lembretes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_lembretes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_lembretes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_negociacao_eventos: {
        Row: {
          acao: string
          criado_em: string
          dados: NonNullable<Json>
          id: string
          negociacao_id: string
          tenant_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          criado_em?: string
          dados: NonNullable<Json>
          id?: string
          negociacao_id: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          acao?: string
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          negociacao_id?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_negociacao_eventos_negociacao_id_fkey"
            columns: ["negociacao_id"]
            isOneToOne: false
            referencedRelation: "vendas_negociacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacao_eventos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacao_eventos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas_negociacoes: {
        Row: {
          atualizado_em: string
          cliente_nome: string
          codigo_san: string
          corretor_id: string | null
          criado_em: string
          criado_por: string
          data_abertura: string
          data_acompanhamento: string | null
          encerrada_em: string | null
          fluxo_pagamento: NonNullable<Json>
          id: string
          imovel_endereco: string
          motivo_perda: string | null
          observacoes: string
          previsao_fechamento: string | null
          processo_id: string | null
          proxima_acao: string
          responsavel_id: string
          situacao: Database["public"]["Enums"]["situacao_negociacao"]
          telefone: string
          tenant_id: string
          valor: number
          vendedor_nome: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          cliente_nome: string
          codigo_san?: string
          corretor_id?: string | null
          criado_em?: string
          criado_por: string
          data_abertura?: string
          data_acompanhamento?: string | null
          encerrada_em?: string | null
          fluxo_pagamento?: NonNullable<Json>
          id?: string
          imovel_endereco: string
          motivo_perda?: string | null
          observacoes?: string
          previsao_fechamento?: string | null
          processo_id?: string | null
          proxima_acao?: string
          responsavel_id: string
          situacao?: Database["public"]["Enums"]["situacao_negociacao"]
          telefone?: string
          tenant_id: string
          valor?: number
          vendedor_nome?: string
        }
        Update: {
          atualizado_em?: string
          cliente_nome?: string
          codigo_san?: string
          corretor_id?: string | null
          criado_em?: string
          criado_por?: string
          data_abertura?: string
          data_acompanhamento?: string | null
          encerrada_em?: string | null
          fluxo_pagamento?: NonNullable<Json>
          id?: string
          imovel_endereco?: string
          motivo_perda?: string | null
          observacoes?: string
          previsao_fechamento?: string | null
          processo_id?: string | null
          proxima_acao?: string
          responsavel_id?: string
          situacao?: Database["public"]["Enums"]["situacao_negociacao"]
          telefone?: string
          tenant_id?: string
          valor?: number
          vendedor_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_negociacoes_corretor_id_fkey"
            columns: ["corretor_id"]
            isOneToOne: false
            referencedRelation: "corretores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacoes_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: true
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_negociacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vitral_desenvolvimento: {
        Row: {
          atualizado_em: string
          criado_em: string
          criado_por: string | null
          descricao: string | null
          id: string
          modulo: string
          observacoes: string | null
          prazo: string | null
          prioridade: string
          responsavel_id: string | null
          situacao: string
          tenant_id: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          modulo?: string
          observacoes?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          situacao?: string
          tenant_id: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          modulo?: string
          observacoes?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          situacao?: string
          tenant_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "vitral_desenvolvimento_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vitral_desenvolvimento_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vitral_desenvolvimento_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_member: {
        Args: {
          p_categorias: Database["public"]["Enums"]["categoria_processo"][]
          p_email: string
          p_nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          p_perfil: Database["public"]["Enums"]["perfil_usuario"]
        }
        Returns: undefined
      }
      assinatura_buscar: {
        Args: { p_token: string }
        Returns: {
          comissao_percentual: number
          conjuge_cpf: string
          conjuge_endereco: string
          conjuge_nome: string
          conjuge_rg: string
          conjuge_telefone: string
          criado_em: string
          exclusividade: boolean
          foro: string
          imovel_area_construida: string
          imovel_area_lote: string
          imovel_cep: string
          imovel_endereco: string
          imovel_inscricao_iptu: string
          imovel_matricula: string
          imovel_valor_condominio: number
          ja_assinado: boolean
          nome_esperado: string
          observacoes: string
          prazo_dias: number
          signatario_id: string
          status_autorizacao: string
          valor_imovel: number
          vendedor_cpf: string
          vendedor_endereco: string
          vendedor_nome: string
          vendedor_rg: string
          vendedor_telefone: string
        }[]
      }
      assinatura_registrar: {
        Args: {
          p_assinatura_imagem: string
          p_ip: string
          p_nome_digitado: string
          p_token: string
        }
        Returns: boolean
      }
      atualizar_categorias_membro: {
        Args: {
          p_categorias: Database["public"]["Enums"]["categoria_processo"][]
          p_nivel_acesso?: Database["public"]["Enums"]["nivel_acesso_usuario"]
          p_usuario_id: string
        }
        Returns: undefined
      }
      auth_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      avaliacao_equipe_interna: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      avaliacao_pode_aprovar: {
        Args: { p_modalidade: string }
        Returns: boolean
      }
      avaliacao_pode_configurar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      avaliacao_pode_criar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      avaliacao_proximo_codigo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      bootstrap_tenant: { Args: { p_nome_empresa: string }; Returns: string }
      carta_proposta_assinatura_buscar: {
        Args: { p_token: string }
        Returns: {
          codigo_san: string
          condicoes: Json
          criado_em: string
          imovel_endereco: string
          ja_assinado: boolean
          nome_esperado: string
          observacoes: string
          prazo_dias_validade: number
          proponente_cpf: string
          proponente_nome: string
          segundo_proponente_cpf: string
          segundo_proponente_nome: string
          signatario_id: string
          status_proposta: string
          valor_total: number
        }[]
      }
      carta_proposta_assinatura_registrar: {
        Args: {
          p_assinatura_imagem: string
          p_ip: string
          p_nome_digitado: string
          p_token: string
        }
        Returns: boolean
      }
      convite_validar: {
        Args: { p_token: string }
        Returns: {
          email: string
          nome_empresa: string
          valido: boolean
        }[]
      }
      debitos_atualizar_fluxo: {
        Args: {
          p_competencia_boleto: string
          p_etapa: string
          p_evidencia: string
          p_item: string
          p_sem_protesto: boolean
          p_validade: string
        }
        Returns: undefined
      }
      debitos_confirmar_resposta_zoho: {
        Args: { p_itens: string[]; p_resposta: string }
        Returns: number
      }
      debitos_pode_operar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      debitos_pode_ver: { Args: Record<PropertyKey, never>; Returns: boolean }
      dp_meu_colaborador_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dp_pode_ver_colaborador: {
        Args: { p_colaborador: string }
        Returns: boolean
      }
      financeiro_publicar_comissao_prevista: {
        Args: { p_id: string; p_vencimento: string }
        Returns: string
      }
      financeiro_vincular_comissao_recebida: {
        Args: { p_id: string; p_lancamento_id: string }
        Returns: string
      }
      gerenciar_link_assinatura: {
        Args: {
          p_acao: string
          p_expira_em?: string
          p_signatario_id: string
          p_tipo: string
        }
        Returns: boolean
      }
      minhas_vendas: { Args: { p_id?: string }; Returns: Json }
      radar_registrar_contato: {
        Args: {
          p_acao: string
          p_cliente: string
          p_data: string
          p_resumo: string
          p_versao: string
        }
        Returns: undefined
      }
      registrar_recebimento_comissao: {
        Args: {
          p_comissao_id: string
          p_data: string
          p_observacao?: string
          p_valor: number
        }
        Returns: string
      }
      seed_etapas_padrao: { Args: { p_tenant_id: string }; Returns: undefined }
      seed_modelos_padrao: { Args: { p_tenant_id: string }; Returns: undefined }
      termo_entrega_assinatura_buscar: {
        Args: { p_token: string }
        Returns: Json
      }
      termo_entrega_assinatura_registrar: {
        Args: {
          p_assinatura_imagem: string
          p_ip: string
          p_nome_digitado: string
          p_token: string
        }
        Returns: boolean
      }
      termo_entrega_gravar: {
        Args: {
          p_atualizado_em?: string
          p_duplicado_de?: string
          p_encargos: Json
          p_eventos: Json
          p_id: string
          p_novo: boolean
          p_partes: Json
          p_termo: Json
        }
        Returns: Json
      }
      termo_entrega_pode_operar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      termo_entrega_pode_ver: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      termo_entrega_proximo_codigo: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      termo_visita_buscar: {
        Args: { p_token: string }
        Returns: {
          cliente_email: string
          cliente_nome: string
          cliente_telefone: string
          codigo_imovel: string
          corretor_nome: string
          data_visita: string
          imovel_endereco: string
          ja_assinado: boolean
          multa_percentual: number
          status_termo: string
          termo_id: string
          valor_imovel: number
        }[]
      }
      termo_visita_buscar_ficha: {
        Args: { p_token: string }
        Returns: {
          cliente_cpf_informado: string
          cliente_email: string
          cliente_nome: string
          cliente_rg_informado: string
          cliente_telefone: string
          codigo_imovel: string
          corretor_creci: string
          corretor_creci_j: string
          corretor_nome: string
          data_visita: string
          feedback: string
          hora_visita: string
          imobiliaria_parceira: string
          imoveis_visitados: Json
          imovel_endereco: string
          ja_assinado: boolean
          multa_percentual: number
          nota: number
          observacoes: string
          status_termo: string
          termo_id: string
          valor_imovel: number
        }[]
      }
      termo_visita_registrar: {
        Args: {
          p_assinatura_imagem: string
          p_cpf: string
          p_ip: string
          p_nome_digitado: string
          p_rg: string
          p_token: string
        }
        Returns: boolean
      }
      usuario_eh_gestor: { Args: Record<PropertyKey, never>; Returns: boolean }
      usuario_pode_criar_documento_cliente: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      usuario_pode_editar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      usuario_pode_ver_documento_cliente:
        | {
            Args: {
              p_categoria: Database["public"]["Enums"]["categoria_processo"]
            }
            Returns: boolean
          }
        | {
            Args: {
              p_categoria: Database["public"]["Enums"]["categoria_processo"]
              p_criado_por: string
            }
            Returns: boolean
          }
      usuario_tem_categoria: {
        Args: { p_categoria: Database["public"]["Enums"]["categoria_processo"] }
        Returns: boolean
      }
      vendas_negociacao_encerrar: {
        Args: {
          p_id: string
          p_modelo_id?: string
          p_motivo?: string
          p_situacao: Database["public"]["Enums"]["situacao_negociacao"]
          p_tenant_id: string
          p_usuario_id: string
          p_versao?: string
        }
        Returns: string
      }
      vendas_negociacao_salvar: {
        Args: {
          p_dados: Json
          p_id: string
          p_tenant_id: string
          p_usuario_id: string
          p_versao?: string
        }
        Returns: string
      }
      vincular_rotina_locacao: {
        Args: { p_inicio: string; p_responsavel: string; p_tarefa: string }
        Returns: string
      }
    }
    Enums: {
      categoria_processo: "venda" | "financiamento" | "locacao" | "marketing"
      financeiro_frequencia:
        | "semanal"
        | "mensal"
        | "trimestral"
        | "semestral"
        | "anual"
      financeiro_papel_pessoa: "cliente" | "fornecedor" | "ambos"
      financeiro_status_lancamento:
        | "pendente"
        | "pago_parcial"
        | "pago"
        | "cancelado"
      financeiro_tipo_categoria: "receita" | "despesa"
      nivel_acesso_usuario:
        | "diretor"
        | "gerente"
        | "supervisor"
        | "auxiliar"
        | "corretor"
        | "gerente_locacao"
        | "social_media"
      perfil_usuario:
        | "admin"
        | "diretora"
        | "gerente"
        | "corretor"
        | "correspondente"
        | "financeiro"
      radar_situacao: "ativo" | "pausado" | "convertido" | "arquivado"
      responsavel_pagamento_locacao: "locador" | "locatario" | "imobiliaria"
      situacao_negociacao: "em_andamento" | "convertida" | "perdida"
      status_conta_locacao: "pago" | "pendente" | "nao_aplicavel"
      tipo_conta_locacao: "iptu" | "condominio" | "agua" | "luz" | "gas"
      tipo_etapa_padrao: "sequencial" | "especial"
      tipo_iptu_locacao: "parcelado" | "cota_unica"
      tipo_regra_data:
        | "fixa"
        | "relativa_criacao"
        | "relativa_etapa_anterior"
        | "manual"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      categoria_processo: ["venda", "financiamento", "locacao", "marketing"],
      financeiro_frequencia: [
        "semanal",
        "mensal",
        "trimestral",
        "semestral",
        "anual",
      ],
      financeiro_papel_pessoa: ["cliente", "fornecedor", "ambos"],
      financeiro_status_lancamento: [
        "pendente",
        "pago_parcial",
        "pago",
        "cancelado",
      ],
      financeiro_tipo_categoria: ["receita", "despesa"],
      nivel_acesso_usuario: [
        "diretor",
        "gerente",
        "supervisor",
        "auxiliar",
        "corretor",
        "gerente_locacao",
        "social_media",
      ],
      perfil_usuario: [
        "admin",
        "diretora",
        "gerente",
        "corretor",
        "correspondente",
        "financeiro",
      ],
      radar_situacao: ["ativo", "pausado", "convertido", "arquivado"],
      responsavel_pagamento_locacao: ["locador", "locatario", "imobiliaria"],
      situacao_negociacao: ["em_andamento", "convertida", "perdida"],
      status_conta_locacao: ["pago", "pendente", "nao_aplicavel"],
      tipo_conta_locacao: ["iptu", "condominio", "agua", "luz", "gas"],
      tipo_etapa_padrao: ["sequencial", "especial"],
      tipo_iptu_locacao: ["parcelado", "cota_unica"],
      tipo_regra_data: [
        "fixa",
        "relativa_criacao",
        "relativa_etapa_anterior",
        "manual",
      ],
    },
  },
} as const
