import { ConvencaoResumo } from "./convencao-resumo";
import { PlanoContasResumo } from "./plano-contas";


export interface TipoLancamento {
  id: number;
  dsTipoLancamento: string;
  vlTipoLancamento: string;
  planoContas: PlanoContasResumo;
  convencao: ConvencaoResumo;
}

// Interface do modelo de Filtros
export interface FiltroTipoLancamentoModel {
  dsTipoLancamento: string;
  vlTipoLancamento: number | null;
  dsConta: string;
}

// Interface para o modelo do formulário de cadastro
export interface TipoLancamentoCadastroModel {
  dsTipoLancamento: string;
  vlTipoLancamento: string;
  planoContasId: string;
  convencaoId: string;
}

// Payload esperado no envio para o backend
export interface TipoLancamentoCadastroPayload {
  dsTipoLancamento: string;
  vlTipoLancamento: number | null,
  planoContasId: number | null,
  convencaoId: number | null,
}

export interface TipoLancamentoDetalheFormModel {

  dsTipoLancamento: string;
  vlTipoLancamento: string;
  planoContasId: string;
  convencaoId: string;
}
