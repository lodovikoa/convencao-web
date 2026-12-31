import { ConvencaoResumo } from "./convencao-resumo";

export interface Regiao {
  id: number;
  dsRegiao: string;
  convencao: ConvencaoResumo;
}

export interface FiltroRegiaoModel {
  dsRegiao: string,
}

export interface RegiaoCadastroModel {
  dsRegiao: string,
  convencaoId: string;
}

export interface RegiaoCadastroPayload {
  dsRegiao: string;
  convencaoId: number | null;
}

export interface RegiaoDetalheFormModel {
  dsRegiao: string;
  convencaoId: string;
}
