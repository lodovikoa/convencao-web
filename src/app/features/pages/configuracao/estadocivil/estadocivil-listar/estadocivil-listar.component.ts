import { Component, inject, signal, ChangeDetectionStrategy, viewChild, ElementRef, computed } from '@angular/core';
import { Estadocivil } from '@shared/interfaces/configuracao/estadocivil';
import { EstadocivilService } from '@shared/services/configuracao/estadocivil.service';
import { rxResource } from '@angular/core/rxjs-interop';
import { SuccessModalComponent } from '@shared/utilitarios/success-modal/success-modal.component';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { EstadocivilCadastrarComponent } from '../dialog/estadocivil-cadastrar/estadocivil-cadastrar.component';
import { EstadocivilDetalharComponent } from '../dialog/estadocivil-detalhar/estadocivil-detalhar.component';

type sortField = 'dsEstadoCivil';
type sortDirection = 'asc' | 'desc';

export interface EstadoCivilDetalharResultado {
  acao: 'atualizado' | 'excluido';
  nomeEstadoCivil: string;
}

@Component({
  selector: 'app-estadocivil-listar',
  imports: [ SuccessModalComponent, EstadocivilCadastrarComponent, EstadocivilDetalharComponent ],
  templateUrl: './estadocivil-listar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './estadocivil-listar.component.scss',
})
export class EstadocivilListarComponent {
  private readonly botaoPermissao = inject(BotaoPermissaoService);
  private readonly estadoCivilService = inject(EstadocivilService);

  protected readonly temPermissaoEstadoCivelCadastrar = this.botaoPermissao.permissaoSignal('estadoCivil', 'cadastrar');

  protected readonly cadastrarDialog = viewChild<ElementRef<HTMLDialogElement>>('cadastrarDialog');
  protected readonly detalharDialog = viewChild<ElementRef<HTMLDialogElement>>('detalharDialog');
  protected readonly successModal = viewChild<SuccessModalComponent>('successModal');

  protected readonly mensagemSucessoModal = signal<string>('');
  protected readonly estadoCivilSelecionado = signal<Estadocivil | null>(null);
  protected readonly sortField = signal<sortField>('dsEstadoCivil');
  protected readonly sortDirection = signal<sortDirection>('asc');

  protected readonly estadoCivilResouce = rxResource({
    stream: () => this.estadoCivilService.listar(),
  });

  protected readonly isLoading = computed(() => this.estadoCivilResouce.isLoading());

  protected readonly estadoCivilList = computed<Estadocivil[]>(() => {
    const lista = this.estadoCivilResouce.value() ?? [];
    const field = this.sortField();
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return [...lista].sort((a, b) => {
      const valorA = field === 'dsEstadoCivil' ? (a.dsEstadoCivil ?? '') : '';
      const valorB = field === 'dsEstadoCivil' ? (b.dsEstadoCivil ?? '') : '';
      return valorA.localeCompare(valorB, 'pt-BR', { sensitivity: 'base' }) * dir;
    });
  });

  protected recarregarDados(): void {
    this.estadoCivilResouce.reload();
  }

  protected ordenar(coluna: sortField): void {
    if (this.sortField() === coluna) {
      this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(coluna);
      this.sortDirection.set('asc');
    }
  }

  protected detalhar(estadoCivil: Estadocivil): void {
    this.estadoCivilSelecionado.set({ ...estadoCivil });
    this.detalharDialog()?.nativeElement.showModal();
  }

  protected fecharDetalharDialog(resultado?: EstadoCivilDetalharResultado): void {
    this.detalharDialog()?.nativeElement.close();
    this.estadoCivilSelecionado.set(null);

    if (resultado) {
      this.mensagemSucessoModal.set(`Estado Civil ${resultado.nomeEstadoCivil} ${resultado.acao} com sucesso!`);
      this.recarregarDados();
      this.successModal()?.abrir();
    }
  }

  protected cadastrarEstadoCivil(): void {
    this.cadastrarDialog()?.nativeElement.showModal();
  }

  protected fecharCadastrarDialog(salvo: boolean, nomeEstadoCivil?: string): void {
    this.cadastrarDialog()?.nativeElement.close();
    if(salvo) {
      this.mensagemSucessoModal.set(`Estado Civil ${nomeEstadoCivil} cadastrado com sucesso!`);
      this.recarregarDados();
      this.successModal()?.abrir();
    }
  }

  protected fecharModalSucesso(): void {
    this.successModal()?.fechar();
    this.mensagemSucessoModal.set('');
  }

}
