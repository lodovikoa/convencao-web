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
