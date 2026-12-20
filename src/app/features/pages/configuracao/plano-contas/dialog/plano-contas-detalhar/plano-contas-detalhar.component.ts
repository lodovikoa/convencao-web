import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal, OnInit } from '@angular/core';
import { disabled, form, maxLength, pattern, required, FormField } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { PlanoContas, PlanoContasCadastroPayload, PlanoContasDetalheFormModel, TipoConta } from '@shared/interfaces/configuracao/plano-contas';
import { BotaoPermissaoService } from '@shared/services/auth/botao-permissao.service';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { PlanoContasService } from '@shared/services/configuracao/plano-contas.service';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';

@Component({
  selector: 'app-plano-contas-detalhar',
  imports: [FormField, NgxMaskDirective],
  providers: [provideNgxMask()],
  templateUrl: './plano-contas-detalhar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './plano-contas-detalhar.component.scss',
})
export class PlanoContasDetalharComponent implements OnInit {
  private readonly planoContasService = inject(PlanoContasService);
  private readonly convencaoService = inject(ConvencaoService);

  @ViewChild('dialogElement') private readonly dialogRef!: ElementRef<HTMLDialogElement>;
  @ViewChild('confirmDialogElement') private readonly confirmDialogElementRef!: ElementRef<HTMLDialogElement>;

  protected readonly atualizado = output<string>();
  protected readonly excluido = output<string>();

  protected readonly loading = signal<boolean>(false);
  protected readonly isEditing = signal<boolean>(false);
  protected readonly planoContasId = signal<number | null>(null);
  protected readonly contaCompleta = signal<PlanoContas | null>(null);
  protected readonly convencaos = signal<Convencao[]>([]);

  // Permissões (ajuste para ler do seu AuthService / PermissaoService quando integrar)
  private botaoPermissao = inject(BotaoPermissaoService);
  protected temPermissaoEditar =  this.botaoPermissao.permissaoSignal('planoContas', 'editar');
  protected temPermissaoExcluir = this.botaoPermissao.permissaoSignal('planoContas', 'excluir');


  protected readonly tiposConta: ReadonlyArray<{ value: TipoConta; label: string }> = [
    { value: 'D', label: 'Débito' },
    { value: 'C', label: 'Crédito' },
  ];

  protected readonly formModel = signal<PlanoContasDetalheFormModel>({
    cdConta: '',
    dsConta: '',
    tpConta: '',
    convencaoId: '',
  });

  protected readonly planoContasForm = form(this.formModel, (schema) => {
    required(schema.cdConta, { message: 'Número da conta é obrigatório' });
    pattern(schema.cdConta, /^\d+$/, { message: 'Número da conta deve conter apenas números' });
    disabled(schema.cdConta, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.dsConta, { message: 'Nome da conta é obrigatório' });
    maxLength(schema.dsConta, 100, { message: 'Nome da conta deve ter no máximo 100 caracteres' });
    disabled(schema.dsConta, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.tpConta, { message: 'Tipo da conta (D)ébito ou (C)rédito é obrigatório' });
    pattern(schema.tpConta, /^[DC]$/, { message: 'Tipo da conta pode ter somente D ou C (Débito ou Crédito)' });
    disabled(schema.tpConta, { when: () => !this.isEditing() || !this.temPermissaoEditar() });

    required(schema.convencaoId, { message: 'Convenção é obrigatória' });
    disabled(schema.convencaoId, { when: () => !this.isEditing() || !this.temPermissaoEditar() });
  });

  public ngOnInit(): void {
    this.carregarConvencoes();
  }

