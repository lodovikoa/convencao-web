export interface Estadocivil {
  id: number;
  dsEstadoCivil: string;
}

export interface EstadoCivilCadastroModel {
  dsEstadoCivil: string;
}

export interface EstadoCivilDetalharResultado {
  acao: 'atualizado' | 'excluido';
  nomeEstadoCivil: string;
}
