export default function SemInternet() {
  return (
    <main className="page" style={{ maxWidth: 420 }}>
      <h1>Sem internet</h1>
      <p className="muted">Esta tela precisa de conexão. Os treinos do aluno continuam funcionando neste aparelho.</p>
      {/* <a> comum: precisa passar pelo service worker */}
      <a className="btn" href="/aluno">Ir para meus treinos</a>
    </main>
  );
}
