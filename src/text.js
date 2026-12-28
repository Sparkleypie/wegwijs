// Pages are plain text with a few marks: ## heading, 1. step, - point, **bold**, [name](https://...).
// Nothing in here ever becomes HTML, so a page cannot do anything but be read.

export function parse(body) {
  const blocks = [];
  let previousEmpty = true;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    const last = blocks.at(-1);
    const [, step] = line.match(/^\d+[.)]\s+(.+)/) ?? [];
    const [, point] = line.match(/^[-*•]\s+(.+)/) ?? [];
    if (!line) { previousEmpty = true; continue; }
    if (/^#{1,4}\s/.test(line)) blocks.push({ type: 'heading', parts: parts(line.replace(/^#+\s+/, '')) });
    else if (step || point) {
      const type = step ? 'steps' : 'points';
      if (last?.type === type) last.items.push(parts(step ?? point));
      else blocks.push({ type, items: [parts(step ?? point)] });
    } else if (last?.type === 'text' && !previousEmpty) last.parts.push(...parts(` ${line}`));
    else blocks.push({ type: 'text', parts: parts(line) });
    previousEmpty = false;
  }
  return blocks;
}

const MARKS = /(\*\*[^*]+\*\*|\[NAVRAGEN:?[^\]]*\]|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/i;

export function parts(line) {
  return line.split(MARKS).filter(Boolean).map((piece) => {
    if (/^\*\*[^*]+\*\*$/.test(piece)) return { type: 'bold', text: piece.slice(2, -2) };
    if (/^\[NAVRAGEN/i.test(piece)) return { type: 'ask', text: piece.slice(1, -1).replace(/^NAVRAGEN:?\s*/i, '') };
    const link = piece.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    return link ? { type: 'link', text: link[1], href: link[2] } : { type: 'plain', text: piece };
  });
}

export const countGaps = (body) => (body.match(/\[NAVRAGEN/gi) ?? []).length;

// What someone pastes into the AI tool their company allows, together with their rough notes.
export const promptFor = (title, notes) => `Maak van de notities hieronder een korte uitleg voor een nieuwe collega${title ? `, met als titel "${title}"` : ''}.

Regels:
- Schrijf eenvoudig Nederlands en spreek de lezer aan met "je".
- Verzin niets. Als iets ontbreekt of onduidelijk is, zet dan op die plek [NAVRAGEN: wat er ontbreekt].
- Begin met één zin die vertelt wanneer je dit nodig hebt.
- Zet daarna een kop "## Stappen" met een genummerde lijst.
- Sluit alleen als het nodig is af met een kop "## Let op" en een lijst met streepjes.
- Laat wachtwoorden, namen en gegevens van klanten weg.
- Geef alleen de uitleg zelf, zonder titel en zonder inleiding of afsluiting van jou.

Notities:
${notes.trim()}`;
