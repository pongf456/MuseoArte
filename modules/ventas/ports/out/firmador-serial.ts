// Puerto de salida para firmar y verificar el contenido canónico del serial del boleto.
// Contrato: `firmar` devuelve la firma en base64url; `verificar` compara en tiempo constante
// y nunca lanza por firma inválida o de longitud distinta.
export interface FirmadorSerial {
  firmar(contenido: string): string;
  verificar(contenido: string, firma: string): boolean;
}
