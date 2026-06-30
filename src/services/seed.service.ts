import { nanoid } from 'nanoid';
import type { Tache } from '@/types/domain';
import { useTasksStore } from '@/store/tasks.store';
import { useZonesStore } from '@/store/zones.store';
import { MARCHE_DEFAUT } from '@/types/constants';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/**
 * Jeu de données de démonstration (DEV uniquement).
 * L'app reste vide en production — point 10 du cahier des charges.
 */
export function injecterDemo(): void {
  const date = aujourdhui();
  const t = (p: Partial<Tache>): Tache =>
    ({
      id: nanoid(),
      zone: 'Z1',
      lot: 'OA',
      ouvrage: '',
      nature: 'IMP',
      pkDepart: '',
      pkFin: '',
      pa: false,
      pc: false,
      description: '',
      priorite: 'normale',
      statut: 'en_attente',
      note: '',
      source: 'pdf',
      date,
      creeAt: new Date().toISOString(),
      ...p,
    }) as Tache;

  const demo: Tache[] = [
    t({
      zone: 'Z1',
      lot: 'OA',
      ouvrage: 'PRA2770',
      nature: 'RADIER',
      pkDepart: '271+420',
      pkFin: '271+580',
      pa: true,
      description: 'Réception radier semelle P2',
      priorite: 'haute',
      statut: 'conforme',
      statutAt: '08:42',
    }),
    t({
      zone: 'Z1',
      lot: 'OA',
      ouvrage: 'VIADUC NFEFIKH',
      nature: 'COFFRAGE',
      pkDepart: '262+600',
      pkFin: '263+100',
      pc: true,
      description: 'Contrôle coffrage pile P4',
      statut: 'nc',
      note: 'Désaffleurement 12mm sur arête nord — reprise requise.',
      statutAt: '09:15',
    }),
    t({
      zone: 'Z1',
      lot: 'TER',
      ouvrage: 'PK 264',
      nature: 'REMBLAI',
      pkDepart: '264+000',
      pkFin: '264+300',
      pa: true,
      description: 'Contrôle couche de forme',
    }),
    t({
      zone: 'Z2',
      lot: 'ASS',
      ouvrage: 'DALOT 12',
      nature: 'LIT DE SABLE',
      pkDepart: '268+150',
      pkFin: '268+165',
      pa: true,
      description: 'Lit de sable avant pose',
      statut: 'achevee',
      statutAt: '10:05',
    }),
    t({
      zone: 'Z2',
      lot: 'OA',
      ouvrage: 'PRA2810',
      nature: 'DALLE',
      pkDepart: '281+000',
      pkFin: '281+040',
      pc: true,
      description: 'Réception dalle de transition',
      priorite: 'haute',
    }),
    t({
      zone: 'Z2',
      lot: 'TER',
      ouvrage: 'PK 270',
      nature: 'DEBLAI',
      pkDepart: '270+200',
      pkFin: '270+650',
      pa: true,
      description: 'Contrôle fond de déblai',
      source: 'terrain',
      statut: 'conforme',
      statutAt: '11:20',
    }),
    t({
      zone: 'Z3',
      lot: 'OA',
      ouvrage: 'OH 305',
      nature: 'BETON',
      pkDepart: '305+080',
      pkFin: '305+095',
      pc: true,
      description: 'Réception béton de propreté',
    }),
    t({
      zone: 'Z3',
      lot: 'TER',
      ouvrage: 'PK 308',
      nature: 'TN',
      pkDepart: '308+000',
      pkFin: '308+500',
      pa: true,
      description: 'Levé TN avant terrassement',
      priorite: 'basse',
      statut: 'conforme',
      statutAt: '07:55',
    }),
  ];

  useTasksStore.getState().remplacerTout(demo);
  useTasksStore.setState({
    infoProgramme: {
      date,
      marche: MARCHE_DEFAUT,
      importeA: new Date().toISOString(),
      nombreTaches: demo.length,
    },
  });

  const zs = useZonesStore.getState();
  if (zs.toutesEquipes().length === 0) {
    zs.ajouterEquipe('Z1', {
      nom: 'Équipe Alpha',
      membres: ['M. Alaoui', 'M. Bennani'],
      instrument: 'Leica TS16',
    });
    zs.ajouterEquipe('Z2', {
      nom: 'Équipe Bravo',
      membres: ['M. Cherkaoui'],
      instrument: 'Trimble S7',
    });
    zs.ajouterEquipe('Z3', {
      nom: 'Équipe Charlie',
      membres: ['M. Dahbi', 'M. El Amrani'],
      instrument: 'Leica GS18',
    });
  }
}
