import { BadRequestException, Logger } from '@nestjs/common';
import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
} from 'pdf-parse';

const PDF_SIGNATURE = '%PDF';
const LONG_TEXT_WARNING_THRESHOLD = 200_000;

const logger = new Logger('PdfTextExtractor');

export async function extractPdfText(buffer: Buffer): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException('El archivo PDF está vacío.');
  }

  const signature = buffer.subarray(0, PDF_SIGNATURE.length).toString('latin1');
  if (signature !== PDF_SIGNATURE) {
    throw new BadRequestException('El archivo subido no es un PDF válido.');
  }

  const parser = new PDFParse({ data: buffer });
  let extracted: string;
  try {
    const result = await parser.getText({ pageJoiner: '\n\n' });
    extracted = result.text;
  } catch (error) {
    throw new BadRequestException(describePdfError(error));
  } finally {
    await parser.destroy().catch(() => undefined);
  }

  const text = normalizeText(extracted);
  if (text.length === 0) {
    throw new BadRequestException(
      'El PDF no contiene texto extraíble; probablemente sea un escaneo. ' +
        'Pegá el contenido manualmente en un apunte de tipo Texto.',
    );
  }

  if (text.length > LONG_TEXT_WARNING_THRESHOLD) {
    logger.warn(
      `PDF con texto extenso (${text.length} caracteres); se envía completo a la IA sin truncar.`,
    );
  }

  return text;
}

function describePdfError(error: unknown): string {
  if (error instanceof PasswordException) {
    return 'El PDF está protegido con contraseña; no se puede extraer su texto.';
  }
  if (error instanceof InvalidPDFException || error instanceof FormatError) {
    return 'El archivo PDF está dañado o no se pudo leer.';
  }
  return 'No se pudo extraer el texto del PDF.';
}

function normalizeText(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
