import { computed, inject, Injectable, Signal } from '@angular/core';
import { LoginFacadeService } from './login-facade.service';

export type CadastroRecurso =
  | 'convencao'
  | 'estado'
  | 'cidade'
  | 'departamento'
  | 'cargo';

export type AcaoBotao = 'cadastrar' | 'editar' | 'excluir';

type RegraPermissao = Record<CadastroRecurso, Record<AcaoBotao, readonly string[]>>;

const REGRAS_BOTOES: RegraPermissao = {
  convencao: {
    cadastrar: ['T_CFT_MASTER'],
    editar: ['T_CFT_MASTER'],
    excluir: ['T_CFT_MASTER'],
  },
  estado: {
    cadastrar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    editar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    excluir: ['T_CFT_MASTER'],
  },
  cidade: {
    cadastrar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    editar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    excluir: ['T_CFT_MASTER'],
  },
  departamento: {
    cadastrar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    editar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    excluir: ['T_CFT_MASTER'],
  },
  cargo: {
    cadastrar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    editar: ['T_CFT_MASTER', 'T_CFT_ADMINISTRADOR'],
    excluir: ['T_CFT_MASTER'],
  },
};

@Injectable({ providedIn: 'root' })
export class BotaoPermissaoService {
  private readonly loginFacade = inject(LoginFacadeService);
  private readonly rolesUsuario = this.loginFacade.roles;

  public pode(recurso: CadastroRecurso, acao: AcaoBotao): boolean {
    const rolesPermitidas = REGRAS_BOTOES[recurso]?.[acao] ?? [];
    const rolesAtuais = this.rolesUsuario();
    return rolesPermitidas.some((role) => rolesAtuais.includes(role));
  }

  public permissaoSignal(recurso: CadastroRecurso, acao: AcaoBotao): Signal<boolean> {
    return computed(() => this.pode(recurso, acao));
  }
}
