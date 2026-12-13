import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AudioWaveform, Ear, Hand, ShieldCheck, Sigma } from 'lucide-react';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/button';
import { GetSongBpmLink } from '@/components/common/GetSongBpmLink';
import { HighlightTitle } from '@/components/common/HighlightTitle';

const STEPS = [
  {
    icon: Ear,
    title: 'Eu escuto a música',
    text: 'O arquivo é aberto aqui no seu aparelho e transformado em um sinal mais leve (mono, 24 kHz). Se for um vídeo, eu tiro só o som dele primeiro. Nada é enviado enquanto eu analiso.',
  },
  {
    icon: AudioWaveform,
    title: 'Procuro os ataques',
    text: 'Eu ouço graves, médios e agudos (bumbo, piano, violão, pratos) e marco os momentos em que cada som começa.',
  },
  {
    icon: Sigma,
    title: 'Conto o intervalo',
    text: 'Descubro de quanto em quanto tempo os ataques se repetem e uso o bumbo e a caixa pra não confundir metade com dobro. Isso vira o BPM: batidas por minuto.',
  },
  {
    icon: ShieldCheck,
    title: 'Confiro na música inteira',
    text: 'Repito a conta em vários trechos, do começo ao fim. Se tudo bater, a confiança é alta. Se não bater, eu te peço pra conferir.',
  },
];

const TIPS = [
  'Se o BPM vier pela metade, toque em ×2. Se vier dobrado, toque em ÷2.',
  'Na dúvida, use o "Toque no ritmo": bata junto com a música por uns 4 a 8 toques.',
  'Ligue o "Ouvir com clique" pra conferir de ouvido se o metrônomo está junto da música.',
  'Se um som atrapalhar o outro, use os controles de volume: um é da música, o outro é do clique.',
  'Músicas com introdução longa ou muito livres (sem bateria) podem confundir a conta.',
];

export function HowItWorksPage() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-2xl">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="-ml-2">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </Button>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <HighlightTitle before="Como" highlight="funciona" />
          <p className="mt-2 text-[15px] text-ink-muted">Sem mistério e sem inteligência artificial: só matemática do som.</p>
        </div>
        <Mascot mood="lendo-biblia" size={110} float className="shrink-0" />
      </div>

      <ol className="mt-8 grid gap-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4 rounded-[22px] border border-line bg-surface/70 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent-bright">
              <step.icon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-sans text-[15px] font-bold text-ink">
                {i + 1}. {step.title}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-8 rounded-[28px] border border-accent/30 bg-card-feature p-5 shadow-glow-sm">
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
          <Hand className="h-5 w-5 text-accent-bright" />
          Dicas do <span className="italic text-accent">peixinho</span>
        </h2>
        <ul className="mt-4 grid gap-3">
          {TIPS.map((tip) => (
            <li key={tip} className="flex gap-3 text-[15px] text-ink">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              {tip}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex justify-center">
        <Mascot mood="massinha" size={200} />
      </div>
      <GetSongBpmLink className="mt-4" />
    </div>
  );
}
