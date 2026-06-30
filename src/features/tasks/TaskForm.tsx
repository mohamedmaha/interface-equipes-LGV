import { useState } from 'react';
import type {
  Priorite,
  SourceTache,
  Tache,
  TypeLot,
  TypeNature,
  ZoneId,
} from '@/types/domain';
import {
  LABEL_PRIORITE,
  LOTS,
  NATURES,
  NOM_ZONE,
  PRIORITES,
  ZONE_IDS,
} from '@/types/constants';
import { Button, Input, Select, Textarea, Toggle } from '@/components/ui';

export type BrouillonTache = Omit<
  Tache,
  'id' | 'creeAt' | 'date' | 'statut' | 'note' | 'statutAt'
>;

interface TaskFormProps {
  zoneVerrouillee?: ZoneId;
  source: SourceTache;
  accent?: string;
  onSubmit: (tache: BrouillonTache) => void;
}

const VIDE = (zone: ZoneId, source: SourceTache): BrouillonTache => ({
  zone,
  lot: 'OA',
  ouvrage: '',
  nature: 'IMP',
  pkDepart: '',
  pkFin: '',
  pa: false,
  pc: false,
  description: '',
  priorite: 'normale',
  source,
});

export function TaskForm({
  zoneVerrouillee,
  source,
  accent = '#3B82F6',
  onSubmit,
}: TaskFormProps) {
  const [f, setF] = useState<BrouillonTache>(
    VIDE(zoneVerrouillee ?? 'Z1', source)
  );
  const [erreur, setErreur] = useState('');

  const set = <K extends keyof BrouillonTache>(
    cle: K,
    valeur: BrouillonTache[K]
  ) => setF((prev) => ({ ...prev, [cle]: valeur }));

  const soumettre = () => {
    if (!f.ouvrage.trim() || !f.description.trim()) {
      setErreur('Ouvrage et description sont requis.');
      return;
    }
    if (!f.pa && !f.pc) {
      setErreur('Au moins PA ou PC doit être coché.');
      return;
    }
    setErreur('');
    onSubmit(f);
    setF(VIDE(zoneVerrouillee ?? 'Z1', source));
  };

  return (
    <div
      className="rounded-card border bg-surface p-4"
      style={{ borderColor: `${accent}40` }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {zoneVerrouillee ? (
          <Input
            label="Zone"
            value={NOM_ZONE[zoneVerrouillee]}
            readOnly
            disabled
          />
        ) : (
          <Select
            label="Zone"
            requis
            value={f.zone}
            onChange={(e) => set('zone', e.target.value as ZoneId)}
            options={ZONE_IDS.map((z) => ({ valeur: z, label: NOM_ZONE[z] }))}
          />
        )}

        <Select
          label="Lot"
          requis
          value={f.lot}
          onChange={(e) => set('lot', e.target.value as TypeLot)}
          options={LOTS.map((l) => ({ valeur: l, label: l }))}
        />

        <Input
          label="Ouvrage"
          requis
          placeholder="ex. PRA2770"
          value={f.ouvrage}
          onChange={(e) => set('ouvrage', e.target.value)}
        />

        <Select
          label="Nature"
          requis
          value={f.nature}
          onChange={(e) => set('nature', e.target.value as TypeNature)}
          options={NATURES.map((n) => ({ valeur: n, label: n }))}
        />

        <Input
          label="PK Départ"
          mono
          placeholder="271+420"
          value={f.pkDepart}
          onChange={(e) => set('pkDepart', e.target.value)}
        />

        <Input
          label="PK Fin"
          mono
          placeholder="271+580"
          value={f.pkFin}
          onChange={(e) => set('pkFin', e.target.value)}
        />

        <Select
          label="Priorité"
          value={f.priorite}
          onChange={(e) => set('priorite', e.target.value as Priorite)}
          options={PRIORITES.map((p) => ({
            valeur: p,
            label: LABEL_PRIORITE[p],
          }))}
        />

        <div className="flex items-end gap-5">
          <Toggle
            actif={f.pa}
            onChange={(v) => set('pa', v)}
            label="PA"
            accent="#A78BFA"
            aria-label="Contrôle préalable PA"
          />
          <Toggle
            actif={f.pc}
            onChange={(v) => set('pc', v)}
            label="PC"
            accent="#38BDF8"
            aria-label="Contrôle contradictoire PC"
          />
        </div>
      </div>

      <div className="mt-3">
        <Textarea
          label="Description de réception"
          requis
          placeholder="Décrire la réception attendue…"
          value={f.description}
          onChange={(e) => set('description', e.target.value)}
        />
      </div>

      {erreur && (
        <div
          role="alert"
          aria-live="polite"
          className="mt-3 rounded-input border border-statut-nc/40 bg-statut-nc/10 px-3 py-2 text-xs text-statut-nc"
        >
          {erreur}
        </div>
      )}

      <Button onClick={soumettre} className="mt-4 w-full" accent={accent}>
        PUBLIER L'INTERVENTION
      </Button>
    </div>
  );
}
