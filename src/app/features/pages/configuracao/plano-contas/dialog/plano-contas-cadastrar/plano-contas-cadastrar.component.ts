import { Component, ChangeDetectionStrategy, inject, ViewChild, ElementRef, output, signal } from '@angular/core';
import { form, FormField, maxLength, pattern, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { PlanoContasCadastroModel, PlanoContasCadastroPayload, TipoConta } from '@shared/interfaces/configuracao/plano-contas';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { PlanoContasService } from '@shared/services/configuracao/plano-contas.service';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';

@Component({
  selector: 'app-plano-contas-cadastrar',
  imports: [ FormField, NgxMaskDirective ],
  providers: [ provideNgxMask() ],
  templateUrl: './plano-contas-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './plano-contas-cadastrar.component.scss',
})
export class PlanoContasCadastrarComponent {
  private readonly planoContasService = inject(PlanoContasService);
  private readonly convencaoService = inject(ConvencaoService);

  @ViewChild('modalCadastro') private readonly modalCadastroRef!: ElementRef<HTMLDialogElement>;

  // Output emitindo o nome da conta cadastrada com sucesso
  protected readonly salvo = output<string>();

  // Lista de Convencao para combobox
  protected readonly convencaos = signal<Convencao[]>([]);
  protected readonly isLoading = signal<boolean>(false);

  protected readonly tiposConta: ReadonlyArray<{ value: TipoConta; label: string }> = [
    { value: 'D', label: 'Débito' },
    { value: 'C', label: 'Crédito' }
  ]

  // Modelo do formulário
  protected readonly formModel = signal<PlanoContasCadastroModel>({
    cdConta: null,
    dsConta: '',
    tpConta: '' as TipoConta,
    convencaoId: '',
  });

  // Definição do formulário com Signal Forms e validações via schema
  protected readonly planoContasForm = form(this.formModel, schema => {
    required(schema.cdConta, { message: 'Número da conta é obrigatório' });
    required(schema.dsConta, { message: 'Nome da conta é obrigatório' });
    maxLength(schema.dsConta, 100, { message: 'Nome da conta deve ter no máximo 100 caracteres' });
    required(schema.tpConta, { message: 'Tipo da conta (D)ébito ou (C)rédito é obrigatório'});
    pattern(schema.tpConta, /^[DC]/, { message: 'Tipo da conta pode ter somente D ou C (Débito ou Crédito) ' });
    required(schema.convencaoId, { message: 'Convenção é obrigatória' });
  });

  public ngOnInit(): void {
    this.carregarConvensaos();
  }

  private carregarConvensaos(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => {
        this.convencaos.set(lista);
      },
      error: (err) => {
        console.error('Erro ao carregar convenção para combobox: ', err);
      }
    });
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
    if (this.planoContasForm().valid()) {
      this.isLoading.set(true);
      const dadosFormulario = this.formModel();
      const nomeConta = dadosFormulario.dsConta.trim();
      const convencaoIdNumero = dadosFormulario.convencaoId !== '' ? Number(dadosFormulario.convencaoId) : null;

      const payload: PlanoContasCadastroPayload = {
        cdConta: dadosFormulario.cdConta,
        dsConta: nomeConta,
        tpConta: dadosFormulario.tpConta.trim().toUpperCase() as TipoConta,
        convencaoId: convencaoIdNumero,
      };

      this.planoContasService.cadastrar(payload as any).subscribe({
        next: () => {
          this.isLoading.set(false);
          this.resetForm();
          this.salvo.emit(nomeConta);
          this.fechar();
        },
        error: (err) => {
          console.error('Erro ao cadastrar Plano de Contas: ', err);
          this.isLoading.set(false);
        },
      });
    }
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar();
  }

  private resetForm(): void {
    this.formModel.set({
      cdConta: null,
      dsConta: '',
      tpConta: '' as TipoConta,
      convencaoId: '',
    });
    this.planoContasForm().reset();
  }
}
