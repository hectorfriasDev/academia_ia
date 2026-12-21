import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AiSummary {
  summary: string;
  tags: string[];
}

const DEFAULT_MODEL = 'MiniMax-Text-01';

const MOCK_SUMMARY =
  'Resumen de ejemplo (modo mock): el apunte describe los conceptos clave del tema, ' +
  'con definiciones principales, procedimiento a seguir y recomendaciones de aplicación.';

const MOCK_TAGS = ['ejemplo', 'academia-interna', 'modo-mock'];

const SYSTEM_PROMPT = [
  'Eres un asistente que resume apuntes de una academia interna.',
  'Responde EXCLUSIVAMENTE con un objeto JSON, sin texto adicional, sin markdown y sin cercas.',
  'Formato exacto: {"summary": "resumen de 3 a 5 frases en español", "tags": ["tag1", "tag2", "tag3"]}.',
  'Los tags deben ser palabras clave cortas (entre 3 y 5 tags).',
].join(' ');

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly config: ConfigService) {}

  get isMock(): boolean {
    const flag = this.config.get<string>('AI_MOCK');
    return flag === 'true' || flag === '1';
  }

  async summarizeAndTag(rawText: string): Promise<AiSummary> {
    if (this.isMock) {
      this.logger.log('AI_MOCK=true: devolviendo resumen y tags de ejemplo');
      return { summary: MOCK_SUMMARY, tags: [...MOCK_TAGS] };
    }

    return this.callMiniMax(rawText);
  }

  private async callMiniMax(rawText: string): Promise<AiSummary> {
    const apiKey = this.config.get<string>('MINIMAX_API_KEY');
    const baseUrl = this.config.get<string>('MINIMAX_BASE_URL');
    const model = this.config.get<string>('MINIMAX_MODEL') ?? DEFAULT_MODEL;

    if (!apiKey || !baseUrl) {
      throw new ServiceUnavailableException(
        'Faltan MINIMAX_API_KEY o MINIMAX_BASE_URL para llamar a la IA real',
      );
    }

    const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: rawText },
          ],
        }),
      });
    } catch (error) {
      this.logger.error(
        `Error de red al llamar a MiniMax: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'No se pudo contactar al proveedor de IA',
      );
    }

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`MiniMax respondió ${response.status}: ${body}`);
      throw new ServiceUnavailableException(
        `El proveedor de IA respondió con estado ${response.status}`,
      );
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      this.logger.error('MiniMax devolvió una respuesta vacía');
      throw new ServiceUnavailableException(
        'El proveedor de IA devolvió una respuesta vacía',
      );
    }

    return this.parseResponse(content);
  }

  private parseResponse(content: string): AiSummary {
    const candidate = this.extractJson(content);

    try {
      const parsed = JSON.parse(candidate) as {
        summary?: string;
        tags?: unknown;
      };
      const summary =
        typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      const tags = Array.isArray(parsed.tags)
        ? parsed.tags.filter(
            (tag): tag is string =>
              typeof tag === 'string' && tag.trim() !== '',
          )
        : [];

      if (summary === '' || tags.length === 0) {
        throw new Error('Faltan summary o tags en la respuesta de la IA');
      }

      return { summary, tags };
    } catch (error) {
      this.logger.error(
        `No se pudo parsear la respuesta de la IA: ${(error as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'La respuesta de la IA no tiene el formato esperado',
      );
    }
  }

  private extractJson(content: string): string {
    const withoutFences = content
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const start = withoutFences.indexOf('{');
    const end = withoutFences.lastIndexOf('}');

    if (start === -1 || end === -1 || end < start) {
      return withoutFences;
    }

    return withoutFences.slice(start, end + 1);
  }
}
