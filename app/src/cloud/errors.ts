/**
 * Classificação das falhas de comunicação com o Supabase (Etapa 6.1).
 *
 * Distingue "sem internet" de "sessão recusada" e de "serviço fora do ar", para que o app
 * nunca apague dados locais nem bloqueie a Bíblia por causa de uma falha de conexão.
 *
 * Privacidade: mensagens e detalhes de erro do Postgres podem conter valores das linhas
 * (ex.: "Key (owner_id, ...)=(...)"). Por isso nada aqui devolve a mensagem original:
 * só o tipo da falha e, quando existir, o código técnico (que não contém dados pessoais).
 */

export type CloudErrorKind =
  /** Sem conexão (aparelho offline, DNS, rede bloqueada). */
  | 'offline'
  /** A requisição demorou demais e foi abandonada. */
  | 'timeout'
  /** Sessão ausente, expirada ou revogada (401). */
  | 'unauthorized'
  /** Acesso negado pelas políticas (403 / 42501). */
  | 'forbidden'
  /** Escrita baseada numa revisão antiga (409 / PT409) ou chave única duplicada. */
  | 'conflict'
  /** Limite de solicitações atingido (429, limites do Auth). */
  | 'rate_limited'
  /** Serviço indisponível ou erro interno (5xx). */
  | 'unavailable'
  /** Dados recusados pela validação do servidor (400 / 422 / restrições). */
  | 'invalid'
  | 'unknown';

export interface CloudError {
  kind: CloudErrorKind;
  /** Código técnico (ex.: 'PT409', '23505', 'otp_expired'); nunca contém dados pessoais. */
  code: string | null;
  /** Status HTTP, quando conhecido. */
  status: number | null;
}

const RATE_LIMIT_CODES = new Set([
  'over_request_rate_limit',
  'over_email_send_rate_limit',
  'over_sms_send_rate_limit',
]);

function field(error: unknown, name: string): unknown {
  return error && typeof error === 'object' && name in error
    ? (error as Record<string, unknown>)[name]
    : undefined;
}

function kindFromStatus(status: number): CloudErrorKind | null {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 408) return 'timeout';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'unavailable';
  if (status === 400 || status === 404 || status === 406 || status === 422) return 'invalid';
  return null;
}

function kindFromCode(code: string): CloudErrorKind | null {
  if (code === 'PT409' || code === '23505') return 'conflict';
  if (code === '42501') return 'forbidden';
  if (
    code === 'PGRST301' ||
    code === 'PGRST303' ||
    code === 'bad_jwt' ||
    code === 'session_not_found'
  )
    return 'unauthorized';
  if (RATE_LIMIT_CODES.has(code)) return 'rate_limited';
  if (/^(22|23)/.test(code)) return 'invalid';
  return null;
}

export function classifyCloudError(error: unknown): CloudError {
  const rawCode = field(error, 'code');
  const code = typeof rawCode === 'string' && rawCode ? rawCode : null;
  const rawStatus = field(error, 'status');
  const status = typeof rawStatus === 'number' && rawStatus > 0 ? rawStatus : null;
  const name = field(error, 'name');
  const message = field(error, 'message');
  const text = typeof message === 'string' ? message : '';

  if (name === 'AbortError' || name === 'TimeoutError') return { kind: 'timeout', code, status };
  // fetch do React Native: "Network request failed"; navegadores/Node: "Failed to fetch" / "fetch failed"
  if (
    (error instanceof TypeError ||
      name === 'AuthRetryableFetchError' ||
      name === 'FunctionsFetchError') &&
    /network request failed|failed to fetch|fetch failed|network error/i.test(text)
  ) {
    return { kind: 'offline', code, status };
  }
  if (name === 'AuthRetryableFetchError' && (status === null || status === 0)) {
    return { kind: 'offline', code, status };
  }

  const byCode = code ? kindFromCode(code) : null;
  if (byCode) return { kind: byCode, code, status };
  const byStatus = status ? kindFromStatus(status) : null;
  if (byStatus) return { kind: byStatus, code, status };
  return { kind: 'unknown', code, status };
}

/** Falhas passageiras: vale tentar de novo mais tarde, com intervalo crescente. */
export function isRetryable(kind: CloudErrorKind): boolean {
  return (
    kind === 'offline' || kind === 'timeout' || kind === 'rate_limited' || kind === 'unavailable'
  );
}

/** Texto seguro para diagnóstico: só tipo, código e status (sem mensagens do servidor). */
export function describeCloudError(error: CloudError): string {
  return [error.kind, error.code, error.status].filter((p) => p !== null).join(' · ');
}
