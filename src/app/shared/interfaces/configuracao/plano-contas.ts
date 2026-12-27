import { ConvencaoResumo } from "./convencao-resumo";

export interface PlanoContas {
    id: number;
    cdConta: number;
    dsConta: string;
    tpConta: string;
    convencao: ConvencaoResumo;

}

// Interface do Modelo de Filtros
export interface FiltroPlanoContasModel {
  cdConta: number | null;
  tpConta: string;
  dsConta: string;
}

// Interface para o modelo do formulário de cadastro
export interface PlanoContasCadastroModel {
  cdConta: number | null;
  dsConta: string;
  tpConta: 'D' | 'C' | '';
  convencaoId: string;
}

// Payload esperado no envio para o backend
export interface PlanoContasCadastroPayload {
  cdConta: number | null;
  dsConta: string;
  tpConta: 'D' | 'C';
  convencaoId: number | null;
}

// Interface para modelo de Edição
export interface PlanoContasDetalheFormModel {
  cdConta: string;
  dsConta: string;
  tpConta: TipoConta | '';
  convencaoId: string;
}

export type TipoConta = 'D' | 'C';

export interface PlanoContasResumo {
  id: number;
  cdConta: number;
  dsConta: string;
  tpConta: string;
}
