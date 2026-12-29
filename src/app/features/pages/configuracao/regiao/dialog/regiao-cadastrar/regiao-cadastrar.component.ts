import { Component, ChangeDetectionStrategy, inject, DestroyRef, ViewChild, ElementRef, output, signal, OnInit } from '@angular/core';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Convencao } from '@shared/interfaces/configuracao/convencao';
import { RegiaoCadastroModel, RegiaoCadastroPayload } from '@shared/interfaces/configuracao/regiao';
import { ConvencaoService } from '@shared/services/configuracao/convencao.service';
import { RegiaoService } from '@shared/services/configuracao/regiao.service';

@Component({
  selector: 'app-regiao-cadastrar',
  imports: [ FormField ],
  templateUrl: './regiao-cadastrar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './regiao-cadastrar.component.scss',
})
export class RegiaoCadastrarComponent implements OnInit {

  private readonly regiaoService = inject(RegiaoService);
  private readonly convencaoService = inject(ConvencaoService);

  @ViewChild('modalCadastro') private readonly modalCadastroRef!: ElementRef<HTMLDialogElement>;

  //Output emitindo o nome da Região cadastrado com sucesso.
  protected readonly salvo = output<string>();

  //Lista de Convenção para combobox
  protected readonly convencaos = signal<Convencao[]>([]);
  protected readonly isLoading = signal<boolean>(false);

  //Modelo do formulário
  protected readonly formModel = signal<RegiaoCadastroModel>({
    dsRegiao: '',
    convencaoId: '',
  });

  //Definição do formulário com Signal Forms e validações via schema
  protected readonly regiaoForm = form(this.formModel, schema =>{
    required(schema.dsRegiao, { message: 'Região é de preenchimento obrigatório.' });
    maxLength(schema.dsRegiao, 50, { message: 'Região deve ter no máximo 50 caracteres' });
    required(schema.convencaoId, { message: 'Convenção é obrigatória' });
  });

  public ngOnInit(): void {
    this.carregarConvencaos();
  }

  private carregarConvencaos(): void {
    this.convencaoService.listarConvencao().subscribe({
      next: (lista) => this.convencaos.set(lista),
      error: (err) => console.error('Erro ao carregar convenção para combobox: ', err),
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
    if(this.regiaoForm().invalid()) return;

    this.isLoading.set(true);
    const dadosFormulario = this.formModel();
    const nomeRegiao = dadosFormulario.dsRegiao.trim();
    const convencaoIdNumero = dadosFormulario.convencaoId !== '' ? Number(dadosFormulario.convencaoId) : null;

    const payload: RegiaoCadastroPayload = {
      dsRegiao: nomeRegiao,
      convencaoId: convencaoIdNumero,
    };

    this.regiaoService.cadastrar(payload as any).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.resetForm();
        this.salvo.emit(nomeRegiao);
        this.fechar();
      },
      error: (err) => {
        console.log('Erro ao cadastrar Região: ', err);
        this.isLoading.set(false);
      },
    });
  }

  protected onCancel(): void {
    this.resetForm();
    this.fechar();
  }

  private resetForm(): void {
    this.formModel.set({
      dsRegiao: '',
      convencaoId: '',
    });
    this.regiaoForm().reset();
  }

}
