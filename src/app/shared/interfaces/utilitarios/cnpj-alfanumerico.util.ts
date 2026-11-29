export const CNPJ_ALFANUMERICO_REGEX = /^[A-Z0-9]{12}[0-9]{2}$/;

export function normalizarCnpjSemMascara(valorBruto: string): string {
  const upper = (valorBruto ?? '').toUpperCase();
  let resultado = '';

  for (const ch of upper) {
    if (resultado.length >= 14) {
      break;
    }
    if (resultado.length < 12) {
      // 12 primeiros caracteres: letras maiúsculas A-Z ou dígitos 0-9
      if (/[A-Z0-9]/.test(ch)) {
        resultado += ch;
      }
    } else {
      // 2 últimos caracteres (DV): somente dígitos 0-9
      if (/[0-9]/.test(ch)) {
        resultado += ch;
      }
    }
  }

  return resultado;
}

export function formatarCnpjVisual(cnpjLimpo: string): string {
  const v = normalizarCnpjSemMascara(cnpjLimpo);
  let out = '';

  if (v.length > 0) out += v.slice(0, 2);
  if (v.length > 2) out += '.' + v.slice(2, 5);
  if (v.length > 5) out += '.' + v.slice(5, 8);
  if (v.length > 8) out += '/' + v.slice(8, 12);
  if (v.length > 12) out += '-' + v.slice(12, 14);

  return out;
}