  private carregarConvencoes(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => this.convencaos.set(lista),
      error: (err) => console.error('Erro ao carregar convenções: ', err),
    });
  }

  private mapearContaParaForm(conta: PlanoContas | null): PlanoContasDetalheFormModel {
    const tipoNormalizado = conta?.tpConta?.trim().toUpperCase();
    const tpConta: TipoConta | '' = tipoNormalizado === 'D' || tipoNormalizado === 'C' ? tipoNormalizado : '';

    return {
      cdConta: conta?.cdConta !== undefined && conta?.cdConta !== null ? String(conta.cdConta) : '',
      dsConta: conta?.dsConta ?? '',
      tpConta,
      convencaoId: conta?.convencao?.id !== undefined && conta?.convencao?.id !== null ? String(conta.convencao.id) : '',
    };
  }

  private finalizarOperacao(evento: { emit: (valor: string) => void }, mensagem: string): void {
    this.loading.set(false);
    evento.emit(mensagem);
    this.fechar();
  }

  public abrir(id: number): void {
    this.planoContasId.set(id);
    this.isEditing.set(false);
    this.loading.set(true);
    this.dialogRef?.nativeElement.showModal();
    this.carregarDados(id);
  }

  private carregarDados(id: number): void {
    this.planoContasService.buscarPorId(id).subscribe({
      next: (conta) => {
        this.contaCompleta.set(conta);
        this.formModel.set(this.mapearContaParaForm(conta));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erro ao buscar dados do Plano de Contas: ', err);
        this.loading.set(false);
      },
    });
  }

  protected fechar(): void {
    this.dialogRef?.nativeElement.close();
    this.resetForm();
  }

  protected ativarEdicao(): void {
    if (!this.temPermissaoEditar()) return;
    this.isEditing.set(true);
  }

  protected cancelarEdicao(): void {
    this.formModel.set(this.mapearContaParaForm(this.contaCompleta()));
    this.isEditing.set(false);
  }

  protected salvarAlteracoes(): void {
    if (!this.temPermissaoEditar() || !this.planoContasForm().valid() || !this.contaCompleta()) return;

    this.loading.set(true);
    const model = this.formModel();
    const original = this.contaCompleta()!;
    const nomeConta = model.dsConta.trim();
    const cdContaLimpo = model.cdConta.replace(/\D/g, '');
    const convencaoIdNumero = model.convencaoId !== '' ? Number(model.convencaoId) : null;

    const payload: PlanoContasCadastroPayload & { id: number } = {
      id: original.id,
      cdConta: cdContaLimpo !== '' ? Number(cdContaLimpo) : null,
      dsConta: nomeConta,
      tpConta: model.tpConta.trim().toUpperCase() as TipoConta,
      convencaoId: convencaoIdNumero,
    };

    this.planoContasService.editar(payload as any).subscribe({
      next: () => {
        this.finalizarOperacao(this.atualizado, nomeConta);
      },
      error: (err) => {
        console.error('Erro ao atualizar Plano de Contas: ', err);
        this.loading.set(false);
      },
    });
  }

  protected abrirModalConfirmarExclusao(): void {
    if (!this.temPermissaoExcluir()) return;
    this.confirmDialogElementRef?.nativeElement.showModal();
  }

  protected fecharModalConfirmarExclusao(): void {
    this.confirmDialogElementRef?.nativeElement.close();
  }

  protected confirmarExclusao(): void {
    if (!this.temPermissaoExcluir()) return;
    const id = this.planoContasId();
    const nome = this.contaCompleta()?.dsConta ?? '';
    if (!id) return;

    this.fecharModalConfirmarExclusao();
    this.loading.set(true);

    this.planoContasService.excluir(id).subscribe({
      next: () => {
        this.finalizarOperacao(this.excluido, nome);
      },
      error: (err) => {
        console.error('Erro ao excluir Plano de Contas: ', err);
        this.loading.set(false);
      },
    });
  }

  private resetForm(): void {
    this.formModel.set({
      cdConta: '',
      dsConta: '',
      tpConta: '',
      convencaoId: '',
    });
    this.isEditing.set(false);
    this.planoContasId.set(null);
    this.contaCompleta.set(null);
    this.planoContasForm().reset();
  }
}
