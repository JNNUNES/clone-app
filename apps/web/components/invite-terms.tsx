/** O texto do aluno e a versao '2' do consentimento gravado em accept_invite. Mudou o texto? Mudar a versao. */
export function InviteTerms({ trainer, consent, onConsent }: { trainer: boolean; consent: boolean; onConsent: (on: boolean) => void }) {
  if (trainer) return <p>Este convite é para entrar na equipe como personal.</p>;
  return (
    <label className="row" style={{ alignItems: 'start', flexWrap: 'nowrap' }}>
      <input type="checkbox" checked={consent} onChange={(e) => onConsent(e.target.checked)} />
      <span className="muted">Tenho 18 anos ou mais e aceito que o personal responsável por mim veja os treinos, o peso e as medidas que eu registrar. A administração do negócio pode passar meu acompanhamento para outro personal da equipe.</span>
    </label>
  );
}
