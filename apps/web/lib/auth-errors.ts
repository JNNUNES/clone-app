/** Erros do login em portugues. Codigo desconhecido: mensagem geral, sem texto tecnico. */
const TEXT: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme o seu e-mail antes de entrar. Procure a mensagem na caixa de entrada e no spam.',
  user_already_exists: 'Já existe uma conta com este e-mail. Toque em “Já tenho conta”.',
  email_address_invalid: 'Confira o e-mail digitado.',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.',
  same_password: 'Esta já é a sua senha atual. Escolha outra.',
  otp_expired: 'Este link venceu ou já foi usado. Peça um novo.',
  session_not_found: 'Este link venceu ou já foi usado. Peça um novo.',
  over_email_send_rate_limit: 'Muitos e-mails pedidos em pouco tempo. Confira a caixa de entrada e o spam, espere alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  email_address_not_authorized: 'O envio de e-mails do app ainda não está pronto. Fale com o seu personal.',
};
export function authError(e: { code?: string; status?: number; name?: string }): string {
  if (e.code && TEXT[e.code]) return TEXT[e.code];
  if (e.name === 'AuthSessionMissingError') return TEXT.otp_expired;
  if ((e.status ?? 0) >= 500) return 'O servidor não conseguiu concluir. Não é a sua internet. Tente de novo em alguns minutos.'; // ex.: envio de e-mail mal configurado
  if (!e.status) return 'Sem conexão. Confira a internet e tente de novo.';
  return 'Não foi possível concluir. Tente de novo em alguns minutos.';
}
