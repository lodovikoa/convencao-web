export interface Profissao {
  id: number;
  dsDescricao: string;
  dsCBO: string;
  links: string[];
}

export interface FiltroProfissaoModel {
  dsDescricao: string;
  dsCBO: string;
}
