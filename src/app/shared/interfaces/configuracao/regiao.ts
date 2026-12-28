import { ConvencaoResumo } from "./convencao-resumo";

export interface Regiao {
  id: number;
  dsRegiao: string;
  convencao: ConvencaoResumo;
}

export interface FiltroRegiaoModel {
  dsRegiao: string,
}
