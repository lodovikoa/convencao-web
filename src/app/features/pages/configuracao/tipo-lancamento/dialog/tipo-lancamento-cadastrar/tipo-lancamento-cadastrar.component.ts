import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal, computed, effect, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { PlanoContas } from '@shared/interfaces/configuracao/plano-contas';
import { TipoLancamentoCadastroModel, TipoLancamentoCadastroPayload } from '@shared/interfaces/configuracao/tipo-lancamento';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { PlanoContasService } from '@shared/services/configuracao/plano-contas.service';
import { TipoLancamentoService } from '@shared/services/configuracao/tipo-lancamento.service';
import { finalize } from 'rxjs';
import { MoedaBrDirective } from '@shared/directives/moeda-br.directive';

@Component({
  selector: 'app-tipo-lancamento-cadastrar',
  imports: [FormField, MoedaBrDirective],
  templateUrl: './tipo-lancamento-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tipo-lancamento-cadastrar.component.scss',
})
export class TipoLancamentoCadastrarComponent {
  private readonly tipoLancamentoService = inject(TipoLancamentoService);
  private readonly convencaoService = inject(ConvencaoService);
  private readonly planoContasService = inject(PlanoContasService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('modalCadastro') private readonly modalCadastroRef!: ElementRef<HTMLDialogElement>;

  //Output emitindo o nome do Tipo de Conta cadastrado com sucesso.
  protected readonly salvo = output<string>();

  //Lista de Convenção para combobox
  protected readonly convencaos = signal<Convencao[]>([]);
  protected readonly planoContas = signal<PlanoContas[]>([])
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isLoadingContas = signal<boolean>(false);



  //Modelo do formulário
  protected readonly formModel = signal<TipoLancamentoCadastroModel>({
    dsTipoLancamento: '',
    vlTipoLancamento: 'R$ 0,00',
    planoContasId: '',
    convencaoId: '',
  });

  //Definição do formulário com Signal Forms e validações via schema
  protected readonly tipoLancamentoForm = form(this.formModel, schema => {
    required(schema.dsTipoLancamento, { message: 'Nome do Tipo de Lançamento é obrigatório' });
    maxLength(schema.dsTipoLancamento, 40, { message: 'Tipo de Lançamento deve ter no máximo 40 caracteres' });

    required(schema.planoContasId, { message: 'A Conta é obrigatória' });
    required(schema.convencaoId, { message: 'A Convenção é obrigatória' });
  });

  private ultimoConvencaoIdCarregado: string | null = null;

  constructor() {
    effect(() => {
      const convencaoId = String(this.formModel().convencaoId ?? '');
      if(convencaoId === this.ultimoConvencaoIdCarregado) return;
      this.ultimoConvencaoIdCarregado = convencaoId;

      // Limpa conta selecionada e lista anterior ao mudar convenção
      this.planoContas.set([]);

      if(!convencaoId) return;
      const idNumero = Number(convencaoId);
      if(Number.isNaN(idNumero) || idNumero <= 0) return;
      this.buscarPlanoContasPorConvencao(idNumero);
    });
  }

  public ngOnInit(): void {
    this.recarregarConvencaos();
  }

  private recarregarConvencaos(): void {
    this.convencaoService.listarConvencao()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista)=> {
          this.convencaos.set(lista);
        },
        error: (err) => {
          console.error('Erro ao carregar convenção para combobox: ', err);
        }
      });
  }

  private buscarPlanoContasPorConvencao(convencaoId: number): void {
    this.isLoadingContas.set(true);
    this.planoContasService.listarPorConvencao(convencaoId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingContas.set(false))
      )
      .subscribe({
        next: (lista) => {
          this.planoContas.set(lista);
        },
        error: (err) => {
          console.error('Erro ao carregar Plano de Contas por Convenção: ', err);
          this.planoContas.set([]);
        }
      });
  }

  protected onConvencaoChange(): void {
    this.formModel.update(atual => ({...atual, planoContasId: ''}));
  }

  public abrir(): void {
    this.resetForm();
    if(this.modalCadastroRef?.nativeElement) {
      this.modalCadastroRef.nativeElement.showModal();
    }
  }

  public fechar(): void {
    if(this.modalCadastroRef?.nativeElement) {
      this.modalCadastroRef.nativeElement.close();
    }
  }

  protected onSave(): void {
    if(this.tipoLancamentoForm().invalid()) return;

    this.isLoading.set(true);
    const dadosFormulario = this.formModel();
    const nomeTipoLancamento = dadosFormulario.dsTipoLancamento.trim();
    const planoContasIdNumero = dadosFormulario.planoContasId !== ''? Number(dadosFormulario.planoContasId) : null;
    const convencaoIdNumero = dadosFormulario.convencaoId !== ''? Number(dadosFormulario.convencaoId) : null;

    const payload: TipoLancamentoCadastroPayload = {
      dsTipoLancamento: dadosFormulario.dsTipoLancamento.trim(),
      vlTipoLancamento: this.parseMoedaBrParaNumero(dadosFormulario.vlTipoLancamento),
      planoContasId: planoContasIdNumero,
      convencaoId: convencaoIdNumero,
    };

    this.tipoLancamentoService.cadastrar(payload as any).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.resetForm();
        this.salvo.emit(nomeTipoLancamento);
        this.fechar();
      },
      error: (err) => {
        console.error('Erro ao cadastrar Tipo de Lançamento: ', err);
        this.isLoading.set(false);
      }
    });
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar();
  }

  private resetForm(): void {
    this.ultimoConvencaoIdCarregado = null ;
    this.planoContas.set([]);
    this.formModel.set({
      dsTipoLancamento: '',
      vlTipoLancamento: 'R$ 0,00',
      planoContasId: '',
      convencaoId: '',
    });
    this.tipoLancamentoForm().reset();
  }

  protected onValorFormatadoChange(valorFormatado: string): void {
  this.formModel.update(atual => ({
    ...atual,
    vlTipoLancamento: valorFormatado,
  }));
}

private parseMoedaBrParaNumero(valorFormatado: string): number | null {
  const digitos = valorFormatado.replace(/\D/g, '');
  if (!digitos) {
    return null;
  }
  return Number(digitos) / 100;
}

}
