import { Directive, ElementRef, HostListener, effect, inject, input, output } from '@angular/core';

@Directive({
  selector: 'input[appMoedaBr]',
  standalone: true,
})
export class MoedaBrDirective {
  private readonly elementRef = inject(ElementRef<HTMLInputElement>);

  /** Valor inicial opcional (número em reais, ex.: 1250.5, ou texto já formatado). */
  public readonly valorInicial = input<number | string | null | undefined>(undefined);

  /** Se true, inclui o prefixo "R$ " no texto formatado. */
  public readonly prefixoSimbolo = input<boolean>(true);

  /** Emite o texto formatado (ex.: "R$ 1.250,50" ou "") a cada alteração. */
  public readonly valorFormatadoChange = output<string>();

  /** Emite o valor numérico em reais (ex.: 1250.5 ou null) a cada alteração. */
  public readonly valorNumericoChange = output<number | null>();

  /** Emite quando o campo perde o foco (útil para markAsTouched no Signal Forms). */
  public readonly touched = output<void>();

  private readonly formatador = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  private ultimoValorInicialSincronizado: number | string | symbol | null | undefined = Symbol('init');

  constructor() {
    effect(() => {
      const inicial = this.valorInicial();
      if (inicial === this.ultimoValorInicialSincronizado) {
        return;
      }
      this.ultimoValorInicialSincronizado = inicial;

      if (inicial === null || inicial === undefined || inicial === '') {
        this.elementRef.nativeElement.value = '';
        return;
      }

      if (typeof inicial === 'number') {
        if (Number.isNaN(inicial)) {
          this.elementRef.nativeElement.value = '';
          return;
        }
        const centavos = Math.round(inicial * 100).toString();
        this.aplicarMascara(centavos, false);
        return;
      }

      this.aplicarMascara(inicial, false);
    });
  }

  @HostListener('input', ['$event'])
  public onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.aplicarMascara(input.value, true);
  }

  @HostListener('paste', ['$event'])
  public onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const textoColado = event.clipboardData?.getData('text') ?? '';
    this.aplicarMascara(textoColado, true);
  }

  @HostListener('click')
  public onClick(): void {
    const input = this.elementRef.nativeElement;
    queueMicrotask(() => {
      const fim = input.value.length;
      input.setSelectionRange(fim, fim);
    });
  }

  @HostListener('blur')
  public onBlur(): void {
    this.touched.emit();
  }

  private aplicarMascara(rawValue: string, emitirEventos: boolean): void {
    const input = this.elementRef.nativeElement;
    const apenasDigitos = rawValue.replace(/\D/g, '');

    if (!apenasDigitos) {
      const zerado = this.prefixoSimbolo() ? 'R$ 0,00' : '0,00';
      input.value = zerado;
      if (emitirEventos) {
        this.valorFormatadoChange.emit(zerado);
        this.valorNumericoChange.emit(0);
      }
      return;
    }

    const numero = Number(apenasDigitos) / 100;
    const parteFormatada = this.formatador.format(numero);
    const textoFormatado = this.prefixoSimbolo() ? `R$ ${parteFormatada}` : parteFormatada;

    input.value = textoFormatado;

    queueMicrotask(() => {
      const fim = input.value.length;
      input.setSelectionRange(fim, fim);
    });

    if (emitirEventos) {
      this.valorFormatadoChange.emit(textoFormatado);
      this.valorNumericoChange.emit(numero);
    }
  }
}
